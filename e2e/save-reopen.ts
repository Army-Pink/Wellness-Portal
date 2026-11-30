import type { Page } from "@playwright/test";
import { choose, expect } from "./fixtures";

/** Save on this device, reload My Saved Items, reopen, and check the return link. */
export async function saveAndReopen(
  page: Page,
  opts: { path: string; heading: string; href: string; prepare?: (page: Page) => Promise<void> },
) {
  await choose(page, "Save on This Device");
  await page.goto(opts.path);
  if (opts.prepare) await opts.prepare(page);
  await page.getByRole("button", { name: "Save to my device" }).click();
  await expect(page.getByText("Saved to My Saved Items on this device.")).toBeVisible();
  await page.goto("/saved-items");
  await page.reload();
  await page.getByRole("button", { name: `Open item: ${opts.heading}` }).click();
  await expect(page.getByRole("heading", { name: opts.heading })).toBeVisible();
  await expect(page.getByRole("link", { name: "Return to activity" })).toHaveAttribute(
    "href",
    opts.href,
  );
}
