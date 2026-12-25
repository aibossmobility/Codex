import { useRef, useState } from "react";
import albumLyrics from "@/content/music-room-lyrics.json";
import { PageMeta } from "@/components/PageMeta";
import { SiteLogo } from "@/components/SiteLogo";
import { HouseTrail } from "./PapaHouse";
import { ShareTrackButton } from "@/components/ShareTrackButton";
import { sharedTrackIndex } from "@/content/music-track-share";

import { alwaysRightThere, masterAlbumTracks, tracksByTitle } from "@/content/music-room-tracks";

export default function MusicRoom() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const initialIndex = sharedTrackIndex(typeof window === "undefined" ? "" : window.location.search);
  const activeIndex = useRef(initialIndex);
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [isPlaying, setIsPlaying] = useState(false);
  const [repeatAlbum, setRepeatAlbum] = useState(false);
  const [status, setStatus] = useState("");
  const [openLyric, setOpenLyric] = useState<number | null>(null);
  const [currentTitle, , currentCredit] = tracksByTitle[currentIndex];
  const trackNumber = (index: number) => String(index + 1).padStart(2, "0");
  const audioPath = (file: string) => "/music-room/album-2026/" + file;

  function playTrack(index: number) {
    const player = audioRef.current;
    if (!player || index < 0 || index >= tracksByTitle.length) return;
    activeIndex.current = index;
    setCurrentIndex(index);
    setStatus("");
    player.src = audioPath(tracksByTitle[index][1]);
    player.load();
    void player.play().catch((error: unknown) => {
      if (activeIndex.current === index && !(error instanceof DOMException && error.name === "AbortError")) {
        setStatus("Press play on the album player to continue listening.");
      }
    });
  }

  function nextTrack() {
    const next = activeIndex.current + 1;
    if (next < tracksByTitle.length) playTrack(next);
    else if (repeatAlbum) playTrack(0);
    else {
      setIsPlaying(false);
      setStatus("Album complete. Choose Play All to listen again.");
    }
  }

  return (
    <main className="min-h-screen bg-[#f8f4e8] text-[#16251b]">
      <PageMeta canonicalPath="/music-room" title="Brian Keith Hill’s AI Album of 2026 | Papa Life Music Room" description="Listen to Brian Keith Hill’s original music and selected AI-assisted recordings in the Papa Life Music Room." />
      <nav aria-label="Music Room navigation" className="container flex items-center justify-between gap-4 py-4">
        <a href="/" aria-label="Papa Life home"><SiteLogo size="md" /></a>
        <a href="/house" className="font-semibold underline underline-offset-4">Explore the House</a>
      </nav>
      <header className="border-b-8 border-[#af352d] bg-[#10291e] text-white">
        <div className="container max-w-4xl py-7 sm:py-10">
          <p className="mb-5 text-sm font-bold uppercase tracking-widest text-[#f3d16d]">Papa Life Music Room</p>
          <h1 className="max-w-3xl font-serif text-4xl leading-tight sm:text-6xl">Brian Keith Hill’s AI Album of 2026</h1>
          <p className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-base text-white">
            <span><strong>Music &amp; arrangements</strong> — William Whitley or Brian Hill with Suno AI, as credited per track</span>
            <span><strong>Brian Hill</strong> — Lyrics and credits as verified per recording</span>
          </p>
          <p className="mt-4 max-w-prose leading-relaxed text-white">
            William (Bill) Whitley and Brian Hill share a friendship rooted in music and faith.
            We’re brothers in Christ and fathers of adult children, and we love helping,
            encouraging, and supporting people. This album includes our collaborations
            alongside Brian’s recordings arranged with Suno AI.
          </p>
          <p className="mt-5 text-lg text-[#f3d16d]">To my family, whom I love deeply.</p>
        </div>
      </header>
      <section id="listen" aria-labelledby="album-heading" className="container max-w-4xl py-6">
        <div className="overflow-hidden rounded-2xl border border-[#c6cbbf] bg-white shadow-sm">
          <div className="bg-[#10291e] p-4 text-white sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 id="album-heading" className="font-serif text-2xl">Listen to the album</h2>
                <p className="mt-1 text-sm text-[#f3d16d]">{masterAlbumTracks.length} tracks · Free continuous listening</p>
              </div>
              <button type="button" onClick={() => playTrack(0)} className="rounded-full bg-[#f3d16d] px-5 py-2.5 font-bold text-[#10291e] hover:bg-[#ffe59d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
                ▶ Play All
              </button>
            </div>
            <div className="mt-4 rounded-xl bg-white/10 p-3">
              <p aria-live="polite" className="text-xs font-semibold uppercase tracking-wider text-[#f3d16d]">
                {isPlaying ? "Now playing" : "Selected track"} · {trackNumber(currentIndex)} / {tracksByTitle.length}
              </p>
              <p className="mt-1 text-lg font-semibold">{currentTitle}</p>
              <p className="mt-1 text-sm text-white/80">{currentCredit}</p>
              <audio ref={audioRef} controls preload="none" aria-label="Album audio player" className="mt-3 w-full"
                src={audioPath(tracksByTitle[initialIndex][1])}
                onPlay={() => { setIsPlaying(true); setStatus(""); }}
                onPause={() => setIsPlaying(false)}
                onEnded={nextTrack}
                onError={() => { setIsPlaying(false); setStatus("This recording could not load. Try Play again or choose another track."); }} />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                <div className="flex gap-2">
                  <button type="button" disabled={currentIndex === 0} onClick={() => playTrack(activeIndex.current - 1)} className="rounded-lg border border-white/40 px-3 py-2 disabled:opacity-40">← Previous</button>
                  <button type="button" disabled={currentIndex === tracksByTitle.length - 1 && !repeatAlbum} onClick={nextTrack} className="rounded-lg border border-white/40 px-3 py-2 disabled:opacity-40">Next →</button>
                </div>
                <ShareTrackButton title={currentTitle} file={tracksByTitle[currentIndex][1]} className="rounded-lg border border-white/40 px-3 py-2 text-white" />
                <label className="flex cursor-pointer items-center gap-2">
                  <input type="checkbox" checked={repeatAlbum} onChange={event => setRepeatAlbum(event.target.checked)} />
                  Repeat album
                </label>
              </div>
              {status && <p role="status" className="mt-2 text-sm text-[#f3d16d]">{status}</p>}
            </div>
          </div>
          <ol id="lyrics" aria-label="Album tracklist with lyrics" className="divide-y divide-[#e4e8df]">
            {masterAlbumTracks.map(([title, file, credit], index) => (
              <li key={file} className="min-w-0 p-3 sm:p-4">
                <div className="flex items-start gap-3">
                  <span className="w-6 shrink-0 font-mono text-[#556353]">{trackNumber(index)}</span>
                  {file === alwaysRightThere.file && <img src={alwaysRightThere.cover} alt={`Cover art for ${title}`} width={64} height={64} loading="lazy" className="h-16 w-16 shrink-0 rounded-lg object-cover" />}
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{title}</p>
                    <p className="text-xs text-[#556353]">{credit}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button type="button" aria-current={currentIndex === index ? "true" : undefined} onClick={() => playTrack(index)} className="rounded-full bg-[#21472a] px-3 py-2 text-sm font-semibold text-white">▶ Listen</button>
                      <ShareTrackButton title={title} file={file} className="rounded-full border border-[#c6cbbf] px-3 py-2 text-sm font-semibold text-[#21472a] hover:bg-[#eef5e9]" />
                      <button type="button" aria-expanded={openLyric === index} aria-controls={`lyric-${index}`} onClick={() => setOpenLyric(openLyric === index ? null : index)} className="rounded-full border border-[#c6cbbf] px-3 py-2 text-sm font-semibold text-[#21472a]">Lyrics {openLyric === index ? "▾" : "▸"}</button>
                    </div>
                    {openLyric === index && <div id={`lyric-${index}`} className="mt-3 max-w-prose border-l-2 border-[#c6cbbf] pl-4 leading-relaxed">
                      {file === "more-than-you-know-20fac5a1.m4a" && <a href="https://suno.com/s/F3KLsacmWiM20NEs" className="text-sm underline">Original Suno recording</a>}
                      {((albumLyrics as Record<string, string>)[file] || "Lyrics not yet available.").split("\n").map((line, lineIndex) => <p key={lineIndex} className="min-h-[0.6em]">{line}</p>)}
                    </div>}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <HouseTrail current="Music Room" />
    </main>
  );
}
