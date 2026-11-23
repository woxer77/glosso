export interface YouTubePlaylistItem {
  videoId: string;
  lessonNumber: number;
  title: string;
  duration: number; // in seconds
  thumbnailUrl: string;
}

export interface YouTubePlaylistData {
  playlistId: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  author: string;
  etag?: string;
  totalLessons: number;
  items: YouTubePlaylistItem[];
}

export interface PlaylistUpdateCheckResult {
  hasChanges: boolean;
  newEtag?: string;
  newTotal?: number;
}
