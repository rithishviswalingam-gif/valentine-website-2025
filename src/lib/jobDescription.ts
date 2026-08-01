/**
 * Job Description handling utilities.
 *
 * ResumePixel supports job descriptions up to 50,000 characters.
 * For AI optimization of oversized descriptions, we use deterministic
 * section extraction and aggregation — no model calls for extraction,
 * only for the final optimization pass.
 */

/** The documented supported maximum length for a job description. */
export const MAX_JOB_DESCRIPTION_LENGTH = 50_000;

/**
 * Job description sections extracted deterministically from raw text.
 */
export interface JobSections {
  /** The full original text (preserved byte-for-byte). */
  fullText: string;
  /** Combined extracted key content (requirements, qualifications, responsibilities, skills, about). */
  keyContent: string;
  /** Individual extracted sections. */
  sections: {
    summary: string;
    requirements: string;
    qualifications: string;
    responsibilities: string;
    skills: string;
    about: string;
    other: string;
  };
  /** Total length of keyContent. */
  keyContentLength: number;
  /** Whether extraction was applied (true if fullText exceeded the extraction threshold). */
  wasExtracted: boolean;
}

// ---------------------------------------------------------------------------
// Section header patterns (case-insensitive, common across job postings)
// ---------------------------------------------------------------------------

const SECTION_PATTERNS: Array<{ key: keyof JobSections["sections"]; pattern: RegExp }> = [
  {
    key: "qualifications",
    pattern: /(?:^|\n)\s*(?:minimum\s+)?qualifications?:?\s*\n/i,
  },
  {
    key: "requirements",
    pattern: /(?:^|\n)\s*(?:key\s+)?(?:job\s+)?requirements?:?\s*\n/i,
  },
  {
    key: "responsibilities",
    pattern: /(?:^|\n)\s*(?:key\s+)?(?:core\s+)?(?:primary\s+)?(?:job\s+)?(?:role\s+)?(?:duties\s+&?\s+)?responsibilit(?:y|ies):?\s*\n/i,
  },
  {
    key: "skills",
    pattern: /(?:^|\n)\s*(?:required\s+)?(?:technical\s+)?(?:key\s+)?skills(?:\s*&?\s*(?:experience|competencies|qualifications))?:?\s*\n/i,
  },
  {
    key: "about",
    pattern: /(?:^|\n)\s*(?:about\s+)?(?:the\s+)?(?:company|us|this\s+role|the\s+role|the\s+position|the\s+team|our\s+team|who\s+we\s+are)(?:\s*:)?\s*\n/i,
  },
  {
    key: "summary",
    pattern: /(?:^|\n)\s*(?:job\s+)?(?:position\s+)?(?:role\s+)?(?:overview|summary|description):?\s*\n/i,
  },
];

// ---------------------------------------------------------------------------
// Deterministic cleaning
// ---------------------------------------------------------------------------

/**
 * Clean a job description for storage and processing.
 * Preserves paragraphs, bullets, special characters, and pasted formatting.
 * Normalizes line endings to \n, trims leading/trailing whitespace only.
 * Does NOT truncate or modify content.
 */
export function cleanJobDescription(text: string): string {
  return (
    text
      // Normalize Windows line endings
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n")
      // Collapse 3+ consecutive blank lines to 2
      .replace(/\n{3,}/g, "\n\n")
      // Trim leading/trailing whitespace but preserve internal structure
      .trim()
  );
}

// ---------------------------------------------------------------------------
// Staged section extraction (deterministic, no AI)
// ---------------------------------------------------------------------------

/**
 * Extract key sections from a job description using regex patterns.
 * Returns both the full text and the extracted key content.
 *
 * @param text - The raw job description text
 * @param extractionThreshold - Only extract if text exceeds this length (default: 15000)
 */
