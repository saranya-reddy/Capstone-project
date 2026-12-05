import { Schema, model } from "mongoose";

/**
 * Schema for storing short Food Rescue rules, donor notes, or volunteer instructions
 * along with single-sentence vector embeddings (Step 1).
 */
const foodRescueKnowledgeSchema = new Schema(
  {
    sentence: {
      type: String,
      required: [true, "Food rescue rule or sentence is required"],
      trim: true,
    },
    embedding: {
      type: [Number],
      required: [true, "Sentence embedding is required"],
    },
  },
  {
    timestamps: true,
    versionKey: false,
    strict: "throw",
  },
);

export const foodRescueKnowledgeModel = model(
  "foodRescueKnowledge",
  foodRescueKnowledgeSchema,
);