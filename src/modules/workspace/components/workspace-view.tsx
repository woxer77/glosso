"use client";

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WorkspaceContent, type WorkspaceContentProps } from "./workspace-content";

export function WorkspaceView({ courseId, lessonId, userEmail }: WorkspaceContentProps) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <WorkspaceContent courseId={courseId} lessonId={lessonId} userEmail={userEmail} />
    </QueryClientProvider>
  );
}
