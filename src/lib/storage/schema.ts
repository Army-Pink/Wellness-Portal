import { z } from "zod";

/** Current on-disk record version. Bump with a migration in db.ts. */
export const SCHEMA_VERSION = 3;

export const LIMITS = {
  text: 50_000,
  label: 200,
  /** One artwork picture, in bytes. */
  imageBytes: 6_000_000,
  // Data URLs are ~1.37x the image size; this caps one at the same picture size.
  imageDataUrl: 8_000_000,
} as const;

/** Turn a PNG or JPEG data URL into a Blob (synchronous, so it is safe inside an upgrade). */
export function dataUrlToBlob(dataUrl: string): Blob {
  const [header = "", base64 = ""] = dataUrl.split(",", 2);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: header.includes("image/jpeg") ? "image/jpeg" : "image/png" });
}

/** Stable id from a display label, e.g. "Safety & Stability" -> "safety-stability". */
export const toSlug = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "") || "unknown";

const slug = z
  .string()
  .min(1)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

// Only same-origin app paths: saved records are reopened with <Link to>, so a
// tampered record must never be able to point outside the Portal (ADR 0001, S4).
const internalPath = z
  .string()
  .max(300)
  .regex(/^\/(?!\/)[A-Za-z0-9/_-]*$/);

/**
 * Returns the path only if it is a same-origin Portal path, else undefined.
 * Re-checked when reopening an item, even though records are validated on read.
 */
export function safeInternalPath(source: unknown): string | undefined {
  const parsed = internalPath.safeParse(source);
  return parsed.success ? parsed.data : undefined;
}

const imageDataUrl = z
  .string()
  .max(LIMITS.imageDataUrl)
  .regex(/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+=*$/);

const imageBlob = z.custom<Blob>(
  (v) =>
    v instanceof Blob &&
    (v.type === "image/png" || v.type === "image/jpeg") &&
    v.size > 0 &&
    v.size <= LIMITS.imageBytes,
  "Not a PNG or JPEG picture within the size limit",
);

/** Pictures are stored as Blobs. A data URL is accepted when saving and converted. */
const image = z.union([imageBlob, imageDataUrl.transform(dataUrlToBlob)]);

const text = z.string().max(LIMITS.text);

export const savedItemKinds = ["reflection", "artwork", "exercise", "resource"] as const;
export type SavedItemKind = (typeof savedItemKinds)[number];

const common = {
  roomId: slug,
  activityId: slug,
  /** Display labels (English source strings, translated at render). */
  room: z.string().min(1).max(LIMITS.label),
  activity: z.string().min(1).max(LIMITS.label),
  source: internalPath,
};

/** What a feature passes to saveItem(). */
export const saveInputSchema = z.discriminatedUnion("kind", [
  z.object({ ...common, kind: z.literal("reflection"), payload: z.object({ text }).strict() }),
  z.object({
    ...common,
    kind: z.literal("artwork"),
    payload: z.object({ image, text: text.optional() }).strict(),
  }),
  z.object({
    ...common,
    kind: z.literal("exercise"),
    payload: z.object({ text: text.optional() }).strict(),
  }),
  z.object({
    ...common,
    kind: z.literal("resource"),
    payload: z.object({ text: text.optional() }).strict(),
  }),
]);
/** What a feature passes in: a picture may be a Blob or a PNG/JPEG data URL. */
export type SaveInput = z.input<typeof saveInputSchema>;
/** What is stored and read back: a picture is always a Blob. */
export type StoredInput = z.output<typeof saveInputSchema>;

const meta = z.object({
  id: z.string().uuid(),
  schemaVersion: z.literal(SCHEMA_VERSION),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const savedItemSchema = z.intersection(saveInputSchema, meta);
export type SavedItem = z.infer<typeof savedItemSchema>;

export type SavingPreference = "device" | "none";
export const savingPreferenceSchema = z.enum(["device", "none"]);

/** Text shown for an item, regardless of kind. */
export function itemText(item: SavedItem): string | undefined {
  return item.payload.text;
}

export function itemImage(item: SavedItem): Blob | undefined {
  return item.kind === "artwork" ? item.payload.image : undefined;
}
