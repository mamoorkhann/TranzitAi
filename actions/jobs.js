"use server";

import { auth } from "@clerk/nextjs/server";
import { db } from "@/lib/prisma";
import { searchAdzunaJobs } from "@/lib/adzuna";

// Simple keyword-overlap scoring — no AI call needed, fast & free
function scoreJobMatch(job, userSkills = []) {
  if (!userSkills.length) return 0;

  const text = `${job.title} ${job.description}`.toLowerCase();

  const matchedSkills = userSkills.filter((skill) =>
    text.includes(skill.toLowerCase()),
  );

  return Math.round((matchedSkills.length / userSkills.length) * 100);
}

export async function getRelevantJobs({ country = "us" } = {}) {
  const { userId } = await auth();
  if (!userId) throw new Error("Unauthorized");

  const user = await db.user.findUnique({
    where: { clerkUserId: userId },
  });

  if (!user) throw new Error("User not found");
  if (!user.industry) {
    throw new Error("Please complete your profile before viewing jobs");
  }

  // industry is stored like "tech-software-development" — turn into keywords
  const searchTerm = user.industry.replace(/-/g, " ");

  const jobs = await searchAdzunaJobs({
    country,
    what: searchTerm,
    useAndMatching: true, // require ALL industry keywords to match, cuts noise
    resultsPerPage: 30, // fetch extra since some will be filtered out below
  });

  const userSkills = user.skills || [];

  const scoredJobs = jobs
    .map((job) => ({
      ...job,
      matchScore: scoreJobMatch(job, userSkills),
    }))
    .filter((job) => job.matchScore > 0) // drop zero-relevance jobs
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 20); // cap back to 20 after filtering

  return scoredJobs;
}
