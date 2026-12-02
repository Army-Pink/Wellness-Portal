import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { choose, expect, test } from "./fixtures";

/** AR-8: pictures are stored as Blobs, and pictures saved in the older format still open. */

const PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

/** What kind of value the first artwork's picture is, as stored in the browser. */
const storedPicture = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<{ isBlob: boolean; type: string; version: number; count: number }>(
        (resolve, reject) => {
          const open = indexedDB.open("wellness-portal-saved-items");
          open.onerror = () => reject(open.error);
          open.onsuccess = () => {
            const all = open.result.transaction("items").objectStore("items").getAll();
            all.onsuccess = () => {
              const art = all.result.find((r) => r.kind === "artwork");
              resolve({
                isBlob: art?.payload.image instanceof Blob,
                type: art?.payload.image?.type ?? "",
                version: art?.schemaVersion ?? 0,
                count: all.result.length,
              });
              open.result.close();
            };
            all.onerror = () => reject(all.error);
          };
        },
      ),
  );

test("a new Art Room save stores a PNG Blob", async ({ page }) => {
  await choose(page, "Save on This Device");
  await page.goto("/art-room");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Circle", exact: true }).click();
  await page.getByLabel("Drawing canvas").click({ position: { x: 120, y: 90 } });
  await page.getByRole("button", { name: "Save to my device" }).click();
  await expect(page.getByText("Saved to My Saved Items on this device.")).toBeVisible();
  expect(await storedPicture(page)).toEqual({
    isBlob: true,
    type: "image/png",
    version: 3,
    count: 1,
  });
});

test("a picture saved in the older format is converted, opens, and downloads", async ({ page }) => {
  // A blank page on the Portal's own address, so the app has not opened the database yet.
  await page.route("**/__seed", (route) =>
    route.fulfill({ contentType: "text/html", body: "<title>seed</title>" }),
  );
  await page.goto("/__seed");
  await page.evaluate(
    (png) =>
      new Promise<void>((resolve, reject) => {
        const open = indexedDB.open("wellness-portal-saved-items", 2);
        open.onupgradeneeded = () => {
          const items = open.result.createObjectStore("items", { keyPath: "id" });
          items.createIndex("roomId", "roomId");
          items.createIndex("createdAt", "createdAt");
          open.result.createObjectStore("preferences").put("device", "saving");
          const now = new Date().toISOString();
          items.put({
            id: crypto.randomUUID(),
            schemaVersion: 2,
            kind: "artwork",
            roomId: "art-room",
            activityId: "stage-1",
            room: "Art Room",
            activity: "Why I Left",
            source: "/art-room",
            createdAt: now,
            updatedAt: now,
            payload: { image: png },
          });
        };
        open.onsuccess = () => {
          open.result.close();
          resolve();
        };
        open.onerror = () => reject(open.error);
      }),
    PNG,
  );

  await page.goto("/saved-items");
  await page.getByRole("button", { name: /^Open item: / }).click();
  const img = page.getByRole("img", { name: "Saved artwork" });
  await expect(img).toBeVisible();
  await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(1);
  expect(await img.getAttribute("src")).toMatch(/^blob:/);
  expect(await storedPicture(page)).toEqual({
    isBlob: true,
    type: "image/png",
    version: 3,
    count: 1,
  });

  await page.getByRole("button", { name: "My Saved Items" }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download My Saved Items" }).click();
  const zip = readFileSync((await (await download).path())!);
  expect(zip.subarray(0, 2).toString()).toBe("PK");
  expect(zip.includes("images/001.png")).toBe(true);
});
