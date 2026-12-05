import { ChatOllama } from "@langchain/ollama";
import {
  AIMessage,
  HumanMessage,
  SystemMessage,
} from "@langchain/core/messages";

const chatModel = new ChatOllama({
  model: "qwen3:4b",
  baseUrl: "http://localhost:11434",
  temperature: 0,
});

/**
 * Rewrites context-dependent follow-up questions into standalone vector search queries
 * using prior conversation turns (Steps 4 & 5).
 */
export async function generateStandaloneQuery(
  currentQuery,
  conversationHistory = [],
) {
  if (typeof currentQuery !== "string" || currentQuery.trim() === "") {
    throw new Error("A non-empty query is required");
  }

  const normalizedQuery = currentQuery.trim();

  const messages = [
    new SystemMessage(`
      You rewrite follow-up questions into standalone search queries for Community Food Rescue operations.

      Use the conversation history only to understand references such as
      "it", "they", "that", "this", "those", and omitted subjects.

      Rules:
      1. Preserve the user's original meaning.
      2. Do not answer the question.
      3. Do not add facts that are not present in the conversation.
      4. Return only the rewritten standalone query.
      5. Do not include explanations, labels, quotation marks, or formatting.
    `),
  ];

  for (const message of conversationHistory) {
    if (message.role === "user") {
      messages.push(new HumanMessage(message.content));
    }
    if (message.role === "assistant") {
      messages.push(new AIMessage(message.content));
    }
  }

  messages.push(
    new HumanMessage(
      `Rewrite this follow-up question as a standalone search query: ${normalizedQuery}`,
    ),
  );

  const response = await chatModel.invoke(messages);
  return response.content.trim();
}