import { describe, expect, it } from "vitest";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "./drawing";
import { SHAPES, shapePoints, stampRadius } from "./shapes";

describe("shape stamps", () => {
  it("every shape has at least a start and an end", () => {
    for (const shape of SHAPES)
      expect(shapePoints(shape, { x: 600, y: 450 }, 60).length).toBeGreaterThan(1);
  });
  it("closes the circle and the square", () => {
    for (const shape of ["circle", "square"] as const) {
      const p = shapePoints(shape, { x: 600, y: 450 }, 60);
      expect(p[0]!.x).toBeCloseTo(p.at(-1)!.x);
      expect(p[0]!.y).toBeCloseTo(p.at(-1)!.y);
    }
  });
  it("stays inside the canvas when placed in a corner", () => {
    for (const shape of SHAPES)
      for (const p of shapePoints(shape, { x: 0, y: CANVAS_HEIGHT }, 100)) {
        expect(p.x).toBeGreaterThanOrEqual(0);
        expect(p.x).toBeLessThanOrEqual(CANVAS_WIDTH);
        expect(p.y).toBeLessThanOrEqual(CANVAS_HEIGHT);
      }
  });
  it("grows with the brush size", () => {
    expect(stampRadius(22)).toBeGreaterThan(stampRadius(4));
  });
});
