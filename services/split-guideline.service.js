import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

/**
 * Splits a food safety manual, volunteer SOP, or uploaded guideline document
 * into overlapping chunks (800 chars, 120 overlap) for vector indexing (Steps 2 & 3).
 */
export async function splitGuidelineToChunks(guidelineContent) {
  if (typeof guidelineContent !== "string" || guidelineContent.trim() === "") {
    const error = new Error("Non-empty guideline content is required for chunking");
    error.statusCode = 400;
    throw error;
  }

  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 800,
    chunkOverlap: 120,
  });

  const chunksList = await splitter.splitText(guidelineContent);
  return chunksList;
}