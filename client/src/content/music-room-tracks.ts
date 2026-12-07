const tracks: ReadonlyArray<readonly [string, string, string]> = [
  [
    "Believe, Encourage, and Live",
    "believe-encourage-live.m4a",
    "Lyrics: Brian Hill · Music / arrangement: Brian Hill & Suno AI"
  ],
  [
    "Black Men Speak",
    "black-men-speak.mp3",
    "Lyrics: Brian Hill · Music / arrangement: William Whitley"
  ],
  [
    "Dad’s Love (Slow Ballad)",
    "dads-love.m4a",
    "Lyrics: Brian Hill · Music / arrangement: Brian Hill & Suno AI"
  ],
  [
    "Do You Want to Find Your GPS? 2",
    "gps-suno.mp3",
    "Lyrics: Brian Hill · Music / arrangement: Brian Hill & Suno AI"
  ],
  [
    "Dream and Pray 2",
    "dream-and-pray.m4a",
    "Lyrics: Brian Hill · Music / arrangement: William Whitley"
  ],
  [
    "Fathers of Adult Children 2",
    "foadc-da7743c6.m4a",
    "Lyrics: Brian Hill · Music / arrangement: William Whitley"
  ],
  [
    "God Above 1",
    "god-above-60e62206.m4a",
    "Lyrics: Brian Hill · Music / arrangement: Brian Hill & Suno AI"
  ],
  [
    "Let the Fruit of My Life Speak",
    "let-the-fruit-of-my-life-speak-b030c7bf.m4a",
    "Lyrics: Brian Hill (AI-assisted) · Music / arrangement: Brian Hill & Suno AI"
  ],
  [
    "More Than You Know",
    "more-than-you-know-20fac5a1.m4a",
    "Lyrics: Brian Hill · Music / arrangement: William Whitley"
  ],
  [
    "I'm Still Your Papa (Brian's Baritone Version)",
    "new-01.m4a",
    "Credits pending verification"
  ],
  [
    "It's Never Too Late (Papa Life)",
    "new-02.m4a",
    "Credits pending verification"
  ],
  [
    "Let Them Feel Your Love Through Me",
    "new-03.m4a",
    "Credits pending verification"
  ],
  [
    "Run Your Own Race",
    "new-04.m4a",
    "Credits pending verification"
  ],
  ["Relief (Baritone Version)", "relief-baritone.m4a", "Lyrics: Brian Hill · AI-assisted baritone arrangement: Suno AI"]
];
export const tracksByTitle = [...tracks].sort(([a],[b]) => a.localeCompare(b, "en", {numeric:true,sensitivity:"base"}));
