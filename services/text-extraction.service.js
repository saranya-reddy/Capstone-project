import { extractText } from "unpdf";

function createError(message, statusCode) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

/**
 * Remove common extraction noise while preserving paragraphs and meaning.
 */
function cleanExtractedText(text) {
  return text
    .replace(/\u0000|\uFEFF/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/\u00A0/g, " ")
    .replace(/\.{3,}/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/(?:\.[ \t]*){3,}/g, " ")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function extractPdfText(fileBuffer) {
  const pdfData = new Uint8Array(fileBuffer);
  const { text } = await extractText(pdfData, {
    mergePages: true,
  });
  return text;
}

/**
 * Extract and clean text from an uploaded PDF or TXT food rescue document (Step 3).
 */
export async function extractTextFromFile(fileBuffer, mimeType) {
  if (!Buffer.isBuffer(fileBuffer) || fileBuffer.length === 0) {
    throw createError("A valid, non-empty file buffer is required", 400);
  }

  if (typeof mimeType !== "string" || mimeType.trim() === "") {
    throw createError("File MIME type is required", 400);
  }

  let extractedText;

  switch (mimeType) {
    case "application/pdf":
      extractedText = await extractPdfText(fileBuffer);
      break;

    case "text/plain":
      extractedText = fileBuffer.toString("utf8");
      break;

    default:
      throw createError(
        "Unsupported file type. Only PDF and TXT files are allowed",
        415,
      );
  }

  const cleanedText = cleanExtractedText(extractedText);

  if (!cleanedText) {
    throw createError("No readable text was found in the uploaded file", 422);
  }

  return cleanedText;
}