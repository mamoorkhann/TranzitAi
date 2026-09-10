"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, MapPin, Building2 } from "lucide-react";

export default function JobCard({ job }) {
  return (
    <Card className="flex flex-col justify-between">
      <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
        <div>
          <CardTitle className="text-sm font-medium">{job.title}</CardTitle>
          <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
            <Building2 className="h-3.5 w-3.5" />
            {job.company}
          </p>
          <p className="text-sm text-muted-foreground flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" />
            {job.location}
          </p>
        </div>

        {job.matchScore > 0 && (
          <Badge variant={job.matchScore >= 50 ? "default" : "secondary"}>
            {job.matchScore}% match
          </Badge>
        )}
      </CardHeader>

      <CardContent className="space-y-3">
        <p className="text-sm whitespace-pre-wrap line-clamp-3 text-muted-foreground">
          {job.description}
        </p>

        <a
          href={job.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm text-primary inline-flex items-center gap-1 hover:underline"
        >
          View and Apply <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </CardContent>
    </Card>
  );
}
