import { OllamaEmbeddings } from "@langchain/ollama";

// Configure Ollama LangChain for Step 1 single-sentence semantic search
const embeddingModel = new OllamaEmbeddings({
  model: "nomic-embed-text:latest",
  baseUrl: "http://localhost:11434",
});

export async function generateEmbedding(sentence) {
  if (typeof sentence !== "string" || sentence.trim() === "") {
    const error = new Error("A non-empty sentence is required");
    error.statusCode = 400;
    throw error;
  }

  // Create embedding for the food rescue rule or note
  const embedding = await embeddingModel.embedQuery(sentence.trim());
  return embedding;
}