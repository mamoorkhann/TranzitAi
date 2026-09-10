import { getRelevantJobs } from "@/actions/jobs";
import JobList from "./_components/job-list";

export default async function JobsPage() {
  let initialJobs = [];
  let error = null;

  try {
    initialJobs = await getRelevantJobs({ country: "us" });
  } catch (err) {
    error = err.message;
  }

  return (
    <div className="container mx-auto px-4 pt-28 pb-6 space-y-4">
      <h1 className="font-bold gradient-title text-5xl md:text-6xl">
        Jobs For You
      </h1>
      <JobList initialJobs={initialJobs} initialError={error} />
    </div>
  );
}
