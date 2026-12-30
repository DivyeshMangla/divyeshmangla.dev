export type Point = { x: number; y: number; on: boolean };

export type Frame = {
  /** Current chapter, as a decimal while the camera travels between two stops. */
  ch: number;
  /** Screen positions of named parts: chips, heat, cpu, l0 to l3 (skill quarters), day (labelled tower). */
  out: Record<string, Point | undefined>;
  /** Index of the hovered day, or -1. */
  hover: number;
  /** Index of the day that carries the label: the hovered one, else the pinned one, else -1. */
  day: number;
  explode: number;
  heat: number;
  time: number;
  power: number;
};

export type BoardOptions = {
  canvas: HTMLCanvasElement;
  days: { date: string; count: number }[];
  /** Printed on the six chip lids, in order. */
  projects: { name: string; lang: string }[];
  mobile: boolean;
  reduced: boolean;
  light: boolean;
  /** Camera stops to visit, in scroll order. All thirteen if left out. */
  stops?: number[];
  onFrame?: (frame: Frame) => void;
  /** Asked between steps while the board is built. Building stops, and `mount` rejects, once it says yes. */
  cancelled?: () => boolean;
};

export type Board = {
  /** Draws the first frame at once, and keeps drawing. */
  start(): void;
  setChapter(chapter: number, jump?: boolean): void;
  setPower(on: boolean): void;
  /** Lights these quarters of the open processor and dims the rest. An empty list lights them all evenly. */
  highlight(quarters: number[]): void;
  /** Keeps only these days lit, and labels one of them. Null lights the whole year. */
  focusDays(days: number[] | null, pin?: number): void;
  /** The day whose tower stands at this point of the canvas, or -1. */
  dayAt(x: number, y: number): number;
  /** Follows the pointer. With `aim` off, towers under it do not react. */
  pointer(x: number, y: number, aim?: boolean): void;
  leave(): void;
  shock(): void;
  dispose(): void;
};

/** Builds the board in short steps that leave the page responsive. Resolves when it is ready to draw. */
export function mount(options: BoardOptions): Promise<Board>;
