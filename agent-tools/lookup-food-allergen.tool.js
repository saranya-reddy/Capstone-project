import { tool } from "@langchain/core/tools";
import { z } from "zod";

/**
 * Step 6 Agent Tool: Retrieves official FDA food recall and allergen enforcement
 * reports for a specific food item or ingredient via openFDA.
 */
export const lookupFoodAllergenTool = tool(
  async ({ foodItem }) => {
    console.log("[Tool started] lookup_food_allergen");
    console.log("[Arguments]", { foodItem });

    const url = `https://api.fda.gov/food/enforcement.json?search=${encodeURIComponent(`reason_for_recall:"${foodItem}"`)}&limit=1`;

    const response = await fetch(url);

    if (response.status === 404) {
      return JSON.stringify({
        recall: null,
        message: `No active FDA recall or allergen safety alerts were found for "${foodItem}".`,
      });
    }

    if (!response.ok) {
      throw new Error("Could not retrieve food safety and recall information");
    }

    const data = await response.json();
    const enforcement = data.results[0];

    const recallInfo = {
      recallNumber: enforcement.recall_number,
      recallDate: enforcement.recall_initiation_date,
      firmName: enforcement.recalling_firm,
      productDescription: enforcement.product_description,
      reasonForRecall: enforcement.reason_for_recall,
      status: enforcement.status,
      distributionPattern: enforcement.distribution_pattern,
      classification: enforcement.classification,
      sourceUrl: `https://api.fda.gov/food/enforcement.json?search=recall_number:${encodeURIComponent(
        enforcement.recall_number,
      )}`,
    };

    console.log("[Tool result]", { recallInfo });
    console.log("[Tool completed] lookup_food_allergen");

    return JSON.stringify({ recall: recallInfo });
  },
  {
    name: "lookup_food_allergen",
    description:
      "Retrieve official FDA food recall, contamination, and allergen safety alerts for a specific food item or ingredient. Use when verifying surplus food safety before distribution.",
    schema: z.object({
      foodItem: z
        .string()
        .min(2)
        .describe(
          "The food item, ingredient, or allergen to check, such as 'milk', 'peanut', or 'sandwich'",
        ),
    }),
  },
);