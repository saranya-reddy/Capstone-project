import express from "express";
import { Types } from "mongoose";
import { splitGuidelineToChunks } from "../services/split-guideline.service.js";
import { FoodGuidelineModel } from "../models/foodGuidelineModel.js";
import { GuidelineChunkModel } from "../models/guidelineChunkModel.js";
import { generateChunkEmbeddings } from "../services/generate-embeddings.service.js";
import { generateQueryEmbedding } from "../services/generate-query-embedding.service.js";
import {
  generateChatAnswerWithTools,
  generateRagAnswer,
} from "../services/llm.service.js";
import { upload } from "../middlewares/multer.middleware.js";
import { extractTextFromFile } from "../services/text-extraction.service.js";
import { ConversationModel } from "../models/conversation.model.js";
import { generateStandaloneQuery } from "../services/generate-standalone-query.service.js";

export const foodGuidelineRouter = express.Router();

/**
 * ============================================================================
 * STEP 2: TEXT INGESTION PIPELINE (POST /api/guidelines)
 * ============================================================================
 */
foodGuidelineRouter.post("/", async (req, res) => {
  let { title, content } = req.body;
  if (!title || !content) {
    const error = new Error("Title and content are required");
    error.statusCode = 400;
    throw error;
  }

  let newGuideline = await FoodGuidelineModel.create({ title, content });
  let chunksList = await splitGuidelineToChunks(content);
  let chunksWithEmbeddings = await generateChunkEmbeddings(
    newGuideline._id,
    chunksList,
  );
  let result = await GuidelineChunkModel.insertMany(chunksWithEmbeddings);

  res.status(201).json({
    success: true,
    message: "Food rescue guideline created",
    data: { guidelineId: newGuideline._id, chunkCount: result.length },
  });
});

/**
 * ============================================================================
 * STEP 2: RETRIEVAL & GENERATION (POST /api/guidelines/:guidelineId/search)
 * ============================================================================
 */
foodGuidelineRouter.post("/:guidelineId/search", async (req, res) => {
  let guidelineId = req.params.guidelineId;

  if (!Types.ObjectId.isValid(guidelineId)) {
    const error = new Error("Invalid guideline ID");
    error.statusCode = 400;
    throw error;
  }

  let isGuidelineFound = await FoodGuidelineModel.findById(guidelineId);
  if (!isGuidelineFound) {
    const error = new Error("Guideline not found");
    error.statusCode = 404;
    throw error;
  }

  let query = req.body.query;
  let queryEmbedding = await generateQueryEmbedding(query);
  const guidelineObjectId = new Types.ObjectId(guidelineId);

  const semanticSearchResult = await GuidelineChunkModel.aggregate([
    {
      $vectorSearch: {
        index: "guideline_vector_index",
        path: "embedding",
        queryVector: queryEmbedding,
        numCandidates: 100,
        limit: 5,
        filter: {
          guidelineId: guidelineObjectId,
        },
      },
    },
    {
      $project: {
        _id: 0,
        guidelineId: 1,
        chunkIndex: 1,
        chunkText: 1,
        score: {
          $meta: "vectorSearchScore",
        },
      },
    },
  ]);

  const answer = await generateRagAnswer(query, semanticSearchResult);

  res.status(200).json({
    success: true,
    answer,
    relevantChunks: semanticSearchResult,
  });
});

/**
 * ============================================================================
 * STEP 3: FILE UPLOAD & INGESTION PIPELINE (POST /api/guidelines/upload)
 * ============================================================================
 * Parses uploaded PDFs/Text files via Multer and text-extraction service,
 * chunks content, generates embeddings, and saves to MongoDB.
 */
foodGuidelineRouter.post(
  "/upload",
  upload.single("file"),
  async (req, res) => {
    const title = req.body.title?.trim();
    const uploadedFile = req.file;

    if (!title) {
      const error = new Error("Guideline title is required");
      error.statusCode = 400;
      throw error;
    }

    if (!uploadedFile) {
      const error = new Error("Please upload a file");
      error.statusCode = 400;
      throw error;
    }

    // Extract text from the uploaded file buffer (PDF or TXT)
    const content = await extractTextFromFile(
      uploadedFile.buffer,
      uploadedFile.mimetype,
    );

    const newGuideline = await FoodGuidelineModel.create({
      title,
      content,
    });

    const chunksList = await splitGuidelineToChunks(content);

    if (chunksList.length === 0) {
      const error = new Error("Unable to create chunks from the uploaded file");
      error.statusCode = 422;
      throw error;
    }

    const chunksWithEmbeddings = await generateChunkEmbeddings(
      newGuideline._id,
      chunksList,
    );

    const savedChunks = await GuidelineChunkModel.insertMany(chunksWithEmbeddings);

    res.status(201).json({
      success: true,
      message: "File uploaded and food rescue guideline processed successfully",
      data: {
        guidelineId: newGuideline._id,
        chunkCount: savedChunks.length,
      },
    });
  },
);

