import type { RecommendationItem } from "../types/dashboard";

export const RECOMMENDATIONS: readonly RecommendationItem[] = [
  {
    title: "English to Automatism — Full Course",
    channel: "English Galaxy",
    url: "https://www.youtube.com/playlist?list=PLD6SPjEPomaustGSgYNsn3V62BTQeH85X",
    dotClass: "bg-text-dim",
  },
  {
    title: "Golden English Playlist — Zero to Advanced",
    channel: "English Galaxy",
    url: "https://www.youtube.com/playlist?list=PL3KDFIV9zTkzKyHAKHhZSIWfRZwY6UBNX",
    dotClass: "bg-blue-500",
  },
] as const;
