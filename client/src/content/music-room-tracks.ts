import type albumLyrics from "./music-room-lyrics.json";

const tracks: ReadonlyArray<readonly [string, keyof typeof albumLyrics, string]> = [
  ["Believe, Encourage, and Live", "believe-encourage-live.m4a", "Lyrics: Brian Hill · Music / arrangement: Brian Hill & Suno AI"],
  ["Black Men Speak", "black-men-speak.mp3", "Lyrics: Brian Hill · Music / arrangement: William Whitley"],
  ["Dad’s Love (Slow Ballad)", "dads-love.m4a", "Lyrics: Brian Hill · Music / arrangement: Brian Hill & Suno AI"],
  ["God’s Personal Servant", "find-your-gps.m4a", "Lyrics: Brian Hill · Music / arrangement: Brian Hill & Suno AI"],
  ["Let Him In", "gps-suno.mp3", "Lyrics: Brian Hill · Music / arrangement: Brian Hill & Suno AI"],
  ["Dream and Find Your Answers", "dream-first-suno.mp3", "Lyrics: Brian Hill · Music / arrangement: William Whitley"],
  ["Pray Until Something Happens", "dream-and-pray.m4a", "Lyrics: Brian Hill · Music / arrangement: William Whitley"],
  ["Still Trying to Find My Voice", "foadc-ballad.m4a", "Lyrics: Brian Hill · Music / arrangement: Brian Hill & Suno AI"],
  ["Present, Not Perfect", "foadc-da7743c6.m4a", "Lyrics: Brian Hill · Music / arrangement: William Whitley"],
  ["You’re Really God Above", "god-above-60e62206.m4a", "Lyrics: Brian Hill · Music / arrangement: Brian Hill & Suno AI"],
  ["All My Words Turned to Faith", "god-above-f75554a5.m4a", "Lyrics: Brian Hill · Music / arrangement: Brian Hill & Suno AI"],
  ["Let the Fruit of My Life Speak", "let-the-fruit-of-my-life-speak-b030c7bf.m4a", "Lyrics: Brian Hill (AI-assisted) · Music / arrangement: Brian Hill & Suno AI"],
  ["More Than You Know", "more-than-you-know-20fac5a1.m4a", "Lyrics: Brian Hill · Music / arrangement: William Whitley"],
  ["Your Purpose Lives On", "your-purpose.m4a", "Lyrics: Brian Hill · Music / arrangement: Brian Hill & Suno AI"],
  ["The Faith You Planted", "purpose-suno.mp3", "Lyrics: Brian Hill · Music / arrangement: Brian Hill & Suno AI"],
  ["One Day, One Choice, One Step", "you-are-god-above-b370237f.mp3", "Lyrics: Brian Hill · Music / arrangement: Brian Hill & Suno AI"],
];

export const tracksByTitle = [...tracks].sort(([first], [second]) => first.localeCompare(second, "en", { numeric: true, sensitivity: "base" }));
