import { useEffect, useState } from "react";
import { trackShareUrl } from "@/content/music-track-share";

type AnalyticsWindow = Window & {
  gtag?: (command: string, name: string, params: Record<string, string>) => void;
};
function recordShare(action: string, file: string) {
  // Existing analytics only; no email, identity, or new tracking provider.
  const analyticsWindow = window as AnalyticsWindow;
  try { analyticsWindow.gtag?.("event", action, { music_track: file }); } catch { /* sharing still works */ }
}

export function ShareTrackButton({ title, file, className = "" }: {
  title: string; file: string; className?: string;
}) {
  const [status, setStatus] = useState("");
  const [showLink, setShowLink] = useState(false);
  const link = trackShareUrl(file);
  useEffect(() => { setStatus(""); setShowLink(false); }, [file]);

  async function copyLink() {
    setShowLink(true);
    setStatus("Your exact song link is ready to copy below.");
    try {
      await navigator.clipboard.writeText(link);
      recordShare("music_share_link_copied", file);
      setStatus("Song link copied. Share it with someone you care about.");
    } catch {
      setShowLink(true);
      setStatus("Copy the song link below.");
    }
  }

  async function share() {
    setStatus(""); setShowLink(false);
    recordShare("music_share_intent", file);
    const data = { title, text: "Listen free to " + title + " by Brian Keith Hill.", url: link };
    if (typeof navigator.share === "function" && (!navigator.canShare || navigator.canShare(data))) {
      try {
        await navigator.share(data);
        recordShare("music_share_sheet_completed", file);
        setStatus("Thank you for sharing.");
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    await copyLink();
  }

  return <div className="min-w-0 max-w-full">
    <div className="flex flex-wrap gap-2"><button type="button" className={className} onClick={share} aria-label={"Share " + title}>Share</button>
    <button type="button" className={className} onClick={copyLink} aria-label={"Copy link for " + title}>Copy link</button></div>
    {status && <p role="status" aria-live="polite" className="mt-1 text-xs break-words">{status}</p>}
    {showLink && <input aria-label={"Song link for " + title} readOnly value={link} onFocus={e => e.currentTarget.select()} className="mt-1 w-full min-w-0 rounded border p-1 text-xs text-[#16251b] bg-white" />}
  </div>;
}
