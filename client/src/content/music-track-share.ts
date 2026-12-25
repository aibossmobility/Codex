import { tracksByTitle } from "./music-room-tracks";

export const MUSIC_ROOM_URL = "https://papalifecoach.com/music-room";

/** One stable, public link per approved recording; no personal identifiers. */
export function trackShareUrl(file: string): string {
  const url = new URL(MUSIC_ROOM_URL);
  url.searchParams.set("track", file);
  url.searchParams.set("utm_source", "music_share");
  url.searchParams.set("utm_medium", "referral");
  url.searchParams.set("utm_campaign", "papa_life_music");
  url.searchParams.set("utm_content", file);
  url.hash = "listen";
  return url.toString();
}

/** Unknown/invalid links fall back to the first approved song, never external audio. */
export function sharedTrackIndex(search: string): number {
  const file = new URLSearchParams(search).get("track");
  const index = tracksByTitle.findIndex(([, name]) => name === file);
  return index < 0 ? 0 : index;
}

export const masterTrackShareUrls = Object.fromEntries(
  tracksByTitle.map(([, file]) => [file, trackShareUrl(file)])
);
