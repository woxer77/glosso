export interface YouTubePlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  setVolume: (volume: number) => void;
  getVolume: () => number;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  getPlayerState: () => number;
}

export interface PlayerStore {
  player: YouTubePlayerInstance | null;
  isPlaying: boolean;
  isReady: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  videoHeight: number;

  setPlayer: (player: YouTubePlayerInstance | null) => void;
  setIsPlaying: (isPlaying: boolean) => void;
  setIsReady: (isReady: boolean) => void;
  setCurrentTime: (time: number) => void;
  setDuration: (duration: number) => void;
  setVolume: (volume: number) => void;
  setVideoHeight: (height: number) => void;
  toggleMute: () => void;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
  seekTo: (seconds: number) => void;
  rewind: (seconds?: number) => void;
  forward: (seconds?: number) => void;
  reset: () => void;
}
