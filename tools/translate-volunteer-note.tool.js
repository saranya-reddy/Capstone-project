import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { config } from "dotenv";

config();

/**
 * Step 5 Tool: Translates food rescue pickup instructions, allergen labels,
 * or volunteer notes into local languages (such as Telugu, Hindi, Tamil)
 * using the Sarvam AI translation API.
 */
export const translateVolunteerNoteTool = tool(
  async ({ text, sourceLanguage = "en-IN", targetLanguage = "te-IN" }) => {
    if (!process.env.SARVAM_API_KEY) {
      throw new Error("SARVAM_API_KEY is missing in environment variables");
    }

    const response = await fetch("https://api.sarvam.ai/translate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-subscription-key": process.env.SARVAM_API_KEY,
      },
      body: JSON.stringify({
        input: text,
        source_language_code: sourceLanguage,
        target_language_code: targetLanguage,
        model: "mayura:v1",
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Sarvam translation failed (${response.status}): ${errorText}`);
    }

    const data = await response.json();

    if (!data.translated_text) {
      throw new Error("Translation API returned an empty translation");
    }

    return data.translated_text;
  },
  {
    name: "translate_volunteer_note",
    description:
      "Translate food rescue volunteer pickup instructions, safety warnings, or donor notes into another language (e.g., Telugu 'te-IN', Hindi 'hi-IN').",
    schema: z.object({
      text: z
        .string()
        .min(1)
        .describe("The volunteer note, pickup instruction, or food safety warning to translate"),
      sourceLanguage: z
        .string()
        .default("en-IN")
        .describe("Source language code (e.g., 'en-IN')"),
      targetLanguage: z
        .string()
        .default("te-IN")
        .describe("Target language code (e.g., 'te-IN' for Telugu, 'hi-IN' for Hindi)"),
    }),
  },
);