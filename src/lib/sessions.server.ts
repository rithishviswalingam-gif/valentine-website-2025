import { existsSync, mkdirSync, readFileSync, writeFileSync, unlinkSync } from "node:fs";
import { join } from "node:path";

const DATA_DIR = join(process.cwd(), "data");
const UPLOADS_DIR = join(DATA_DIR, "uploads");
const SESSIONS_FILE = join(DATA_DIR, "sessions.json");
const TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

export interface SessionData {
  sessionId: string;
  originalFileName: string;
  fileType: string;
  filePath: string;
  jobDescription: string;
  optimizedText?: string;
  pdfPath?: string;
  status: "uploaded" | "paid" | "processing" | "completed" | "error";
  errorMessage?: string;
  createdAt: number;
}

function ensureDirs(): void {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
  if (!existsSync(UPLOADS_DIR)) mkdirSync(UPLOADS_DIR, { recursive: true });
}

function readSessions(): Record<string, SessionData> {
  ensureDirs();
  if (!existsSync(SESSIONS_FILE)) return {};
  try {
    return JSON.parse(readFileSync(SESSIONS_FILE, "utf-8"));
  } catch {
    return {};
  }
}

function writeSessions(sessions: Record<string, SessionData>): void {
  ensureDirs();
  writeFileSync(SESSIONS_FILE, JSON.stringify(sessions, null, 2));
}

export function createSession(
  sessionId: string,
  originalFileName: string,
  fileType: string,
  filePath: string,
  jobDescription: string,
): SessionData {
  ensureDirs();
  const sessions = readSessions();

  const session: SessionData = {
    sessionId,
    originalFileName,
    fileType,
    filePath,
    jobDescription,
    status: "uploaded",
    createdAt: Date.now(),
  };

  sessions[sessionId] = session;
  writeSessions(sessions);
  return session;
}

export function getSession(sessionId: string): SessionData | null {
  const sessions = readSessions();
  return sessions[sessionId] ?? null;
}

export function updateSession(
  sessionId: string,
  updates: Partial<SessionData>,
): SessionData | null {
  const sessions = readSessions();
  const session = sessions[sessionId];
  if (!session) return null;

  Object.assign(session, updates);
  sessions[sessionId] = session;
  writeSessions(sessions);
  return session;
}

export function deleteSession(sessionId: string): void {
  const sessions = readSessions();
  const session = sessions[sessionId];
  if (session) {
    // Clean up files
    try { unlinkSync(session.filePath); } catch { /* ignore */ }
    if (session.pdfPath) {
      try { unlinkSync(session.pdfPath); } catch { /* ignore */ }
    }
    delete sessions[sessionId];
    writeSessions(sessions);
  }
}

/**
 * Clean up expired sessions (older than TTL).
 * Call periodically or after processing.
 */
export function cleanupExpiredSessions(): number {
  const sessions = readSessions();
  const cutoff = Date.now() - TTL_MS;
  let removed = 0;

  for (const [id, session] of Object.entries(sessions)) {
    if (session.createdAt < cutoff) {
      try { unlinkSync(session.filePath); } catch { /* ignore */ }
      if (session.pdfPath) {
        try { unlinkSync(session.pdfPath); } catch { /* ignore */ }
      }
      delete sessions[id];
      removed++;
    }
  }

  if (removed > 0) {
    writeSessions(sessions);
  }

  return removed;
}

export { UPLOADS_DIR };
