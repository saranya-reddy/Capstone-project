import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { NoteModel } from "../models/note.model.js";

/**
 * Step 5 Tool: Saves a coordinator note, food handling reminder,
 * or pickup observation linked to a specific FoodGuideline.
 */
export const saveNoteTool = tool(
  async ({ guidelineId, content }) => {
    const savedNote = await NoteModel.create({
      guidelineId,
      content: content.trim(),
    });

    return {
      success: true,
      noteId: savedNote._id,
      guidelineId: savedNote.guidelineId,
      content: savedNote.content,
      message: "Food rescue coordinator note saved successfully.",
    };
  },
  {
    name: "save_note",
    description:
      "Save a food rescue coordinator note, safety reminder, or pickup observation for a specific food rescue guideline.",
    schema: z.object({
      guidelineId: z
        .string()
        .describe("The MongoDB ObjectId of the food rescue guideline"),
      content: z
        .string()
        .min(1)
        .describe("The note content or food handling reminder to save"),
    }),
  },
);