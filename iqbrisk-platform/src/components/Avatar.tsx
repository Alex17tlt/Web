import { AVATARS } from "@/lib/avatars";

const SHAPES: Record<string, React.ReactNode> = {
  circle: <circle cx="20" cy="20" r="9" />,
  square: <rect x="11" y="11" width="18" height="18" rx="3" />,
  triangle: <polygon points="20,10 30,29 10,29" />,
  diamond: <polygon points="20,9 31,20 20,31 9,20" />,
  hexagon: <polygon points="20,9 29.5,14.5 29.5,25.5 20,31 10.5,25.5 10.5,14.5" />,
  star: <polygon points="20,9 23,17 31,17 24.5,22 27,30 20,25 13,30 15.5,22 9,17 17,17" />,
};

export function Avatar({ id, size = 40 }: { id: string; size?: number }) {
  const avatar = AVATARS.find((a) => a.id === id) ?? AVATARS[0];
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="shrink-0 rounded-full">
      <rect width="40" height="40" rx="20" fill={avatar.bg} />
      <g fill="#ffffff" fillOpacity="0.92">
        {SHAPES[avatar.shape]}
      </g>
    </svg>
  );
}