import { tool } from "@langchain/core/tools";
import { z } from "zod";

/**
 * Step 5 Tool: Looks up food storage protocols, safe holding temperatures,
 * and shelf-life standards via Wikipedia/public reference APIs.
 */
export const lookupStorageProtocolTool = tool(
  async ({ foodCategory }) => {
    const searchQuery = `${foodCategory} food safety storage temperature shelf life`;
    const response = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(searchQuery)}&srlimit=3&format=json`,
    );

    if (!response.ok) {
      throw new Error("Could not retrieve food storage protocol references");
    }

    const data = await response.json();
    const pages = data.query?.search ?? [];

    if (pages.length === 0) {
      return `No storage protocol references were found for "${foodCategory}".`;
    }

    return pages
      .map((page, index) => {
        const pageUrl = `https://en.wikipedia.org/wiki/${encodeURIComponent(
          page.title.replace(/ /g, "_"),
        )}`;
        const snippet = page.snippet.replace(/<\/?[^>]+(>|$)/g, "");

        return `${index + 1}. ${page.title}\nSummary: ${snippet}...\nReference: ${pageUrl}`;
      })
      .join("\n\n");
  },
  {
    name: "lookup_storage_protocol",
    description:
      "Look up food storage protocols, safe temperature holding limits, and shelf-life guidelines for a specific food category.",
    schema: z.object({
      foodCategory: z
        .string()
        .min(2)
        .describe(
          "The food category or item to look up (e.g., 'cooked rice', 'dairy products', 'fresh produce')",
        ),
    }),
  },
);