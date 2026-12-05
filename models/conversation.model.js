import { Schema, model, Types } from "mongoose";

/**
 * Represents a single turn (user or assistant) inside a food rescue conversation.
 */
const messageSchema = new Schema(
  {
    role: {
      type: String,
      enum: {
        values: ["user", "assistant"],
        message: "Message role must be user or assistant",
      },
      required: [true, "Message role is required"],
    },

    content: {
      type: String,
      required: [true, "Message content is required"],
      trim: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

/**
 * Represents a multi-turn conversation scoped to a specific FoodGuideline
 * (Updated across Steps 4 & 5 to support conversational RAG and tool calling).
 */
const conversationSchema = new Schema(
  {
    guidelineId: {
      type: Types.ObjectId,
      ref: "FoodGuideline",
      required: [true, "Guideline ID is required"],
      index: true,
    },

    messages: {
      type: [messageSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
    strict: "throw",
  },
);

export const ConversationModel = model("Conversation", conversationSchema);