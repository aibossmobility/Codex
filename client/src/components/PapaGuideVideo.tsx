type GuideId = "PL-01" | "PL-02" | "PL-03" | "PL-04" | "PL-05" | "PL-06" | "PL-07";
const titles: Record<GuideId, string> = {
  "PL-01": "Welcome to Papa Life",
  "PL-02": "Fathers of adult children",
  "PL-03": "Understanding the PAPA framework",
  "PL-04": "Wrestling the Silence Away",

  "PL-05": "Rebuilding trust with your adult child",
  "PL-06": "Exploring our digital courses",
  "PL-07": "Starting your fatherhood journey",
};
export default function PapaGuideVideo({ id }: { id: GuideId }) {
  return (
    <section id={id.toLowerCase()} className="mx-auto my-8 max-w-3xl rounded-2xl border border-emerald-600/30 bg-[#fff4dd] p-5 text-[#194d38]">
      <h2 className="text-xl font-bold">{titles[id]}</h2>
      <p className="mt-2 text-sm">A short AI-generated educational video from Brian’s digital twin. Watch at your own pace.</p>
      <video controls playsInline preload="none" className="mt-4 aspect-video w-full rounded-xl bg-black" aria-label={titles[id]}>
        <source src={`/videos/guide/${id}.mp4`} type="video/mp4" />
        <track kind="captions" src={`/videos/guide/${id}.vtt`} srcLang="en" label="English" />
      </video>
    </section>
  );
}
