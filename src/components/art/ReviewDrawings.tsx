import { useEffect, useRef } from "react";
import { Link } from "@tanstack/react-router";
import { SaveActions } from "@/components/portal/SaveActions";
import type { SaveInput } from "@/lib/storage/schema";

export interface ReviewedStage {
  title: string;
  /** PNG data URL, or null when nothing was drawn. */
  image: string | null;
  item: () => SaveInput;
}

/** The three stage drawings side by side, each with its own Save. Nothing is sent anywhere. */
export function ReviewDrawings({
  stages,
  onBack,
}: {
  stages: ReviewedStage[];
  onBack: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <section aria-labelledby="review-heading">
      <h2 id="review-heading" ref={heading} tabIndex={-1} className="text-xl font-bold">
        Your drawings
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Your drawings are not saved automatically. Leaving the Art Room discards drawings you have
        not saved. Saving keeps a copy in this browser only; artwork is never sent to the gallery.
      </p>
      <ul className="mt-5 grid gap-4 md:grid-cols-3">
        {stages.map((s) => (
          <li key={s.title} className="flex flex-col gap-3 rounded-3xl border bg-card p-4">
            <h3 className="font-semibold">{s.title}</h3>
            {s.image ? (
              <>
                <img
                  src={s.image}
                  alt={`Your drawing for ${s.title}`}
                  className="aspect-[4/3] w-full rounded-2xl border bg-background"
                />
                <SaveActions item={s.item} />
              </>
            ) : (
              <p className="grid aspect-[4/3] w-full place-items-center rounded-2xl border border-dashed text-sm text-muted-foreground">
                Nothing drawn for this stage.
              </p>
            )}
          </li>
        ))}
      </ul>
      <div className="mt-6 flex flex-wrap gap-3">
        <button onClick={onBack} className="min-h-11 rounded-full border px-5 font-semibold">
          Back to drawing
        </button>
        <Link
          to="/gallery"
          className="inline-flex min-h-11 items-center rounded-full bg-primary px-5 font-semibold text-primary-foreground"
        >
          See the gallery
        </Link>
      </div>
    </section>
  );
}
