import { tool } from "@langchain/core/tools";
import { z } from "zod";

/**
 * Step 6 Agent Tool: Searches food distribution pilot programs and logistics
 * research relevant to community food rescue operations.
 */
export const searchFoodDistributionTrialsTool = tool(
  async ({ category, location }) => {
    console.log("[Tool started] search_food_distribution_trials");
    console.log("[Arguments]", { category, location });

    const searchQuery = `${category} food distribution pilot trial ${location}`;
    const url = `https://europepmc.org/api/get/articleApi?query=${encodeURIComponent(
      searchQuery,
    )}&resultType=core&format=json&pageSize=3`;

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(
        "Could not search food distribution trials and pilot studies",
      );
    }

    const data = await response.json();
    const results = data.resultList?.result ?? [];

    const trials = results.map((study) => ({
      studyId: study.id ?? "ID-N/A",
      title: study.title ?? "Title unavailable",
      journal: study.journalInfo?.journal?.title ?? "Journal unavailable",
      publicationYear: study.pubYear ?? "Year unavailable",
      authorString: study.authorString ?? "Authors unavailable",
      sourceUrl: study.doi
        ? `https://doi.org/${study.doi}`
        : `https://europepmc.org/article/${study.source}/${study.id}`,
    }));

    console.log("[Tool result]", { trials });
    console.log("[Tool completed] search_food_distribution_trials");

    return JSON.stringify({ trials });
  },
  {
    name: "search_food_distribution_trials",
    description:
      "Search food distribution pilot programs, cold-chain logistics trials, and community rescue studies by food category and location. Use when evaluating surplus recovery logistics.",
    schema: z.object({
      category: z
        .string()
        .min(2)
        .describe(
          "The food category or rescue focus, such as 'perishable produce' or 'cooked meals'",
        ),
      location: z
        .string()
        .min(2)
        .describe(
          "The region or logistics context, such as 'urban community' or 'regional cold chain'",
        ),
    }),
  },
);