import express from "express";
import { foodRescueKnowledgeModel } from "../models/foodRescueKnowledgeModel.js";
import { generateEmbedding } from "../services/generate-embedding.service.js";

export const foodRescueKnowledgeRouter = express.Router();

// Create food rescue knowledge / safety rule
foodRescueKnowledgeRouter.post("/", async (req, res) => {
  // Get sentence from req
  const { sentence } = req.body;
  if (!sentence || typeof sentence !== "string" || sentence.trim() === "") {
    const error = new Error("A non-empty food rescue rule or sentence is required");
    error.statusCode = 400;
    throw error;
  }

  // Get embedding of this sentence
  const embedding = await generateEmbedding(sentence.trim());
  // Save sentence in db
  await foodRescueKnowledgeModel.create({ sentence: sentence.trim(), embedding });
  // Send res
  res.status(201).json({ success: true, message: "Food rescue knowledge created" });
});

// Search for matching food rescue rules / notes
foodRescueKnowledgeRouter.post("/search", async (req, res) => {
  // Get user's query from req
  const query = req.body.query;
  if (!query || typeof query !== "string" || query.trim() === "") {
    const error = new Error("A non-empty search query is required");
    error.statusCode = 400;
    throw error;
  }

  // Get embedding of user's query
  const queryEmbedding = await generateEmbedding(query.trim());
  // Vector search
  const results = await foodRescueKnowledgeModel.aggregate([
    {
      $vectorSearch: {
        index: "vector_index",
        path: "embedding",
        queryVector: queryEmbedding,
        numCandidates: 10,
        limit: 3,
      },
    },
    {
      $project: {
        _id: 0,
        sentence: 1,
        score: {
          $meta: "vectorSearchScore",
        },
      },
    },
  ]);
  // Send res
  res.status(200).json({ success: true, results });
});