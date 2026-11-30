import { test } from "./fixtures";
import { saveAndReopen } from "./save-reopen";

test.describe("save and reopen: calm, recovery, art", () => {
  test("Calm Room breathing", async ({ page }) => {
    await saveAndReopen(page, {
      path: "/calm-room",
      heading: "Breathing exercise",
      href: "/calm-room",
      prepare: async (page) => {
        await page.getByRole("button", { name: "Start breathing exercise" }).click();
        await page.getByRole("button", { name: "Stop breathing exercise" }).click();
      },
    });
  });

  test("Calm Room media", async ({ page }) => {
    await saveAndReopen(page, {
      path: "/calm-room/breath",
      heading: "Breathing exercise (placeholder)",
      href: "/calm-room/breath",
    });
  });

  test("Recovery Room", async ({ page }) => {
    await saveAndReopen(page, {
      path: "/recovery-rooms/crisis",
      heading: "Sample exercise completed",
      href: "/recovery-rooms/crisis",
      prepare: async (page) => {
        await page.getByRole("button", { name: "Start exercise" }).click();
        for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Continue" }).click();
      },
    });
  });

  test("Art Room", async ({ page }) => {
    await saveAndReopen(page, {
      path: "/art-room",
      heading: "Why I Left",
      href: "/art-room",
    });
  });
});
