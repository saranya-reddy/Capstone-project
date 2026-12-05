import { tool } from "@langchain/core/tools";
import { z } from "zod";

/**
 * Step 6 Agent Tool: Searches published food rescue and food waste reduction
 * research papers via the Europe PMC API.
 */
export const searchFoodRescueResearchTool = tool(
  async ({ topic }) => {
    console.log("[Tool started] search_food_rescue_research");
    console.log("[Arguments]", { topic });

    const searchQuery = `(${topic}) AND (food rescue OR food waste reduction) AND HAS_ABSTRACT:Y`;
    const url = `https://europepmc.org/api/get/articleApi?query=${encodeURIComponent(searchQuery)}&resultType=core&format=json&pageSize=5`;

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("Could not search food rescue research papers");
    }

    const data = await response.json();
    const results = data.resultList?.result ?? [];

    const papers = results.map((paper) => ({
      title: paper.title,
      abstract: paper.abstractText,
      authors: paper.authorString,
      publicationYear: paper.pubYear,
      doi: paper.doi ?? null,
      sourceUrl: paper.doi
        ? `https://doi.org/${paper.doi}`
        : `https://europepmc.org/article/${paper.source}/${paper.id}`,
    }));

    console.log("[Tool result]", { papers });
    console.log("[Tool completed] search_food_rescue_research");

    return JSON.stringify({ papers });
  },
  {
    name: "search_food_rescue_research",
    description:
      "Search published food rescue, food waste reduction, and cold-chain safety research papers by topic. Returns titles, abstracts, and publication details. Use when the user asks for scholarly evidence or best practices in food recovery.",
    schema: z.object({
      topic: z
        .string()
        .min(2)
        .describe(
          "The food rescue or waste reduction topic to research, such as 'perishable food redistribution'",
        ),
    }),
  },
);