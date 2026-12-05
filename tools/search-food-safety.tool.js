import { tool } from "@langchain/core/tools";
import { z } from "zod";

/**
 * Step 5 Tool: Searches published food safety standards, cold-chain guidelines,
 * and food rescue compliance research via the Crossref API.
 */
export const searchFoodSafetyGuidelinesTool = tool(
  async ({ topic }) => {
    const searchQuery = `${topic} food safety rescue cold chain guidelines`;
    const response = await fetch(
      `https://api.crossref.org/works?query=${encodeURIComponent(searchQuery)}&rows=3`,
    );

    if (!response.ok) {
      throw new Error("Could not search Crossref for food safety guidelines");
    }

    const data = await response.json();
    const papers = data.message?.items ?? [];

    if (papers.length === 0) {
      return `No published food safety guidelines or studies were found for "${topic}".`;
    }

    return papers
      .map((paper, index) => {
        const title = paper.title?.[0] ?? "Title unavailable";
        const publisher = paper.publisher ?? "Source unavailable";
        const url = paper.URL ?? "URL unavailable";

        return `${index + 1}. ${title} (${publisher})\n${url}`;
      })
      .join("\n\n");
  },
  {
    name: "search_food_safety_guidelines",
    description:
      "Search for published food safety standards, regulatory research, and food rescue compliance sources.",
    schema: z.object({
      topic: z
        .string()
        .min(2)
        .describe(
          "The food safety or rescue topic to research (e.g., 'hot food holding', 'allergen labeling', 'cold chain transport')",
        ),
    }),
  },
);