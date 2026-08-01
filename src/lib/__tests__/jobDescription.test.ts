/**
 * Tests for job description handling utilities.
 * Run with: bun test
 */

import { describe, it, expect } from "bun:test";
import {
  MAX_JOB_DESCRIPTION_LENGTH,
  cleanJobDescription,
  extractJobDescriptionSections,
  prepareJobDescriptionForAI,
  validateJobDescription,
} from "../jobDescription";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Generate a job description string of approximately the given length. */
function generateJD(length: number): string {
  const paragraph =
    "We are looking for a talented Software Engineer to join our growing team. " +
    "You will design, develop, and maintain scalable web applications using modern technologies. " +
    "The ideal candidate has strong problem-solving skills and a passion for clean code.\n\n";
  const requirements =
    "Requirements:\n" +
    "• 5+ years of experience in software development\n" +
    "• Strong proficiency in TypeScript, React, and Node.js\n" +
    "• Experience with cloud platforms (AWS, GCP, or Azure)\n" +
    "• Excellent communication and teamwork skills\n" +
    "• Bachelor's degree in Computer Science or related field\n\n";
  const qualifications =
    "Qualifications:\n" +
    "• Experience building RESTful APIs and microservices\n" +
    "• Knowledge of database design (PostgreSQL, MongoDB)\n" +
    "• Familiarity with CI/CD pipelines and DevOps practices\n" +
    "• Experience with Docker and Kubernetes\n" +
    "• Understanding of software design patterns\n\n";
  const responsibilities =
    "Responsibilities:\n" +
    "• Design and implement new features for our platform\n" +
    "• Write clean, testable, and maintainable code\n" +
    "• Participate in code reviews and mentor junior developers\n" +
    "• Collaborate with product managers and designers\n" +
    "• Troubleshoot production issues and optimize performance\n\n";
  const about =
    "About Us:\n" +
    "We are a fast-growing startup revolutionizing the way people work. " +
    "Our mission is to make productivity tools accessible to everyone. " +
    "We value diversity, innovation, and work-life balance.\n";

  const template = paragraph + requirements + qualifications + responsibilities + about;
  const templateLen = template.length;

  if (length <= templateLen) {
    return template.slice(0, length).trimEnd();
  }

  // Repeat filler paragraphs to reach target length
  let result = template;
  const filler =
    "Additional context: This position requires strong analytical skills and the ability to work in a fast-paced environment. " +
    "The team values continuous learning and professional development. " +
    "We offer competitive compensation and comprehensive benefits.\n\n";

  while (result.length < length) {
    const remaining = length - result.length;
    if (remaining <= filler.length) {
      result += filler.slice(0, remaining);
    } else {
      result += filler;
    }
  }

  // Ensure exact length without trailing whitespace issues
  return result.slice(0, length).trimEnd();
}

/** Bullet-heavy job description for formatting preservation tests. */
const BULLET_HEAVY_JD = `Senior Product Manager

About The Role
We're looking for an experienced Product Manager to lead our core platform team.

What You'll Do:
• Define and drive the product roadmap for our core platform
• Work closely with engineering, design, and stakeholders
• Analyze user feedback and market trends to inform decisions
• Lead cross-functional initiatives from conception to launch

Requirements:
- 7+ years of product management experience
- Strong analytical and problem-solving skills
- Experience with B2B SaaS products
- Excellent communication and presentation skills

Nice to Have:
* MBA or advanced degree
* Experience with AI/ML products
* Knowledge of agile methodologies

Benefits:
— Competitive salary and equity
— Health, dental, and vision insurance
— Flexible work arrangements
— 401(k) matching`;

// ---------------------------------------------------------------------------
// cleanJobDescription
// ---------------------------------------------------------------------------

