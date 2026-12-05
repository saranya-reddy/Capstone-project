import { Schema, model, Types } from "mongoose";

/**
 * Schema for storing AI-saved coordinator notes, food safety reminders,
 * or pickup observations linked to a FoodGuideline (Step 5 Tool Calling).
 */
const noteSchema = new Schema(
  {
    guidelineId: {
      type: Types.ObjectId,
      ref: "FoodGuideline",
      required: [true, "Guideline ID is required"],
      index: true,
    },

    content: {
      type: String,
      required: [true, "Note content is required"],
      trim: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    strict: "throw",
  },
);

export const NoteModel = model("Note", noteSchema);