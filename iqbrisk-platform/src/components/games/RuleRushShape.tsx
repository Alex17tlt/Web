import { PALETTE, type ShapeState } from "@/lib/rule-rush";

const SCALE = [0.66, 0.86, 1.06];

const DOT_LAYOUT: Record<number, [number, number][]> = {
  0: [],
  1: [[0, 4]],
  2: [[-8, 4], [8, 4]],
  3: [[0, -2], [-9, 9], [9, 9]],
  4: [[-8, -1], [8, -1], [-8, 11], [8, 11]],
};

function body(kind: ShapeState["kind"], fill: string) {
  switch (kind) {
    case "circle":
      return <circle cx="50" cy="50" r="34" fill={fill} />;
    case "square":
      return <rect x="17" y="17" width="66" height="66" rx="12" fill={fill} />;
    case "triangle":
      return <polygon points="50,14 87,80 13,80" fill={fill} strokeLinejoin="round" stroke={fill} strokeWidth="6" />;
    case "hexagon":
      return <polygon points="50,12 83,31 83,69 50,88 17,69 17,31" fill={fill} strokeLinejoin="round" stroke={fill} strokeWidth="4" />;
    case "star":
      return (
        <polygon
          points="50,10 61,38 91,39 67,57 76,87 50,70 24,87 33,57 9,39 39,38"
          fill={fill}
          strokeLinejoin="round"
          stroke={fill}
          strokeWidth="4"
        />
      );
  }
}

/** One shape state. Rotation, size and colour animate with CSS transitions when the state changes. */
export function RuleRushShape({ state, className = "" }: { state: ShapeState; className?: string }) {
  const fill = PALETTE[state.color];
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true" focusable="false">
      <g
        style={{
          transformOrigin: "50px 50px",
          transform: `scale(${SCALE[state.size]})`,
          transition: "transform 420ms cubic-bezier(0.3, 1.4, 0.5, 1)",
        }}
      >
        <g
          style={{
            transformOrigin: "50px 50px",
            transform: `rotate(${state.rot * 90}deg)`,
            transition: "transform 420ms cubic-bezier(0.3, 1.4, 0.5, 1)",
          }}
        >
          <g style={{ transition: "fill 300ms ease" }}>{body(state.kind, fill)}</g>
          {/* Pointer on top so every rotation is visible, even on a circle */}
          <polygon points="50,15 43,28 57,28" fill="#ffffff" opacity="0.92" />
          {DOT_LAYOUT[state.dots].map(([x, y], i) => (
            <circle key={i} cx={50 + x} cy={50 + y} r="4.6" fill="#ffffff" opacity="0.95" />
          ))}
        </g>
      </g>
    </svg>
  );
}
