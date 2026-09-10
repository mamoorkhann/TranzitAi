"use server";

import { db } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";

/**
 * Generate an AI response using OpenRouter.
 */
async function generateWithOpenRouter(prompt) {
  const response = await fetch(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openrouter/auto",
        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],
      }),
    },
  );

  const data = await response.json();

  if (!response.ok) {
    console.error("OpenRouter Error:", data);
    throw new Error("Failed to generate AI response");
  }

  if (!data.choices || !data.choices[0]?.message?.content) {
    console.error("Invalid OpenRouter response:", data);
    throw new Error("Invalid AI response");
  }

  return data.choices[0].message.content;
}

/**
 * Generate industry insights using AI.
 */
export const generateAIInsights = async (industry) => {
  if (!industry) {
    throw new Error("Industry is required");
  }

  const prompt = `
Analyze the current state of the ${industry} industry and provide insights in ONLY the following JSON format:

{
  "salaryRanges": [
    {
      "role": "string",
      "min": number,
      "max": number,
      "median": number,
      "location": "string"
    }
  ],
  "growthRate": number,
  "demandLevel": "High" | "Medium" | "Low",
  "topSkills": ["skill1", "skill2"],
  "marketOutlook": "Positive" | "Neutral" | "Negative",
  "keyTrends": ["trend1", "trend2"],
  "recommendedSkills": ["skill1", "skill2"]
}

IMPORTANT:
- Return ONLY valid JSON.
- Do NOT include markdown.
- Do NOT include code fences.
- Include at least 5 common roles in salaryRanges.
- Each salary range must contain min, max, median, and location.
- Growth rate should be a percentage number.
- Include at least 5 skills in topSkills.
- Include at least 5 trends in keyTrends.
- Include at least 5 skills in recommendedSkills.
`;

  try {
    const text = await generateWithOpenRouter(prompt);

    // Remove Markdown code fences if the AI adds them.
    const cleanedText = text
      .replace(/```json\s*/gi, "")
      .replace(/```\s*/g, "")
      .trim();

    const insights = JSON.parse(cleanedText);

    return insights;
  } catch (error) {
    console.error("AI Insights Parsing Error:", error);
    throw new Error("Failed to generate industry insights");
  }
};

/**
 * Get industry insights for the currently logged-in user.
 *
 * If insights do not exist, they are generated.
 * If existing insights have reached their nextUpdate date,
 * they are regenerated.
 *
 * Current update interval: 7 days.
 */
export async function getIndustryInsights() {
  const { userId } = await auth();

  if (!userId) {
    throw new Error("Unauthorized");
  }

  const user = await db.user.findUnique({
    where: {
      clerkUserId: userId,
    },
    include: {
      industryInsight: true,
    },
  });

  if (!user) {
    throw new Error("User not found");
  }

  if (!user.industry) {
    throw new Error("User industry is not set");
  }

  const now = new Date();

  /**
   * Generate insights if:
   * 1. No insights exist, OR
   * 2. Existing insights have reached their next update date.
   */
  const shouldUpdate =
    !user.industryInsight || user.industryInsight.nextUpdate <= now;

  if (shouldUpdate) {
    const insights = await generateAIInsights(user.industry);

    /**
     * If insights already exist, update them.
     * Otherwise, create a new record.
     */
    if (user.industryInsight) {
      const updatedIndustryInsight = await db.industryInsight.update({
        where: {
          id: user.industryInsight.id,
        },
        data: {
          salaryRanges: insights.salaryRanges,
          growthRate: insights.growthRate,
          demandLevel: insights.demandLevel,
          topSkills: insights.topSkills,
          marketOutlook: insights.marketOutlook,
          keyTrends: insights.keyTrends,
          recommendedSkills: insights.recommendedSkills,

          // Schedule the next update for 7 days from now.
          lastUpdated: now,
          nextUpdate: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
        },
      });

      return updatedIndustryInsight;
    }

    const industryInsight = await db.industryInsight.create({
      data: {
        industry: user.industry,
        ...insights,

        // Schedule the next update for 7 days from now.
        lastUpdated: now,
        nextUpdate: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
      },
    });

    return industryInsight;
  }

  return user.industryInsight;
}