describe("cleanJobDescription", () => {
  it("preserves normal text unchanged", () => {
    const input = "We are looking for a Software Engineer.";
    expect(cleanJobDescription(input)).toBe(input);
  });

  it("normalizes Windows line endings to \\n", () => {
    const input = "Line 1\r\nLine 2\r\nLine 3";
    const expected = "Line 1\nLine 2\nLine 3";
    expect(cleanJobDescription(input)).toBe(expected);
  });

  it("trims leading and trailing whitespace", () => {
    const input = "\n\n  Hello World  \n\n";
    expect(cleanJobDescription(input)).toBe("Hello World");
  });

  it("preserves bullet characters (•, -, *)", () => {
    const cleaned = cleanJobDescription(BULLET_HEAVY_JD);
    expect(cleaned).toContain("•");
    expect(cleaned).toContain("- 7+ years");
    expect(cleaned).toContain("* MBA");
    expect(cleaned).toContain("— Competitive");
  });

  it("collapses 3+ blank lines to 2", () => {
    const input = "Paragraph 1\n\n\n\n\nParagraph 2";
    const result = cleanJobDescription(input);
    expect(result).toBe("Paragraph 1\n\nParagraph 2");
  });

  it("handles empty string", () => {
    expect(cleanJobDescription("")).toBe("");
  });

  it("handles string with only whitespace", () => {
    expect(cleanJobDescription("   \n \t  \n  ")).toBe("");
  });

  it("preserves special characters (emoji, unicode)", () => {
    const input = "We need a 🚀 engineer with résumé experience";
    expect(cleanJobDescription(input)).toBe(input);
  });

  it("handles exactly 50,000 characters without loss", () => {
    const jd = generateJD(MAX_JOB_DESCRIPTION_LENGTH);
    // trimEnd() may reduce length by 1-2 chars; core behavior is near-exact preservation
    expect(jd.length).toBeGreaterThanOrEqual(MAX_JOB_DESCRIPTION_LENGTH - 2);
    expect(jd.length).toBeLessThanOrEqual(MAX_JOB_DESCRIPTION_LENGTH);
    const cleaned = cleanJobDescription(jd);
    // Cleaning may trim trailing whitespace, but shouldn't lose significant content
    expect(cleaned.length).toBeGreaterThanOrEqual(MAX_JOB_DESCRIPTION_LENGTH - 10);
  });
});

// ---------------------------------------------------------------------------
// extractJobDescriptionSections
// ---------------------------------------------------------------------------

describe("extractJobDescriptionSections", () => {
  it("returns fullText as keyContent when under threshold", () => {
    const jd = generateJD(5_000);
    const result = extractJobDescriptionSections(jd, 15_000);
    expect(result.wasExtracted).toBe(false);
    expect(result.keyContent).toBe(result.fullText);
    expect(result.keyContentLength).toBe(result.fullText.length);
  });

  it("extracts sections for large job descriptions", () => {
    const jd = generateJD(20_000);
    const result = extractJobDescriptionSections(jd, 10_000);
    expect(result.wasExtracted).toBe(true);
    // Key content should be shorter than full text
    expect(result.keyContentLength).toBeLessThan(jd.length);
  });

  it("extracts requirements section", () => {
    const jd = generateJD(20_000);
    const result = extractJobDescriptionSections(jd, 10_000);
    // The template has a "Requirements:" section with bullets
    expect(result.sections.requirements.length).toBeGreaterThan(0);
    expect(result.sections.requirements).toContain("TypeScript");
  });

  it("extracts qualifications section", () => {
    const jd = generateJD(20_000);
    const result = extractJobDescriptionSections(jd, 10_000);
    expect(result.sections.qualifications.length).toBeGreaterThan(0);
  });

  it("extracts responsibilities section", () => {
    const jd = generateJD(20_000);
    const result = extractJobDescriptionSections(jd, 10_000);
    expect(result.sections.responsibilities.length).toBeGreaterThan(0);
  });

  it("extracts about section", () => {
    const jd = generateJD(20_000);
    const result = extractJobDescriptionSections(jd, 10_000);
    expect(result.sections.about.length).toBeGreaterThan(0);
  });

  it("handles empty input", () => {
    const result = extractJobDescriptionSections("");
    expect(result.wasExtracted).toBe(false);
    expect(result.keyContent).toBe("");
    expect(result.keyContentLength).toBe(0);
  });

  it("handles exactly MAX length input", () => {
    const jd = generateJD(MAX_JOB_DESCRIPTION_LENGTH);
    const result = extractJobDescriptionSections(jd, 15_000);
    expect(result.wasExtracted).toBe(true);
    // After cleanJobDescription trimming, length may be slightly less
    expect(result.fullText.length).toBeGreaterThanOrEqual(MAX_JOB_DESCRIPTION_LENGTH - 5);
    expect(result.fullText.length).toBeLessThanOrEqual(MAX_JOB_DESCRIPTION_LENGTH);
  });

  it("preserves bullet formatting in extracted sections", () => {
    const jd = generateJD(20_000);
    const result = extractJobDescriptionSections(jd, 10_000);
    if (result.sections.requirements) {
      // Bullets should be normalized to •
      const hasBullets = result.sections.requirements.includes("•");
      expect(hasBullets).toBe(true);
    }
  });
});

