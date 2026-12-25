import assert from "node:assert/strict";
import { tracksByTitle } from "./music-room-tracks";
import { masterTrackShareUrls, sharedTrackIndex, trackShareUrl } from "./music-track-share";

assert.equal(tracksByTitle.length, 17);
assert.equal(new Set(Object.values(masterTrackShareUrls)).size, 17);
tracksByTitle.forEach(([, file], i) => {
  const url = new URL(trackShareUrl(file));
  assert.equal(url.origin, "https://papalifecoach.com");
  assert.equal(url.pathname, "/music-room");
  assert.equal(url.searchParams.get("track"), file);
  assert.equal(url.searchParams.get("utm_content"), file);
  assert.equal(url.hash, "#listen");
  assert.equal(sharedTrackIndex(url.search), i);
});
assert.equal(sharedTrackIndex("?track=https%3A%2F%2Funtrusted.invalid%2Fa.mp3"), 0);
assert.equal(sharedTrackIndex(""), 0);
console.log("17 unique canonical song share links select the exact approved track; invalid links fall back safely.");
