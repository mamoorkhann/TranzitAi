// lib/adzuna.js
// Thin wrapper around the Adzuna Job Search API
// Docs: https://developer.adzuna.com/docs/search

const BASE_URL = "https://api.adzuna.com/v1/api/jobs";

// Supported Adzuna country codes -> display labels (extend as needed)
export const ADZUNA_COUNTRIES = [
  { code: "us", label: "United States" },
  { code: "gb", label: "United Kingdom" },
  { code: "in", label: "India" },
  { code: "ca", label: "Canada" },
  { code: "au", label: "Australia" },
  { code: "de", label: "Germany" },
  { code: "sg", label: "Singapore" },
];

/**
 * Search jobs on Adzuna.
 * @param {Object} params
 * @param {string} params.country - Adzuna country code, e.g. "us"
 * @param {string} params.what - Search keywords (e.g. industry/role/skills)
 * @param {number} [params.page=1]
 * @param {number} [params.resultsPerPage=20]
 * @param {boolean} [params.useAndMatching=false] - If true, requires ALL keywords
 *   in `what` to match (Adzuna's `what_and` param) instead of ANY keyword (`what`).
 */
export async function searchAdzunaJobs({
  country,
  what,
  page = 1,
  resultsPerPage = 20,
  useAndMatching = false,
}) {
  const appId = process.env.ADZUNA_APP_ID;
  const appKey = process.env.ADZUNA_APP_KEY;

  if (!appId || !appKey) {
    throw new Error("Adzuna API credentials are not configured");
  }

  const url = new URL(`${BASE_URL}/${country}/search/${page}`);

  url.searchParams.set("app_id", appId);
  url.searchParams.set("app_key", appKey);
  url.searchParams.set("results_per_page", String(resultsPerPage));
  url.searchParams.set(useAndMatching ? "what_and" : "what", what);
  url.searchParams.set("content-type", "application/json");

  const res = await fetch(url.toString(), {
    next: { revalidate: 60 * 30 }, // cache 30 minutes
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Adzuna API error (${res.status}): ${text}`);
  }

  const data = await res.json();

  return (data.results || []).map((job) => ({
    id: job.id,
    title: job.title,
    company: job.company?.display_name || "Unknown Company",
    location: job.location?.display_name || "Not specified",
    description: job.description || "",
    url: job.redirect_url,
    salaryMin: job.salary_min || null,
    salaryMax: job.salary_max || null,
    created: job.created,
    category: job.category?.label || null,
  }));
}