// ---------------------------------------------------------------------------
// prepareJobDescriptionForAI
// ---------------------------------------------------------------------------

describe("prepareJobDescriptionForAI", () => {
  it("returns text unchanged when under maxChars", () => {
    const jd = generateJD(5_000);
    const result = prepareJobDescriptionForAI(jd, 25_000);
    expect(result.wasTruncated).toBe(false);
    expect(result.text).toBe(cleanJobDescription(jd));
  });

  it("extracts key content when over maxChars", () => {
    const jd = generateJD(50_000);
    const result = prepareJobDescriptionForAI(jd, 10_000);
    expect(result.wasTruncated).toBe(true);
    // Should have a truncation notice
    expect(result.text).toContain("original job description was");
  });

  it("uses default maxChars of 25000", () => {
    const jd = generateJD(30_000);
    const result = prepareJobDescriptionForAI(jd);
    expect(result.wasTruncated).toBe(true);
  });

  it("handles exactly 50000 char input", () => {
    const jd = generateJD(MAX_JOB_DESCRIPTION_LENGTH);
    const result = prepareJobDescriptionForAI(jd, 25_000);
    expect(result.wasTruncated).toBe(true);
    // Keep key content bounded
    expect(result.text.length).toBeLessThanOrEqual(25_000 + 200); // +200 for notice
  });

  it("includes truncation notice with original char count", () => {
    const jd = generateJD(50_000);
    const result = prepareJobDescriptionForAI(jd, 10_000);
    // Notice should mention the original character count (may be slightly less after trimEnd)
    expect(result.text).toMatch(/original job description was\s[\d,]+ characters/);
  });
});

// ---------------------------------------------------------------------------
// validateJobDescription
// ---------------------------------------------------------------------------

describe("validateJobDescription", () => {
  it("returns null for valid input", () => {
    const jd = generateJD(5_000);
    expect(validateJobDescription(jd)).toBeNull();
  });

  it("rejects null/undefined", () => {
    expect(validateJobDescription(null)).toContain("required");
    expect(validateJobDescription(undefined)).toContain("required");
  });

  it("rejects empty string", () => {
    expect(validateJobDescription("")).toContain("required");
  });

  it("rejects whitespace-only string", () => {
    expect(validateJobDescription("   \n  ")).toContain("required");
  });

  it("rejects too-short input", () => {
    expect(validateJobDescription("Too short")).toContain("minimum 20");
  });

  it("accepts exactly 20 characters", () => {
    expect(validateJobDescription("12345678901234567890")).toBeNull();
  });

  it("accepts exactly MAX length", () => {
    const jd = generateJD(MAX_JOB_DESCRIPTION_LENGTH);
    expect(validateJobDescription(jd)).toBeNull();
  });

  it("rejects over MAX length", () => {
    const jd = generateJD(MAX_JOB_DESCRIPTION_LENGTH + 1);
    const error = validateJobDescription(jd);
    expect(error).toContain("too long");
    expect(error).toContain("50,000");
  });

  it("rejects far over MAX length", () => {
    const jd = generateJD(MAX_JOB_DESCRIPTION_LENGTH + 1000);
    const error = validateJobDescription(jd);
    expect(error).toContain("too long");
    // After trimEnd, may be slightly under; length mentioned should be > 50,000
    expect(error).toMatch(/is too long \(\d{2},\d{3} characters\)/);
  });
});

// ---------------------------------------------------------------------------
// MAX_JOB_DESCRIPTION_LENGTH constant
// ---------------------------------------------------------------------------

describe("MAX_JOB_DESCRIPTION_LENGTH", () => {
  it("is exactly 50,000", () => {
    expect(MAX_JOB_DESCRIPTION_LENGTH).toBe(50_000);
  });
});
