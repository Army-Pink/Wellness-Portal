import { test } from "./fixtures";
import { saveAndReopen } from "./save-reopen";

test.describe("save and reopen: library, opportunities, not broken", () => {
  test("You Are Not Broken", async ({ page }) => {
    await saveAndReopen(page, {
      path: "/not-broken/module-1",
      heading: "Module 1 (title TBC)",
      href: "/not-broken/module-1",
      prepare: async (page) => {
        for (let i = 0; i < 4; i++) await page.getByRole("button", { name: "Next" }).click();
      },
    });
  });

  test("Healing Library", async ({ page }) => {
    await saveAndReopen(page, {
      path: "/resource/self-care-1",
      heading: "Self-Care Basics — sample resource 1",
      href: "/resource/self-care-1",
    });
  });

  test("Opportunities", async ({ page }) => {
    await saveAndReopen(page, {
      path: "/opportunities/education-1",
      heading: "Sample education opportunity 1",
      href: "/opportunities/education-1",
    });
  });
});
