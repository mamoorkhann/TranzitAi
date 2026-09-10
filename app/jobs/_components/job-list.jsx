"use client";

import { useState, useEffect, useRef } from "react";
import useFetch from "@/hooks/use-fetch";
import { getRelevantJobs } from "@/actions/jobs";
import { ADZUNA_COUNTRIES } from "@/lib/adzuna";
import JobCard from "./job-card";
import { Loader2 } from "lucide-react";

export default function JobList({ initialJobs, initialError }) {
  const [country, setCountry] = useState("us");
  const [jobs, setJobs] = useState(initialJobs);
  const isFirstRender = useRef(true);

  const {
    loading,
    fn: fetchJobsFn,
    data: fetchedJobs,
    error,
  } = useFetch(getRelevantJobs);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    fetchJobsFn({ country });
  }, [country]);

  useEffect(() => {
    if (fetchedJobs) setJobs(fetchedJobs);
  }, [fetchedJobs]);

  const displayError = error?.message || initialError;

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <select
          value={country}
          onChange={(e) => setCountry(e.target.value)}
          className="border rounded-md px-3 py-2 text-sm bg-background"
        >
          {ADZUNA_COUNTRIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      {loading && (
        <div className="flex justify-center py-10">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      )}

      {displayError && <p className="text-sm text-red-500">{displayError}</p>}

      {!loading && jobs?.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No relevant jobs found. Try a different country or update your profile
          skills.
        </p>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {jobs?.map((job) => (
          <JobCard key={job.id} job={job} />
        ))}
      </div>
    </div>
  );
}
