
import { describe, expect, it } from "vitest";
import { calmMedia } from "./calm-media";
import { calmMediaListSchema } from "./schemas/calm-media";

describe("calm media content", () => {
  it("loads all four media entries", () => {
    expect(calmMedia).toHaveLength(4);

    expect(calmMedia.map((item) => item.id)).toEqual([
      "breath",
      "ground",
      "video",
      "audio",
    ]);
  });

  it("validates the loaded content against the schema", () => {
    expect(calmMediaListSchema.safeParse(calmMedia).success).toBe(true);
  });

  it("rejects invalid media content", () => {
    const invalidMedia = [
      {
        id: "invalid",
        kind: "Unknown",
        title: "Invalid media",
        length: "5 min",
      },
    ];

    expect(calmMediaListSchema.safeParse(invalidMedia).success).toBe(false);
  });
});
