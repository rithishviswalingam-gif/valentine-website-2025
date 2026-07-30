/**
 * Minimal zero-dependency PDF generator for resume text.
 * Generates a simple text-based PDF using raw PDF operators.
 */

// PDF standard fonts don't need embedding
const FONT_NAME = "Helvetica";
const FONT_SIZE = 11;
const MARGIN_LEFT = 50;
const MARGIN_TOP = 50;
const MARGIN_BOTTOM = 50;
const PAGE_WIDTH = 612; // US Letter
const PAGE_HEIGHT = 792;
const LINE_HEIGHT = 14;
const USABLE_WIDTH = PAGE_WIDTH - MARGIN_LEFT * 2;

/**
 * Escape PDF string special characters.
 */
function pdfEscape(s: string): string {
  return s
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/\r/g, "")
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "");
}

/**
 * Generate a simple PDF buffer from text content.
 */
export function generatePdf(text: string): Buffer {
  const lines = wrapText(text);
  const pages = paginate(lines);
  const objects: string[] = [];
  const objectOffsets: number[] = [];

  // Object 1: Pages tree
  const pagesKids = pages.map((_, i) => 3 + i * 2); // page objects: 3, 5, 7...
  const pagesRef = `1 0 obj
<< /Type /Pages /Kids [${pagesKids.map((k) => `${k} 0 R`).join(" ")}] /Count ${pages.length} >>
endobj`;
  objects.push(pagesRef);
  objectOffsets.push(0); // will compute real offsets later

  // Object 2: Font
  const fontRef = `2 0 obj
<< /Type /Font /Subtype /Type1 /BaseFont /${FONT_NAME} >>
endobj`;
  objects.push(fontRef);
  objectOffsets.push(0);

  // Generate page objects
  for (let i = 0; i < pages.length; i++) {
    const pageObjNum = 3 + i * 2;
    const contentObjNum = pageObjNum + 1;

    // Content stream
    const contentStream = buildContentStream(pages[i]!);
    const contentRef = `${contentObjNum} 0 obj
<< /Length ${contentStream.length} >>
stream
${contentStream}
endstream
endobj`;
    objects.push(`% placeholder content ${i}`); // replaced below
    objectOffsets.push(0);

    // Page object
    const pageRef = `${pageObjNum} 0 obj
<< /Type /Page /Parent 1 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Contents ${contentObjNum} 0 R /Resources << /Font << /F1 2 0 R >> >> >>
endobj`;
    objects.push(`% placeholder page ${i}`); // replaced below
    objectOffsets.push(0);

    // Replace placeholders with real content
    objects[objects.length - 2] = contentRef;
    objects[objects.length - 1] = pageRef;
  }

  // Build PDF
  const header = "%PDF-1.4\n%\xFF\xFF\xFF\xFF\n";
  let body = "";
  const offsets: number[] = [];

  // Object 1: Pages
  offsets.push(header.length + body.length);
  body += objects[0]! + "\n";

  // Object 2: Font
  offsets.push(header.length + body.length);
  body += objects[1]! + "\n";

  // Remaining objects
  for (let i = 2; i < objects.length; i++) {
    offsets.push(header.length + body.length);
    body += objects[i]! + "\n";
  }

  // Cross-reference table
  const xrefOffset = header.length + body.length;
  const numObjects = objects.length;
  let xref = `xref\n0 ${numObjects + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) {
    xref += `${String(offset).padStart(10, "0")} 00000 n \n`;
  }

  // Trailer
  const trailer = `trailer
<< /Size ${numObjects + 1} /Root 1 0 R >>
startxref
${xrefOffset}
%%EOF`;

  return Buffer.from(header + body + xref + trailer, "latin1");
}

interface TextLine {
  text: string;
  y: number;
  isSectionHeader: boolean;
}

function wrapText(text: string): TextLine[] {
  const rawLines = text.split("\n");
  const result: TextLine[] = [];
  let y = PAGE_HEIGHT - MARGIN_TOP;

  for (const raw of rawLines) {
    const trimmed = raw.trimEnd();

    if (trimmed === "") {
      y -= LINE_HEIGHT * 0.7;
      result.push({ text: "", y, isSectionHeader: false });
      continue;
    }

    // Detect section headers (ALL CAPS lines, or lines ending with colon)
    const isHeader =
      trimmed.length > 0 &&
      trimmed === trimmed.toUpperCase() &&
      trimmed.length > 2 &&
      /^[A-Z][A-Z\s&/-]+$/.test(trimmed);

    const isSubHeader =
      !isHeader &&
      trimmed.length > 0 &&
      (trimmed.endsWith(":") ||
        /^[A-Z][a-z]+ [A-Z][a-z]+$/.test(trimmed.split("|")[0]?.trim() ?? ""));

    const wrapped = wrapLine(trimmed, USABLE_WIDTH);

    for (let i = 0; i < wrapped.length; i++) {
      const line = wrapped[i]!;
      result.push({
        text: line,
        y,
        isSectionHeader: isHeader && i === 0,
      });
      y -= isHeader || isSubHeader ? LINE_HEIGHT * 1.3 : LINE_HEIGHT;
    }
  }

  return result;
}

function wrapLine(line: string, maxWidth: number): string[] {
  if (estimateWidth(line) <= maxWidth) return [line];

  const words = line.split(" ");
  const result: string[] = [];
  let current = "";

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (estimateWidth(test) <= maxWidth) {
      current = test;
    } else {
      if (current) result.push(current);
      current = word;
    }
  }
  if (current) result.push(current);
  return result;
}

function estimateWidth(text: string): number {
  // Rough estimate: ~5.5px per char for 11pt Helvetica
  return text.length * 5.5;
}

function paginate(lines: TextLine[]): TextLine[][] {
  const pages: TextLine[][] = [];
  let currentPage: TextLine[] = [];
  let currentY = PAGE_HEIGHT - MARGIN_TOP;

  for (const line of lines) {
    if (currentY < MARGIN_BOTTOM) {
      pages.push(currentPage);
      currentPage = [];
      currentY = PAGE_HEIGHT - MARGIN_TOP;
    }
    currentPage.push({ ...line, y: currentY });
    currentY -=
      line.isSectionHeader ? LINE_HEIGHT * 1.3 : LINE_HEIGHT;
  }

  if (currentPage.length > 0) {
    pages.push(currentPage);
  }

  return pages;
}

function buildContentStream(lines: TextLine[]): string {
  let stream = "BT\n";
  stream += `/F1 ${FONT_SIZE} Tf\n`;
  stream += `${LINE_HEIGHT} TL\n`;

  for (const line of lines) {
    const escaped = pdfEscape(line.text);
    if (line.isSectionHeader && line.text) {
      stream += `/F1 ${FONT_SIZE + 1} Tf\n`;
    } else {
      stream += `/F1 ${FONT_SIZE} Tf\n`;
    }
    stream += `1 0 0 1 ${MARGIN_LEFT} ${line.y} Tm\n`;
    stream += `(${escaped}) Tj\n`;
  }

  stream += "ET\n";
  return stream;
}
