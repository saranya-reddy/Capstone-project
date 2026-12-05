import { Schema, model } from "mongoose";

/**
 * Schema for storing Food Safety Manuals, Volunteer SOPs, and Uploaded Guidelines
 * (Steps 2 & 3).
 */
const foodGuidelineSchema = new Schema(
  {
    title: {
      type: String,
      required: [true, "Guideline title is required"],
      trim: true,
    },

    content: {
      type: String,
      required: [true, "Guideline content is required"],
      trim: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    strict: "throw",
  },
);

export const FoodGuidelineModel = model("FoodGuideline", foodGuidelineSchema);