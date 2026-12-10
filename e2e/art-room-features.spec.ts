import type { Page } from "@playwright/test";
import { choose, expect, test } from "./fixtures";

/** AR-3 to AR-7: keyboard drawing, shape stamps, review screen, reduced motion, control sizes. */

const canvas = (page: Page) => page.getByLabel("Drawing canvas");
const ink = (page: Page) =>
  page.evaluate(() => {
    const c = document.querySelector<HTMLCanvasElement>('canvas[aria-label="Drawing canvas"]')!;
    const data = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i]! > 0) n++;
    return n;
  });

test.describe("Art Room features", () => {
  test.beforeEach(async ({ page }) => {
    await choose(page, "Save on This Device");
    await page.goto("/art-room");
    await page.waitForLoadState("networkidle");
  });

  test("draws with the keyboard alone and announces the pen", async ({ page }) => {
    await canvas(page).focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByTestId("keyboard-cursor")).toBeVisible();
    expect(await ink(page)).toBe(0); // moving with the pen up draws nothing

    await page.keyboard.press("Space");
    await expect(page.getByText("Pen down.", { exact: false })).toBeAttached();
    for (let i = 0; i < 4; i++) await page.keyboard.press("Shift+ArrowRight");
    await page.keyboard.press("Space");
    await expect(page.getByText("Pen up.")).toBeAttached();
    const drawn = await ink(page);
    expect(drawn).toBeGreaterThan(1000);

    await page.keyboard.press("ArrowDown"); // pen is up again
    expect(await ink(page)).toBe(drawn);
  });

  test("Esc still leaves the Portal while drawing with the keyboard", async ({ page }) => {
    await canvas(page).focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(/weather\.com/);
  });

  test("places shape stamps by keyboard and by tap, and undoes them", async ({ page }) => {
    await page.getByRole("button", { name: "Circle", exact: true }).click();
    await canvas(page).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByText("Circle placed.")).toBeAttached();
    const one = await ink(page);
    expect(one).toBeGreaterThan(0);

    await page.getByRole("button", { name: "Square", exact: true }).click();
    await canvas(page).click({ position: { x: 40, y: 40 } });
    expect(await ink(page)).toBeGreaterThan(one);
    await page.getByRole("button", { name: "Undo" }).click();
    await page.getByRole("button", { name: "Undo" }).click();
    expect(await ink(page)).toBe(0);
  });

  test("reviews the three drawings and saves one", async ({ page }) => {
    await page.getByRole("button", { name: "Wave", exact: true }).click();
    await canvas(page).focus();
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "Next stage" }).click();
    await page.getByRole("button", { name: "Next stage" }).click();
    await page.getByRole("button", { name: "Review my drawings" }).click();

    await expect(page.getByRole("heading", { name: "Your drawings" })).toBeFocused();
    await expect(page.getByRole("img", { name: "Your drawing for Why I Left" })).toBeVisible();
    await expect(page.getByText("Nothing drawn for this stage.")).toHaveCount(2);
    await page.getByRole("button", { name: "Save to my device" }).click();
    await expect(page.getByText("Saved to My Saved Items on this device.")).toBeVisible();

    await page.getByRole("button", { name: "Back to drawing" }).click();
    await page.getByRole("button", { name: "Previous" }).click();
    await page.getByRole("button", { name: "Previous" }).click();
    expect(await ink(page)).toBeGreaterThan(0);
  });

  test("drawing controls are large enough to touch", async ({ page }) => {
    const names = ["Color 1", "Size 1", "Brush", "Eraser", "Undo", "Clear canvas", "Circle"];
    for (const name of names) {
      const box = (await page.getByRole("button", { name, exact: true }).boundingBox())!;
      expect(Math.min(box.width, box.height), name).toBeGreaterThanOrEqual(44);
    }
  });

  test("follows the browser's reduced motion setting", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const stage = page.getByRole("button", { name: /Where I Am/ });
    expect(await stage.evaluate((el) => getComputedStyle(el).transitionProperty)).toBe("none");

    await page.clock.install();
    await page.goto("/gallery");
    const carousel = page.getByRole("region", { name: "Featured artwork" });
    await expect(carousel).toContainText("1 of 6");
    await page.clock.runFor(15_000);
    await expect(carousel).toContainText("1 of 6");
  });
});
