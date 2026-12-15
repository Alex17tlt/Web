// Shared by server and browser code: keep this file free of server-only imports.

/*
 * Rule Rush puzzles. A shape changes by hidden rules over three frames; the player picks frame 4.
 * Every attribute is cyclic, so each rule is either "advance by a fixed step" or "alternate between
 * two values". Both can be read from three frames, so there is exactly one right answer.
 */

export type ShapeKind = "circle" | "square" | "triangle" | "star" | "hexagon";
export const SHAPE_KINDS: readonly ShapeKind[] = ["circle", "square", "triangle", "star", "hexagon"];

export interface ShapeState {
  kind: ShapeKind;
  rot: number; // quarter turns, 0-3
  color: number; // palette index, 0-4
  size: number; // 0-2
  dots: number; // 0-4
}

export type Attr = "rot" | "color" | "size" | "dots";
export const ATTRS: readonly Attr[] = ["rot", "color", "size", "dots"];
const MODULUS: Record<Attr, number> = { rot: 4, color: 5, size: 3, dots: 5 };

export const PALETTE = ["#4f79ff", "#7c3dff", "#13b8a6", "#ffb020", "#ff6fae"] as const;

export interface Puzzle {
  kind: ShapeKind;
  frames: [ShapeState, ShapeState, ShapeState];
  options: ShapeState[]; // 4 candidates
  answerIndex: number;
}

export type Rng = () => number;

/** Small seedable generator so puzzles can be reproduced in tests. */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const int = (rng: Rng, n: number) => Math.floor(rng() * n);
const mod = (v: number, m: number) => ((v % m) + m) % m;

function shuffle<T>(items: T[], rng: Rng): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = int(rng, i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

type Rule = { type: "step"; start: number; step: number } | { type: "alt"; a: number; b: number } | { type: "fixed"; value: number };

function valueAt(rule: Rule, attr: Attr, t: number): number {
  if (rule.type === "fixed") return rule.value;
  if (rule.type === "alt") return t % 2 === 0 ? rule.a : rule.b;
  return mod(rule.start + rule.step * t, MODULUS[attr]);
}

function stateAt(kind: ShapeKind, rules: Record<Attr, Rule>, t: number): ShapeState {
  return {
    kind,
    rot: valueAt(rules.rot, "rot", t),
    color: valueAt(rules.color, "color", t),
    size: valueAt(rules.size, "size", t),
    dots: valueAt(rules.dots, "dots", t),
  };
}

const ACTIVE_BY_LEVEL: Record<1 | 2 | 3, number> = { 1: 1, 2: 2, 3: 3 };

/** What a careful player infers for the next frame: per attribute, from the three shown values. */
export function inferNext(frames: readonly ShapeState[]): ShapeState | null {
  const next = { kind: frames[0].kind } as ShapeState;
  for (const attr of ATTRS) {
    const [v0, v1, v2] = frames.map((f) => f[attr]);
    const m = MODULUS[attr];
    let value: number;
    if (v0 === v1 && v1 === v2) value = v2; // unchanged
    else if (v0 === v2 && v0 !== v1) value = v1; // alternates
    else if (mod(v1 - v0, m) === mod(v2 - v1, m)) value = mod(v2 + (v1 - v0), m); // fixed step
    else return null;
    next[attr] = value;
  }
  return next;
}

export const sameState = (a: ShapeState, b: ShapeState) =>
  a.kind === b.kind && a.rot === b.rot && a.color === b.color && a.size === b.size && a.dots === b.dots;

export function generatePuzzle(level: 1 | 2 | 3, rng: Rng): Puzzle {
  for (let tries = 0; tries < 50; tries++) {
    const kind = SHAPE_KINDS[int(rng, SHAPE_KINDS.length)];
    const active = shuffle([...ATTRS], rng).slice(0, ACTIVE_BY_LEVEL[level]);
    const altAttr = level === 3 ? active[active.length - 1] : null; // level 3 has one alternating attribute

    const rules = {} as Record<Attr, Rule>;
    for (const attr of ATTRS) {
      const m = MODULUS[attr];
      if (!active.includes(attr)) rules[attr] = { type: "fixed", value: int(rng, m) };
      else if (attr === altAttr) {
        const a = int(rng, m);
        rules[attr] = { type: "alt", a, b: mod(a + 1 + int(rng, m - 1), m) };
      } else rules[attr] = { type: "step", start: int(rng, m), step: 1 + int(rng, m - 1) };
    }

    const frames = [stateAt(kind, rules, 0), stateAt(kind, rules, 1), stateAt(kind, rules, 2)] as Puzzle["frames"];
    const answer = stateAt(kind, rules, 3);
    const inferred = inferNext(frames);
    if (!inferred || !sameState(inferred, answer)) continue; // the shown frames must lead to one answer

    // Distractors: the answer with exactly one attribute changed. Active attributes come first.
    const candidates: ShapeState[] = [];
    for (const attr of shuffle([...ATTRS], rng).sort((x, y) => Number(active.includes(y)) - Number(active.includes(x)))) {
      const m = MODULUS[attr];
      const values = shuffle(Array.from({ length: m }, (_, i) => i).filter((v) => v !== answer[attr]), rng);
      for (const v of values) candidates.push({ ...answer, [attr]: v });
    }
    const picked: ShapeState[] = [];
    const usedAttrs = new Map<Attr, number>();
    for (const c of candidates) {
      if (picked.length === 3) break;
      const attr = ATTRS.find((a) => c[a] !== answer[a])!;
      if ((usedAttrs.get(attr) ?? 0) >= 2) continue; // spread the wrong options over different attributes
      if (picked.some((p) => sameState(p, c))) continue;
      usedAttrs.set(attr, (usedAttrs.get(attr) ?? 0) + 1);
      picked.push(c);
    }
    if (picked.length < 3) continue;

    const options = shuffle([answer, ...picked], rng);
    return { kind, frames, options, answerIndex: options.findIndex((o) => sameState(o, answer)) };
  }
  throw new Error("Rule Rush: could not build a puzzle");
}