/**
 * ============================================================================
 * STEPS 4 & 5: CONVERSATIONAL RAG + TOOL CALLING CHAT (POST /api/guidelines/chat)
 * ============================================================================
 * Supports multi-turn follow-up questions grounded in a specific FoodGuideline
 * by rewriting follow-up queries into standalone search queries, storing
 * chat history in ConversationModel, and invoking bound tools when requested.
 */
foodGuidelineRouter.post("/chat", async (req, res) => {
  // Get the query and one identifier from the request body.
  const { query, guidelineId, conversationId } = req.body;

  // Accept either guidelineId for a new conversation or
  // conversationId for a follow-up message, but not both.
  if ((!guidelineId && !conversationId) || (guidelineId && conversationId)) {
    const error = new Error(
      "Provide either guidelineId or conversationId, but not both",
    );
    error.statusCode = 400;
    throw error;
  }

  // Ensure that the user provided a valid query.
  if (typeof query !== "string" || query.trim() === "") {
    const error = new Error("A non-empty query is required");
    error.statusCode = 400;
    throw error;
  }

  // Remove unnecessary whitespace from the query.
  const currentQuery = query.trim();

  // These variables are populated based on whether the request
  // starts a new conversation or continues an existing one.
  let activeGuidelineId;
  let activeConversationId;
  let conversationHistory = [];
  let standaloneQuery = currentQuery;

  if (conversationId) {
    // Ensure that conversationId is a valid MongoDB ObjectId.
    if (!Types.ObjectId.isValid(conversationId)) {
      const error = new Error("Invalid conversation ID");
      error.statusCode = 400;
      throw error;
    }

    // Find the existing conversation.
    const conversation = await ConversationModel.findById(conversationId);

    if (!conversation) {
      const error = new Error("Conversation not found");
      error.statusCode = 404;
      throw error;
    }

    // Use the guideline associated with the existing conversation.
    activeGuidelineId = conversation.guidelineId || conversation.articleId;
    activeConversationId = conversation._id;

    // Use only the latest messages to control the LLM context size.
    conversationHistory = conversation.messages.slice(-10);

    // Rewrite the follow-up question as an independent search query.
    standaloneQuery = await generateStandaloneQuery(
      currentQuery,
      conversationHistory,
    );

    console.log("Standalone query :", standaloneQuery);
  } else {
    // Ensure that guidelineId is a valid MongoDB ObjectId.
    if (!Types.ObjectId.isValid(guidelineId)) {
      const error = new Error("Invalid guideline ID");
      error.statusCode = 400;
      throw error;
    }

    // Verify that the selected food rescue guideline exists.
    const guideline = await FoodGuidelineModel.findById(guidelineId);

    if (!guideline) {
      const error = new Error("Guideline not found");
      error.statusCode = 404;
      throw error;
    }

    activeGuidelineId = guideline._id;

    // Create an empty conversation for the first message.
    const conversation = await ConversationModel.create({
      guidelineId: activeGuidelineId,
      messages: [],
    });

    activeConversationId = conversation._id;
  }

  // Generate an embedding for the standalone search query.
  const queryEmbedding = await generateQueryEmbedding(standaloneQuery);

  // Retrieve chunks only from the food rescue guideline associated
  // with the current conversation.
  const semanticSearchResult = await GuidelineChunkModel.aggregate([
    {
      $vectorSearch: {
        index: "guideline_vector_index",
        path: "embedding",
        queryVector: queryEmbedding,
        numCandidates: 100,
        limit: 5,
        filter: {
          guidelineId: activeGuidelineId,
        },
      },
    },
    {
      $project: {
        _id: 0,
        guidelineId: 1,
        chunkIndex: 1,
        chunkText: 1,
        score: {
          $meta: "vectorSearchScore",
        },
      },
    },
  ]);

  // Generate a context-aware answer and execute any requested food rescue tools.
  const { answer, toolResult } = await generateChatAnswerWithTools(
    currentQuery,
    semanticSearchResult,
    conversationHistory,
  );

  // Add the current user question and assistant answer
  // to the same conversation.
  await ConversationModel.findByIdAndUpdate(activeConversationId, {
    $push: {
      messages: {
        $each: [
          {
            role: "user",
            content: currentQuery,
          },
          {
            role: "assistant",
            content: answer,
          },
        ],
      },
    },
  });

  // Return the conversation ID, answer, toolResult, and retrieved chunks.
  res.status(200).json({
    success: true,
    data: {
      conversationId: activeConversationId,
      answer,
      toolResult,
      relevantChunks: semanticSearchResult,
    },
  });
});