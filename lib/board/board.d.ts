export type Point = { x: number; y: number; on: boolean };

export type Frame = {
  /** Current chapter, as a decimal while the camera travels between two stops. */
  ch: number;
  /** Screen positions of named parts: chips, heat, cpu, l0 to l3 (skill quarters), day (hovered tower). */
  out: Record<string, Point | undefined>;
  /** Index of the hovered day, or -1. */
  hover: number;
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
};

export type Board = {
  setChapter(chapter: number, jump?: boolean): void;
  setPower(on: boolean): void;
  highlight(quarter: number): void;
  pointer(x: number, y: number): void;
  leave(): void;
  shock(): void;
  dispose(): void;
};

export function mount(options: BoardOptions): Board;
