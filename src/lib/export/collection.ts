import { strToU8, zipSync, type Zippable } from "fflate";
import { PRIVACY_WARNING } from "@/lib/privacy-copy";
import { itemImage, itemText, type SavedItem } from "@/lib/storage/schema";

export const EXPORT_FILENAME = "wellness-portal-saved-items.zip";
export const EXPORT_FORMAT_VERSION = 1;

const escapeHtml = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c,
  );

/** The bytes of a stored picture. Older browsers and test environments lack Blob.arrayBuffer(). */
async function pictureBytes(blob: Blob): Promise<{ bytes: Uint8Array; ext: "png" | "jpg" }> {
  const bytes =
    typeof blob.arrayBuffer === "function"
      ? new Uint8Array(await blob.arrayBuffer())
      : await new Promise<Uint8Array>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
          reader.onerror = () => reject(reader.error);
          reader.readAsArrayBuffer(blob);
        });
  return { bytes, ext: blob.type === "image/jpeg" ? "jpg" : "png" };
}

/**
 * Builds the export archive entirely in the browser (ADR 0001, D3):
 * index.html (readable on any device), manifest.json (machine-readable,
 * no image data), images/* and one texts/*.txt per item that has text.
 * Nothing is uploaded.
 */
export async function buildCollectionZip(
  items: SavedItem[],
  exportedAt = new Date(),
): Promise<Blob> {
  const files: Zippable = {};
  const manifestItems = [];
  for (const [n, item] of items.entries()) {
    const name = String(n + 1).padStart(3, "0");
    const image = itemImage(item);
    let imageFile: string | undefined;
    if (image) {
      const { bytes, ext } = await pictureBytes(image);
      imageFile = `images/${name}.${ext}`;
      files[imageFile] = [bytes, { level: 0 }]; // already compressed
    }
    const text = itemText(item);
    let textFile: string | undefined;
    if (text) {
      textFile = `texts/${name}.txt`;
      files[textFile] = strToU8(text);
    }
    const { payload: _payload, ...meta } = item;
    manifestItems.push({ ...meta, text, imageFile, textFile });
  }

  const sections = manifestItems
    .map(
      (item) =>
        `<article><h2>${escapeHtml(item.room)} — ${escapeHtml(item.activity)}</h2>` +
        `<p>${escapeHtml(new Date(item.createdAt).toLocaleString())}</p>` +
        (item.text ? `<pre>${escapeHtml(item.text)}</pre>` : "") +
        (item.imageFile ? `<img alt="Saved artwork" src="${escapeHtml(item.imageFile)}">` : "") +
        `</article>`,
    )
    .join("");

  files["index.html"] = strToU8(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">` +
      `<title>My Saved Items — Wellness Portal</title>` +
      `<style>body{font-family:system-ui;max-width:800px;margin:32px auto;padding:16px}article{border-bottom:1px solid;padding:16px 0}pre{white-space:pre-wrap;overflow-wrap:anywhere;font-family:inherit}img{max-width:100%;background:#eee}</style>` +
      `<h1>My Saved Items</h1><p>${escapeHtml(PRIVACY_WARNING)}</p>${sections || "<p>No saved items.</p>"}</html>`,
  );
  files["manifest.json"] = strToU8(
    JSON.stringify(
      {
        format: "army-pink-wellness-portal-saved-items",
        formatVersion: EXPORT_FORMAT_VERSION,
        exportedAt: exportedAt.toISOString(),
        items: manifestItems,
      },
      null,
      2,
    ),
  );
  return new Blob([zipSync(files) as Uint8Array<ArrayBuffer>], { type: "application/zip" });
}

/** Hand the archive to the visitor: share sheet on touch devices, else a download. */
export async function deliverCollection(blob: Blob) {
  const file = new File([blob], EXPORT_FILENAME, { type: blob.type });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "My Saved Items" });
      return;
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
