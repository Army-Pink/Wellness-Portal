import { useEffect, useRef, useState, type RefObject } from "react";
import { CANVAS_HEIGHT, CANVAS_WIDTH, Drawing, toCanvasPoint, type Point } from "@/lib/drawing";
import { SHAPE_LABELS, shapePoints, stampRadius, type ShapeName } from "@/lib/shapes";

/** How far one arrow press moves the keyboard cursor, in canvas units. */
const STEP = 25;
const FAST_STEP = 100;
const CENTER: Point = { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 };

export function ArtCanvas({
  drawings,
  stage,
  color,
  size,
  eraser,
  stamp,
}: {
  /** One drawing per stage, kept in memory only; leaving the page discards them. */
  drawings: RefObject<Map<number, Drawing>>;
  stage: number;
  /** CSS variable name of the chosen colour. */
  color: string;
  size: number;
  eraser: boolean;
  stamp: ShapeName | null;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const model = useRef<Drawing | null>(null);
  const activePointer = useRef<number | null>(null);
  const penDown = useRef(false);
  const [cursor, setCursor] = useState<Point>(CENTER);
  const [keyboard, setKeyboard] = useState(false);
  const [message, setMessage] = useState("");

  /** Finish whatever is being drawn, by pointer or keyboard. */
  const finishStroke = () => {
    activePointer.current = null;
    penDown.current = false;
    model.current?.end();
  };

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    // Close any stroke on the stage being left, then paint the stage being shown.
    finishStroke();
    const next = drawings.current.get(stage) ?? new Drawing(c);
    drawings.current.set(stage, next);
    model.current = next;
    next.show();
  }, [drawings, stage]);
  useEffect(() => {
    // Finish a stroke if the window loses focus mid-stroke, so it is never left half-open.
    window.addEventListener("blur", finishStroke);
    return () => window.removeEventListener("blur", finishStroke);
  }, []);

  const style = () => ({
    color: getComputedStyle(document.documentElement).getPropertyValue(color).trim() || "#e46",
    size,
    eraser,
  });
  const place = (at: Point) => {
    if (!stamp) return;
    model.current?.addStroke(shapePoints(stamp, at, stampRadius(size)), {
      ...style(),
      eraser: false,
    });
    setMessage(`${SHAPE_LABELS[stamp]} placed.`);
  };

  const point = (e: React.PointerEvent<HTMLCanvasElement>) =>
    toCanvasPoint(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect());
  const down = (e: React.PointerEvent<HTMLCanvasElement>) => {
    setKeyboard(false);
    // One finger or pen at a time: a resting palm or a second touch must not draw.
    if (activePointer.current !== null || !model.current) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    finishStroke();
    if (stamp) {
      place(point(e));
      return;
    }
    activePointer.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    model.current.begin(point(e), style());
  };
  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerId !== activePointer.current) return;
    model.current?.extend(point(e));
  };
  const finish = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerId !== activePointer.current) return;
    finishStroke();
  };

  const keys = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    // Esc is never handled here: it always leaves the Portal (Quick Exit).
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const step = e.shiftKey ? FAST_STEP : STEP;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const delta = moves[e.key];
    if (delta) {
      e.preventDefault();
      setKeyboard(true);
      const next = {
        x: Math.min(CANVAS_WIDTH, Math.max(0, cursor.x + delta[0])),
        y: Math.min(CANVAS_HEIGHT, Math.max(0, cursor.y + delta[1])),
      };
      setCursor(next);
      if (penDown.current) model.current?.extend(next);
      setMessage(
        `Across ${Math.round((next.x / CANVAS_WIDTH) * 100)}%, down ${Math.round((next.y / CANVAS_HEIGHT) * 100)}%.`,
      );
      return;
    }
    if (e.key !== " " && e.key !== "Enter") return;
    e.preventDefault();
    if (e.repeat) return;
    setKeyboard(true);
    if (stamp) {
      finishStroke();
      place(cursor);
    } else if (penDown.current) {
      finishStroke();
      setMessage("Pen up.");
    } else {
      finishStroke();
      model.current?.begin(cursor, style());
      penDown.current = true;
      setMessage("Pen down. Move with the arrow keys to draw.");
    }
  };

  const marker = Math.max(((size * 2) / CANVAS_WIDTH) * 100, 1.5);

  return (
    <div>
      <div className="relative">
        <canvas
          ref={ref}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          tabIndex={0}
          role="application"
          aria-label="Drawing canvas"
          aria-describedby="art-keyboard-help"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={finish}
          onPointerCancel={finish}
          onLostPointerCapture={finish}
          onKeyDown={keys}
          onBlur={() => {
            finishStroke();
            setKeyboard(false);
          }}
          className="block aspect-[4/3] w-full touch-none cursor-crosshair rounded-2xl border-2 border-dashed bg-background focus-visible:ring-2 focus-visible:ring-ring"
        />
        {keyboard && (
          <span
            aria-hidden
            data-testid="keyboard-cursor"
            className="pointer-events-none absolute aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-foreground ring-2 ring-background"
            style={{
              left: `${(cursor.x / CANVAS_WIDTH) * 100}%`,
              top: `${(cursor.y / CANVAS_HEIGHT) * 100}%`,
              width: `${marker}%`,
            }}
          />
        )}
      </div>
      <p id="art-keyboard-help" className="mt-2 text-xs text-muted-foreground">
        Keyboard: select the drawing area, move with the arrow keys (hold Shift to move faster), and
        press Space or Enter to start or stop drawing, or to place a shape.
      </p>
      <p aria-live="polite" className="sr-only">
        {message}
      </p>
    </div>
  );
}
