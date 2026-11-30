import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Brush, Eraser, Undo2, Trash2, ArrowRight } from "lucide-react";
import { PageShell, StatusTag } from "@/components/portal/Shell";
import { SaveActions } from "@/components/portal/SaveActions";
import { track } from "@/lib/analytics";
import { ArtCanvas } from "@/components/art/ArtCanvas";
import { ReviewDrawings, type ReviewedStage } from "@/components/art/ReviewDrawings";
import { blankPicture, type Drawing } from "@/lib/drawing";
import { SHAPE_LABELS, SHAPES, type ShapeName } from "@/lib/shapes";

export const Route = createFileRoute("/art-room")({
  head: () => ({
    meta: [
      { title: "The Art Room — Why I Left → Where I'm Going" },
      {
        name: "description",
        content:
          "An interactive creative journey to reflect, express yourself, and imagine what comes next.",
      },
      { property: "og:title", content: "The Art Room — Wellness Portal" },
      {
        property: "og:description",
        content: "An interactive creative journey: Why I Left → Where I'm Going.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ArtRoom,
});

const stages = [
  {
    title: "Why I Left",
    prompt: "Placeholder prompt — creative prompts to be written and approved.",
  },
  {
    title: "Where I Am",
    prompt: "Placeholder prompt — creative prompts to be written and approved.",
  },
  {
    title: "Where I'm Going",
    prompt: "Placeholder prompt — creative prompts to be written and approved.",
  },
];
const colors = ["--primary", "--coral", "--sun", "--teal", "--lavender", "--plum", "--foreground"];
const sizes = [4, 10, 22];

function ArtRoom() {
  const drawings = useRef(new Map<number, Drawing>());
  const [stage, setStage] = useState(0);
  const [color, setColor] = useState(0);
  const [size, setSize] = useState(1);
  const [eraser, setEraser] = useState(false);
  const [stamp, setStamp] = useState<ShapeName | null>(null);
  const [review, setReview] = useState<ReviewedStage[] | null>(null);
  useEffect(() => {
    track("art_room_opened");
  }, []);

  const artwork = (index: number, image: string) => ({
    kind: "artwork" as const,
    roomId: "art-room",
    activityId: `stage-${index + 1}`,
    room: "Art Room",
    activity: stages[index]?.title ?? "Artwork",
    source: "/art-room",
    payload: { image },
  });
  const openReview = () => {
    setReview(
      stages.map((s, i) => {
        const image = drawings.current.get(i)?.snapshot() ?? null;
        return { title: s.title, image, item: () => artwork(i, image ?? "") };
      }),
    );
    track("art_exercise_completed");
  };

  return (
    <PageShell
      title="The Art Room"
      intro="Why I Left → Where I'm Going. An interactive creative journey to reflect, express yourself, and imagine what comes next."
      tags={
        <>
          <StatusTag status="confirmed" note="featured first" />
          <StatusTag status="approval" note="concept — full tool built last" />
        </>
      }
      back={{ to: "/", label: "Home" }}
    >
      {review && <ReviewDrawings stages={review} onBack={() => setReview(null)} />}

      {/* Kept mounted while reviewing, so the drawings stay attached to the canvas. */}
      <div hidden={review !== null}>
        <ol className="mb-6 grid grid-cols-3 gap-2" aria-label="Journey stages">
          {stages.map((s, i) => (
            <li key={s.title}>
              <button
                onClick={() => {
                  setStage(i);
                  track("art_stage_reached");
                }}
                aria-current={stage === i}
                className={`w-full rounded-2xl px-3 py-3 text-left text-sm font-semibold transition motion-reduce:transition-none ${stage === i ? "bg-primary text-primary-foreground shadow-lg" : "bg-secondary text-secondary-foreground hover:brightness-95"}`}
              >
                <span className="block text-xs text-current">Stage {i + 1}</span>
                {s.title}
              </button>
            </li>
          ))}
        </ol>

        <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
          <div className="rounded-3xl border bg-card p-4">
            <p className="mb-3 text-sm text-muted-foreground">
              {stages[stage]?.prompt} Try drawing below.
            </p>
            <ArtCanvas
              drawings={drawings}
              stage={stage}
              color={colors[color] ?? "--primary"}
              size={sizes[size] ?? 10}
              eraser={eraser}
              stamp={stamp}
            />
            <div className="mt-4 flex justify-between">
              <button
                disabled={stage === 0}
                onClick={() => setStage(stage - 1)}
                className="min-h-11 rounded-full border px-5 font-semibold disabled:opacity-40"
              >
                Previous
              </button>
              {stage < 2 ? (
                <button
                  onClick={() => {
                    setStage(stage + 1);
                    track("art_stage_reached");
                  }}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 font-semibold text-primary-foreground"
                >
                  Next stage <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  onClick={openReview}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 font-semibold text-primary-foreground"
                >
                  Review my drawings
                </button>
              )}
            </div>
          </div>
          <aside className="flex flex-col gap-4">
            <div className="rounded-3xl border bg-card p-4">
              <p className="mb-3 text-sm font-semibold">Colors</p>
              <div className="mb-4 flex flex-wrap gap-2">
                {colors.map((c, i) => (
                  <button
                    key={c}
                    aria-label={`Color ${i + 1}`}
                    aria-pressed={color === i && !eraser}
                    onClick={() => {
                      setColor(i);
                      setEraser(false);
                    }}
                    style={{ background: `var(${c})` }}
                    className={`h-11 w-11 rounded-full transition hover:scale-110 motion-reduce:transition-none motion-reduce:hover:scale-100 ${color === i && !eraser ? "ring-2 ring-ring ring-offset-2 ring-offset-card" : ""}`}
                  />
                ))}
              </div>
              <p className="mb-2 text-sm font-semibold">Brush size</p>
              <div className="mb-4 grid grid-cols-3 gap-2">
                {sizes.map((s, i) => (
                  <button
                    key={s}
                    aria-label={`Size ${i + 1}`}
                    aria-pressed={size === i}
                    onClick={() => setSize(i)}
                    className={`grid min-h-11 place-items-center rounded-xl ${size === i ? "bg-secondary" : "bg-muted"}`}
                  >
                    <span
                      className="rounded-full bg-foreground"
                      style={{ width: s / 1.5 + 3, height: s / 1.5 + 3 }}
                    />
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-4 gap-2">
                <button
                  aria-label="Brush"
                  aria-pressed={!eraser && !stamp}
                  onClick={() => {
                    setEraser(false);
                    setStamp(null);
                  }}
                  className={`grid min-h-11 place-items-center rounded-xl ${!eraser && !stamp ? "bg-primary text-primary-foreground" : "bg-muted"}`}
                >
                  <Brush className="h-4 w-4" />
                </button>
                <button
                  aria-label="Eraser"
                  aria-pressed={eraser}
                  onClick={() => {
                    setEraser(true);
                    setStamp(null);
                  }}
                  className={`grid min-h-11 place-items-center rounded-xl ${eraser ? "bg-primary text-primary-foreground" : "bg-muted"}`}
                >
                  <Eraser className="h-4 w-4" />
                </button>
                <button
                  aria-label="Undo"
                  onClick={() => drawings.current.get(stage)?.undo()}
                  className="grid min-h-11 place-items-center rounded-xl bg-muted"
                >
                  <Undo2 className="h-4 w-4" />
                </button>
                <button
                  aria-label="Clear canvas"
                  onClick={() => drawings.current.get(stage)?.clear()}
                  className="grid min-h-11 place-items-center rounded-xl bg-muted"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-4 mb-2 text-sm font-semibold">Shapes</p>
              <div className="grid grid-cols-2 gap-2" role="group" aria-label="Shape stamps">
                {SHAPES.map((shape) => (
                  <button
                    key={shape}
                    aria-pressed={stamp === shape}
                    onClick={() => {
                      setStamp(shape);
                      setEraser(false);
                    }}
                    className={`min-h-11 rounded-xl text-sm font-semibold ${stamp === shape ? "bg-primary text-primary-foreground" : "bg-muted"}`}
                  >
                    {SHAPE_LABELS[shape]}
                  </button>
                ))}
              </div>
            </div>
            <SaveActions
              item={() => artwork(stage, drawings.current.get(stage)?.snapshot() ?? blankPicture())}
            />
            <p className="text-xs text-muted-foreground">
              Your drawing is not saved automatically. Saving keeps a copy in this browser only;
              artwork is never sent to the gallery.
            </p>
          </aside>
        </div>
      </div>
    </PageShell>
  );
}
