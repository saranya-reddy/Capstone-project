import { tool } from "@langchain/core/tools";
import { z } from "zod";

/**
 * Step 5 Tool: Searches for academic papers and research studies via Crossref,
 * tailored for Community Food Rescue and food security initiatives.
 */
export const searchAcademicPapersTool = tool(
  async ({ topic }) => {
    console.log("[Tool started] search_academic_papers");
    console.log("[Arguments]", { topic });

    const searchQuery = `${topic} food rescue food waste reduction safety`;
    const response = await fetch(
      `https://api.crossref.org/works?query=${encodeURIComponent(searchQuery)}&rows=3`,
    );

    if (!response.ok) {
      throw new Error("Could not search Crossref for academic papers");
    }

    const data = await response.json();
    const papers = data.message?.items ?? [];

    if (papers.length === 0) {
      return `No academic papers were found for "${topic}".`;
    }

    const results = papers
      .map((paper, index) => {
        const title = paper.title?.[0] ?? "Title unavailable";
        const publisher = paper.publisher ?? "Publisher unavailable";
        const url = paper.URL ?? "URL unavailable";

        return `${index + 1}. ${title} (${publisher})\n${url}`;
      })
      .join("\n\n");

    console.log("[Tool result]", { results });
    console.log("[Tool completed] search_academic_papers");

    return results;
  },
  {
    name: "search_academic_papers",
    description:
      "Search for academic research papers related to food rescue, surplus distribution, and food security. Use when the user asks for scholarly sources or research studies.",
    schema: z.object({
      topic: z
        .string()
        .min(2)
        .describe("The research topic or food recovery subject to search for"),
    }),
  },
);