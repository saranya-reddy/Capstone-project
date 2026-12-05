import { OllamaEmbeddings } from "@langchain/ollama";

// Configure Ollama 2560-dimensional embedding model (Steps 2 & 3)
const embeddingModel = new OllamaEmbeddings({
  model: "qwen3-embedding:4b",
  baseUrl: "http://localhost:11434",
});

/**
 * Generates 2560-dimensional embeddings for every text chunk belonging to a FoodGuideline.
 */
export async function generateChunkEmbeddings(guidelineId, listOfChunks) {
  if (!guidelineId || !Array.isArray(listOfChunks) || listOfChunks.length === 0) {
    throw new Error("Guideline ID and a non-empty array of chunks are required.");
  }

  for (const chunk of listOfChunks) {
    if (typeof chunk !== "string" || chunk.trim() === "") {
      throw new Error("Each chunk must be a non-empty string.");
    }
  }

  const listOfChunkAndEmbeddings = [];
  for (const [index, chunk] of listOfChunks.entries()) {
    const chunkText = chunk.trim();
    const embedding = await embeddingModel.embedQuery(chunkText);

    listOfChunkAndEmbeddings.push({
      guidelineId,
      chunkText,
      chunkIndex: index,
      embedding,
    });
  }

  return listOfChunkAndEmbeddings;
}