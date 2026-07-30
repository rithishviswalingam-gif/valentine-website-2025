import { readFileSync, mkdtempSync, existsSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { execSync } from "node:child_process";

/**
 * Extract text from a PDF file using a lightweight built-in parser.
 * Falls back to reading raw text between BT/ET markers.
 */
export function extractPdfText(filePath: string): string {
  const buffer = readFileSync(filePath);
  const text = decodePdfText(buffer);

  if (text.trim().length > 50) {
    return text;
  }

  // If we got very little text, try a strings-based approach as fallback
  try {
    const result = execSync(`strings "${filePath}" 2>/dev/null || true`, { encoding: "utf-8" });
    const filtered = result
      .split("\n")
      .filter((line) => line.trim().length > 3)
      .join("\n");
    if (filtered.trim().length > text.trim().length) {
      return filtered;
    }
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
  } catch (_) {
    // ignore
  }

  return text;
}

/**
 * Extract text from a DOCX file by unzipping and reading word/document.xml.
 */
export function extractDocxText(filePath: string): string {
  const tmpDir = mkdtempSync(join(tmpdir(), "docx-"));
  try {
    // Unzip the DOCX
    execSync(`unzip -o "${filePath}" -d "${tmpDir}" 2>/dev/null || true`, { encoding: "utf-8" });

    const docXmlPath = join(tmpDir, "word", "document.xml");
    if (!existsSync(docXmlPath)) {
      throw new Error(
        "Invalid DOCX: word/document.xml not found",
      );
    }

    const xml = readFileSync(docXmlPath, "utf-8");
    return stripXmlTags(xml);
  } finally {
    try {
      rmSync(tmpDir, { recursive: true, force: true });
    } catch {
      // ignore cleanup errors
    }
  }
}

/**
 * Determine file type and extract text.
 */
export function extractResumeText(
  filePath: string,
  fileType: string,
): string {
  const normalized = fileType.toLowerCase().trim();

  if (
    normalized === "pdf" ||
    normalized === "application/pdf"
  ) {
    return extractPdfText(filePath);
  }

  if (
    normalized === "docx" ||
    normalized ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return extractDocxText(filePath);
  }

  throw new Error(`Unsupported file type: ${fileType}. Only PDF and DOCX are supported.`);
}

// ---------------------------------------------------------------------------
// PDF text extraction helpers
// ---------------------------------------------------------------------------

/**
 * Minimal PDF text extractor.
 * Looks for text blocks between BT/ET operators and extracts string operands.
 */
function decodePdfText(buffer: Buffer): string {
  const str = buffer.toString("latin1");
  const blocks: string[] = [];

  // Find all BT...ET blocks
  const btRegex = /BT([\s\S]*?)ET/g;
  let match: RegExpExecArray | null;

  while ((match = btRegex.exec(str)) !== null) {
    const block = match[1];
    if (!block) continue;
    const text = extractTextFromBlock(block);
    if (text) blocks.push(text);
  }

  return blocks.join("\n");
}

function extractTextFromBlock(block: string): string {
  const parts: string[] = [];

  // Extract parenthesized strings: (text)
  // Handle balanced parentheses
  const parenRegex = /\(([^)]*)\)/g;
  let match: RegExpExecArray | null;
  while ((match = parenRegex.exec(block)) !== null) {
    const text = match[1];
    if (text && text.trim()) {
      parts.push(decodePdfString(text));
    }
  }

  // Handle hex strings: <hex>
  const hexRegex = /<([0-9A-Fa-f]+)>/g;
  while ((match = hexRegex.exec(block)) !== null) {
    const hex = match[1];
    if (hex) {
      const decoded = Buffer.from(hex, "hex").toString("utf-8");
      if (decoded.trim()) parts.push(decoded);
    }
  }

  return parts.join(" ");
}

/**
 * Decode PDF string escapes: \n, \r, \t, \\, \(, \), \ooo
 */
function decodePdfString(s: string): string {
  return s
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, "\r")
    .replace(/\\t/g, "\t")
    .replace(/\\\\/g, "\\")
    .replace(/\\\(/g, "(")
    .replace(/\\\)/g, ")")
    .replace(/\\([0-7]{1,3})/g, (_, oct) =>
      String.fromCharCode(parseInt(oct, 8)),
    );
}

// ---------------------------------------------------------------------------
// DOCX helpers
// ---------------------------------------------------------------------------

/**
 * Strip XML tags and decode entities from DOCX XML.
 */
function stripXmlTags(xml: string): string {
  // Remove XML tags
  let text = xml.replace(/<[^>]+>/g, " ");

  // Handle common XML entities
  text = text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x2019;/g, "'")
    .replace(/&#x201C;/g, '"')
    .replace(/&#x201D;/g, '"')
    .replace(/&#x2013;/g, "–")
    .replace(/&#x2014;/g, "—")
    .replace(/&#x2026;/g, "…")
    .replace(/&#x2022;/g, "•")
    .replace(/&#x([0-9A-Fa-f]+);/g, (_, hex: string) =>
      String.fromCharCode(parseInt(hex, 16)),
    )
    .replace(/&#(\d+);/g, (_, dec: string) =>
      String.fromCharCode(parseInt(dec, 10)),
    );

  // Collapse whitespace
  text = text.replace(/\s+/g, " ").trim();

  // Split paragraph markers
  text = text.replace(/<\/w:p[ >][^>]*>/gi, "\n");
  text = text.replace(/<w:p[ >][^>]*>/gi, "");
  text = text.replace(/<w:br[^>]*\/>/gi, "\n");
  text = text.replace(/<w:tab[^>]*\/>/gi, "\t");

  // Clean up multiple newlines
  text = text.replace(/\n{3,}/g, "\n\n");

  return text.trim();
}