export function extractJobDescriptionSections(
  text: string,
  extractionThreshold: number = 15_000,
): JobSections {
  const fullText = cleanJobDescription(text);

  const emptySections: JobSections["sections"] = {
    summary: "",
    requirements: "",
    qualifications: "",
    responsibilities: "",
    skills: "",
    about: "",
    other: "",
  };

  if (fullText.length <= extractionThreshold) {
    return {
      fullText,
      keyContent: fullText,
      sections: emptySections,
      keyContentLength: fullText.length,
      wasExtracted: false,
    };
  }

  // Find all section boundaries
  interface SectionMatch {
    key: keyof JobSections["sections"];
    start: number;
    end: number;
  }

  const matches: SectionMatch[] = [];

  for (const { key, pattern } of SECTION_PATTERNS) {
    // Reset lastIndex for global regexes
    const regex = new RegExp(pattern.source, pattern.flags.includes("g") ? pattern.flags : pattern.flags + "g");
    let match: RegExpExecArray | null;
    while ((match = regex.exec(fullText)) !== null) {
      matches.push({
        key,
        start: match.index,
        end: match.index + match[0].length,
      });
    }
  }

  // Sort by position
  matches.sort((a, b) => a.start - b.start);

  // Extract content between section headers
  const sections: JobSections["sections"] = { ...emptySections };

  for (let i = 0; i < matches.length; i++) {
    const current = matches[i]!;
    const next = matches[i + 1];
    const contentStart = current.end;
    const contentEnd = next ? next.start : fullText.length;

    let content = fullText.slice(contentStart, contentEnd).trim();

    // For sections that are typically bullet-heavy, preserve bullets
    content = normalizeSectionContent(content);

    if (content) {
      const existing = sections[current.key];
      sections[current.key] = existing ? `${existing}\n\n${content}` : content;
    }
  }

  // If no sections were found, use the first portion as "other"
  if (Object.values(sections).every((v) => !v)) {
    // Take the first 20,000 chars as the key content
    sections.other = fullText.slice(0, 20_000).trim();
  }

  // Build key content from extracted sections
  const keyContent = buildKeyContent(sections);

  return {
    fullText,
    keyContent,
    sections,
    keyContentLength: keyContent.length,
    wasExtracted: true,
  };
}

/**
 * Normalize section content: preserve bullet characters and structure.
 */
function normalizeSectionContent(content: string): string {
  return (
    content
      // Keep bullet markers intact
      .replace(/\n\s*[•·●○■□▪▫►▸▹◦⦁]/g, "\n•")
      .replace(/\n\s*[-–—](?=\s)/g, "\n•")
      .replace(/\n\s*\*(?=\s)/g, "\n•")
      // Collapse excessive whitespace within lines
      .replace(/[ \t]{2,}/g, " ")
      // Normalize blank lines
      .replace(/\n{3,}/g, "\n\n")
      .trim()
  );
}

/**
 * Build a single key-content string from extracted sections.
 * Prioritizes: requirements, qualifications, responsibilities, skills, summary, about, other.
 */
function buildKeyContent(sections: JobSections["sections"]): string {
  const parts: string[] = [];
  const order: Array<keyof JobSections["sections"]> = [
    "requirements",
    "qualifications",
    "responsibilities",
    "skills",
    "summary",
    "about",
    "other",
  ];

  for (const key of order) {
    const content = sections[key];
    if (content) {
      const label = key.charAt(0).toUpperCase() + key.slice(1);
      parts.push(`${label}:\n${content}`);
    }
  }

  return parts.join("\n\n");
}

/**
 * Prepare job description text for AI model consumption.
 * If the full text is within a safe limit, returns it unchanged.
 * If too large, returns extracted key content plus a truncation notice.
 *
 * @param text - The raw job description
 * @param maxChars - Maximum characters to send to the model (default: 25000)
 * @returns The text to send to the model, and whether extraction was used
 */
export function prepareJobDescriptionForAI(
  text: string,
  maxChars: number = 25_000,
): { text: string; wasTruncated: boolean } {
  const cleaned = cleanJobDescription(text);

  if (cleaned.length <= maxChars) {
    return { text: cleaned, wasTruncated: false };
  }

  // Use section extraction
  const extracted = extractJobDescriptionSections(cleaned, maxChars);

  // If key content is still too large, truncate with notice
  if (extracted.keyContent.length > maxChars) {
    const truncated = extracted.keyContent.slice(0, maxChars);
    const notice = `\n\n[Note: The original job description was ${cleaned.length.toLocaleString()} characters. Only the most relevant ${maxChars.toLocaleString()} characters of key sections were used for optimization.]`;
    return {
      text: truncated + notice,
      wasTruncated: true,
    };
  }

  // If key content + notice fits, include the notice
  const notice = `\n\n[Note: The original job description was ${cleaned.length.toLocaleString()} characters. Key sections were extracted (${extracted.keyContentLength.toLocaleString()} chars) for optimization to stay within processing limits.]`;
  const combined = extracted.keyContent + notice;

  if (combined.length <= maxChars) {
    return { text: combined, wasTruncated: true };
  }

  return { text: extracted.keyContent, wasTruncated: true };
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

/**
 * Validate a job description against the supported limits.
 * Returns an error message string if invalid, or null if valid.
 */
export function validateJobDescription(text: string | null | undefined): string | null {
  if (!text || text.trim().length === 0) {
    return "Job description is required.";
  }

  if (text.trim().length < 20) {
    return "Job description is required (minimum 20 characters).";
  }

  if (text.length > MAX_JOB_DESCRIPTION_LENGTH) {
    return `Job description is too long (${text.length.toLocaleString()} characters). The maximum supported length is ${MAX_JOB_DESCRIPTION_LENGTH.toLocaleString()} characters.`;
  }

  return null;
}
