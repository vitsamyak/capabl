import mammoth from "mammoth";
import { PDFParse } from "pdf-parse";

export const MAX_RESUME_BYTES = 10 * 1024 * 1024;
export const MAX_EXTRACTED_CHARS = 24000;

export type ResumeFormat = "pdf" | "docx";

export class ResumeValidationError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = "ResumeValidationError";
    this.status = status;
  }
}

export interface ParsedResumeResult {
  format: ResumeFormat;
  fileName: string;
  text: string;
  preview: string;
  charCount: number;
}

const PDF_MAGIC = Buffer.from("%PDF-");
const ZIP_MAGIC = Buffer.from([0x50, 0x4b, 0x03, 0x04]);

const ALLOWED_PDF_MIMES = new Set(["application/pdf", "application/x-pdf", ""]);
const ALLOWED_DOCX_MIMES = new Set([
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/zip",
  "application/octet-stream",
  "",
]);

export function sanitizeFileName(name: string): string {
  const base = name.split(/[/\\]/).pop() || "resume";
  return base.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) || "resume";
}

export function normalizeResumeText(raw: string): string {
  return raw
    .replace(/\u0000/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, MAX_EXTRACTED_CHARS);
}

export function validateResumeFile(input: {
  name: string;
  mimeType: string;
  buffer: Buffer;
}): ResumeFormat {
  const { name, mimeType, buffer } = input;
  const lowerName = name.toLowerCase();

  if (!buffer || buffer.length === 0) {
    throw new ResumeValidationError("Uploaded resume file is empty.", 400);
  }

  if (buffer.length > MAX_RESUME_BYTES) {
    throw new ResumeValidationError(
      "Upload a valid PDF or DOCX resume under 10MB.",
      413
    );
  }

  const isPdfMagic =
    buffer.length >= PDF_MAGIC.length &&
    buffer.subarray(0, PDF_MAGIC.length).equals(PDF_MAGIC);
  const isZipMagic =
    buffer.length >= ZIP_MAGIC.length &&
    buffer.subarray(0, ZIP_MAGIC.length).equals(ZIP_MAGIC);

  if (lowerName.endsWith(".pdf")) {
    if (!ALLOWED_PDF_MIMES.has(mimeType) || !isPdfMagic) {
      throw new ResumeValidationError(
        "Invalid PDF signature. Upload an authentic PDF file.",
        400
      );
    }
    return "pdf";
  }

  if (lowerName.endsWith(".docx")) {
    if (!ALLOWED_DOCX_MIMES.has(mimeType) || !isZipMagic) {
      throw new ResumeValidationError(
        "Invalid DOCX signature. Upload an authentic .docx file.",
        400
      );
    }
    return "docx";
  }

  throw new ResumeValidationError(
    "Upload a valid PDF or DOCX resume under 10MB.",
    400
  );
}

export async function parseResumeBuffer(input: {
  name: string;
  mimeType: string;
  buffer: Buffer;
}): Promise<ParsedResumeResult> {
  const format = validateResumeFile(input);
  const fileName = sanitizeFileName(input.name);
  let extracted = "";

  try {
    if (format === "pdf") {
      const parser = new PDFParse({ data: new Uint8Array(input.buffer) });
      try {
        const result = await parser.getText();
        extracted = result.text || "";
      } finally {
        await parser.destroy();
      }
    } else {
      const result = await mammoth.extractRawText({ buffer: input.buffer });
      extracted = result.value || "";
    }
  } catch (err) {
    if (err instanceof ResumeValidationError) throw err;
    throw new ResumeValidationError(
      "Unable to parse resume contents. Ensure the file is not encrypted or corrupted.",
      400
    );
  }

  const text = normalizeResumeText(extracted);
  if (!text) {
    throw new ResumeValidationError(
      "No readable text could be extracted from this resume.",
      400
    );
  }

  return {
    format,
    fileName,
    text,
    preview: text.slice(0, 400),
    charCount: text.length,
  };
}
