import { Schema, model, Types } from "mongoose";

/**
 * Schema for storing split text chunks and 2560-dimensional Ollama embeddings
 * linked to a parent FoodGuideline (Steps 2 & 3).
 */
const guidelineChunkSchema = new Schema(
  {
    guidelineId: {
      type: Types.ObjectId,
      ref: "FoodGuideline",
      required: [true, "Guideline ID is required"],
      index: true,
    },

    chunkText: {
      type: String,
      required: [true, "Chunk text is required"],
      trim: true,
    },

    chunkIndex: {
      type: Number,
      required: [true, "Chunk index is required"],
      min: [0, "Chunk index cannot be negative"],
    },

    embedding: {
      type: [Number],
      required: [true, "Chunk embedding is required"],
      validate: {
        validator: (embedding) =>
          Array.isArray(embedding) && embedding.length === 2560,
        message: "Embedding must contain exactly 2560 dimensions",
      },
    },
  },
  {
    timestamps: true,
    versionKey: false,
    strict: "throw",
  },
);

// Prevent duplicate chunk indices for the same guideline
guidelineChunkSchema.index({ guidelineId: 1, chunkIndex: 1 }, { unique: true });

export const GuidelineChunkModel = model(
  "GuidelineChunk",
  guidelineChunkSchema,
);