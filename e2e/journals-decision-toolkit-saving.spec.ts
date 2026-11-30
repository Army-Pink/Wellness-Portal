import { test } from "./fixtures";
import { saveAndReopen } from "./save-reopen";

test.describe("save and reopen: journals, decision, toolkit", () => {
  test("Healing Journals", async ({ page }) => {
    await saveAndReopen(page, {
      path: "/journals",
      heading: "Emotional Check-In",
      href: "/journals",
      prepare: async (page) => {
        await page.getByRole("button", { name: /Emotional Check-In/ }).click();
      },
    });
  });

  test("Decision Support", async ({ page }) => {
    await saveAndReopen(page, {
      path: "/decision-support",
      heading: "Decision Reset",
      href: "/decision-support",
      prepare: async (page) => {
        await page.getByRole("button", { name: /Decision Reset/ }).click();
        await page.getByRole("button", { name: "Too many choices" }).click();
        await page.getByRole("button", { name: "Calming down" }).click();
        await page.getByRole("button", { name: "Drink some water" }).click();
      },
    });
  });

  test("Toolkit planner", async ({ page }) => {
    await saveAndReopen(page, {
      path: "/toolkit",
      heading: "Hidden Safety Planner",
      href: "/toolkit",
      prepare: async (page) => {
        await page.getByRole("button", { name: /Hidden Safety Planner/ }).click();
      },
    });
  });
});
