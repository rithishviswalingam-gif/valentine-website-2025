import { createServerFn } from "@tanstack/react-start";
import { randomUUID } from "node:crypto";
import { writeFileSync, readFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import {
  createSession,
  getSession,
  updateSession,
  cleanupExpiredSessions,
  UPLOADS_DIR,
} from "./sessions.server";
import { extractResumeText } from "./fileParser.server";
import { optimizeResume } from "./aiOptimize.server";
import { generatePdf } from "./pdfGenerator.server";
import { MAX_JOB_DESCRIPTION_LENGTH, cleanJobDescription } from "./jobDescription";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_EXTENSIONS: Record<string, string> = {
  pdf: "pdf",
  docx: "docx",
};

/**
 * Upload a resume file (base64-encoded) and create a session.
 */
export const uploadResume = createServerFn().handler(
  async ({
    data,
  }: {
    data: {
      fileBase64: string;
      fileName: string;
      fileType: string;
      jobDescription: string;
    };
  }) => {
    const { fileBase64, fileName, fileType, jobDescription } = data;

    if (!fileBase64 || !fileName) {
      throw new Error("No resume file provided.");
    }
    if (!jobDescription || jobDescription.trim().length < 20) {
      throw new Error(
        "Job description is required (minimum 20 characters).",
      );
    }
    if (jobDescription.length > MAX_JOB_DESCRIPTION_LENGTH) {
      throw new Error(
        `Job description is too long (${jobDescription.length.toLocaleString()} characters). The maximum supported length is ${MAX_JOB_DESCRIPTION_LENGTH.toLocaleString()} characters.`,
      );
    }

    // Clean and preserve the job description (normalize line endings, trim edges)
    const cleanedDescription = cleanJobDescription(jobDescription);

    // Determine extension from filename
    const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
    const normalized = ALLOWED_EXTENSIONS[ext];
    if (!normalized) {
      throw new Error(
        `Invalid file type: .${ext}. Only PDF and DOCX files are accepted.`,
      );
    }

    // Decode and validate size
    const buffer = Buffer.from(fileBase64, "base64");
    if (buffer.length > MAX_FILE_SIZE) {
      throw new Error(
        `File too large (${(buffer.length / 1024 / 1024).toFixed(1)}MB). Maximum is 10MB.`,
      );
    }

    // Generate session ID and save file
    const sessionId = randomUUID();
    const safeFileName = `${sessionId}.${normalized}`;
    const filePath = join(UPLOADS_DIR, safeFileName);

    if (!existsSync(UPLOADS_DIR)) {
      mkdirSync(UPLOADS_DIR, { recursive: true });
    }

    writeFileSync(filePath, buffer);

    // Create session
    const session = createSession(
      sessionId,
      fileName,
      fileType,
      filePath,
      cleanedDescription,
    );

    // Cleanup expired sessions
    try {
      cleanupExpiredSessions();
    } catch {
      // Non-critical
    }

    return {
      sessionId: session.sessionId,
      originalFileName: session.originalFileName,
      status: session.status,
    };
  },
);

/**
 * Process a paid session: extract text, optimize with AI, generate PDF.
 * ONLY allows processing when session.status === "paid". All other
 * statuses are rejected with clear customer-facing errors.
 *
 * IMPORTANT: There is intentionally no markSessionPaid server function.
 * The "paid" status must come from verified server-side Stripe evidence
 * (e.g. a webhook handler) — that integration is not yet built.
 * Until then, sessions can only be marked paid via direct server-side
 * data access by an authorized operator.
 */
export const processResume = createServerFn().handler(
  async ({ data }: { data: { sessionId: string } }) => {
    const { sessionId } = data;

    if (!sessionId) {
      throw new Error("Missing session ID.");
    }

    const session = getSession(sessionId);
    if (!session) {
      throw new Error(
        "Session not found. It may have expired or the link is invalid.",
      );
    }

    // Payment gate: only "paid" sessions may be processed
    if (session.status === "uploaded") {
      throw new Error(
        "Payment required — please complete your purchase to receive your optimized resume.",
      );
    }

    if (session.status === "processing") {
      throw new Error(
        "Your resume is currently being optimized. Please wait for it to complete.",
      );
    }

    if (session.status === "completed") {
      throw new Error(
        "This resume has already been optimized. You can download your PDF from the results page.",
      );
    }

    if (session.status === "error") {
      throw new Error(
        "This session encountered an error during processing. Please start a new upload.",
      );
    }

    // Only "paid" reaches here
    updateSession(sessionId, { status: "processing" });

    try {
      const resumeText = extractResumeText(
        session.filePath,
        session.fileType,
      );

      if (!resumeText || resumeText.trim().length < 20) {
        throw new Error(
          "Could not extract text from the uploaded file. The file may be scanned, image-based, or in an unsupported format.",
        );
      }

      const optimizedText = await optimizeResume(
        resumeText,
        session.jobDescription,
      );

      const pdfBuffer = generatePdf(optimizedText);
      const pdfPath = join(UPLOADS_DIR, `${sessionId}.pdf`);
      writeFileSync(pdfPath, pdfBuffer);

      updateSession(sessionId, {
        status: "completed",
        optimizedText,
        pdfPath,
      });

      return {
        sessionId: session.sessionId,
        status: "completed" as const,
        originalFileName: session.originalFileName,
        optimizedText,
        pdfReady: true,
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      updateSession(sessionId, { status: "error", errorMessage });
      throw error;
    }
  },
);

/**
 * Get a PDF as base64 for client-side download.
 * ONLY returns the PDF when session.status === "completed".
 */
export const getPdfBase64 = createServerFn().handler(
  async ({ data }: { data: { sessionId: string } }) => {
    const session = getSession(data.sessionId);
    if (!session) {
      throw new Error("Session not found. It may have expired.");
    }
    if (session.status !== "completed") {
      throw new Error(
        "Your resume is not ready for download yet. Please complete payment and processing first.",
      );
    }
    if (!session.pdfPath) {
      throw new Error("PDF not found. Please try re-processing your resume.");
    }
    const buffer = readFileSync(session.pdfPath);
    return {
      base64: buffer.toString("base64"),
      fileName: `resume-optimized-${session.sessionId.slice(0, 8)}.pdf`,
    };
  },
);

/**
 * Get a session's current status (for polling).
 * Returns optimizedText for completed sessions so the frontend can
 * display results without calling processResume again.
 */
export const getSessionStatus = createServerFn().handler(
  async ({ data }: { data: { sessionId: string } }) => {
    const session = getSession(data.sessionId);
    if (!session) {
      return { found: false as const };
    }
    return {
      found: true as const,
      sessionId: session.sessionId,
      status: session.status,
      errorMessage: session.errorMessage,
      originalFileName: session.originalFileName,
      optimizedText: session.optimizedText,
      pdfReady: !!session.pdfPath,
    };
  },
);
