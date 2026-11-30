/** Plain shapes the Art Room can stamp, as a second way to make art without freehand drawing. */
import { CANVAS_HEIGHT, CANVAS_WIDTH, type Point } from "./drawing";

export const SHAPES = ["circle", "square", "line", "wave"] as const;
export type ShapeName = (typeof SHAPES)[number];

export const SHAPE_LABELS: Record<ShapeName, string> = {
  circle: "Circle",
  square: "Square",
  line: "Line",
  wave: "Wave",
};

/** Half the width of a stamp, in canvas units, for a chosen brush size. */
export const stampRadius = (brushSize: number) => 30 + brushSize * 4;

/** The outline of a shape centred on a point, kept inside the canvas. */
export function shapePoints(shape: ShapeName, center: Point, radius: number): Point[] {
  const { x, y } = center;
  const r = radius;
  const steps = 48;
  let points: Point[];
  switch (shape) {
    case "circle":
      points = Array.from({ length: steps + 1 }, (_, i) => {
        const a = (i / steps) * Math.PI * 2;
        return { x: x + Math.cos(a) * r, y: y + Math.sin(a) * r };
      });
      break;
    case "square":
      points = [
        { x: x - r, y: y - r },
        { x: x + r, y: y - r },
        { x: x + r, y: y + r },
        { x: x - r, y: y + r },
        { x: x - r, y: y - r },
      ];
      break;
    case "line":
      points = [
        { x: x - r, y },
        { x: x + r, y },
      ];
      break;
    case "wave":
      points = Array.from({ length: steps + 1 }, (_, i) => {
        const t = i / steps;
        return { x: x - r + t * 2 * r, y: y + Math.sin(t * Math.PI * 4) * (r / 4) };
      });
      break;
  }
  return points.map((p) => ({
    x: Math.min(CANVAS_WIDTH, Math.max(0, p.x)),
    y: Math.min(CANVAS_HEIGHT, Math.max(0, p.y)),
  }));
}
