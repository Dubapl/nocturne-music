import { hashString, classNames } from "@/lib/format";

export const ACCENT_GRADIENTS: Record<string, string> = {
  sage: "radial-gradient(120% 120% at 20% 15%, #2C3B34 0%, #1A2621 42%, #0E1512 100%), linear-gradient(150deg, #9CC4AE 0%, #4E6B5E 58%, #16201B 100%)",
  amber:
    "radial-gradient(120% 120% at 25% 10%, #3A2C1D 0%, #241B13 45%, #120E0A 100%), linear-gradient(150deg, #E3B37A 0%, #8A6234 55%, #241B13 100%)",
  indigo:
    "radial-gradient(120% 120% at 20% 20%, #232A47 0%, #161B2C 45%, #0B0E18 100%), linear-gradient(150deg, #9AA6F2 0%, #4C5794 55%, #161B2C 100%)",
  rose:
    "radial-gradient(120% 120% at 25% 15%, #382530 0%, #221722 45%, #120C12 100%), linear-gradient(150deg, #D89AA6 0%, #8A5A67 55%, #221722 100%)",
};

export const ACCENT_SOLID: Record<string, string> = {
  sage: "#9CC4AE",
  amber: "#E3B37A",
  indigo: "#9AA6F2",
  rose: "#D89AA6",
};

export function accentGradient(accent: string | null | undefined): string {
  return ACCENT_GRADIENTS[accent ?? "sage"] ?? ACCENT_GRADIENTS.sage;
}

export function accentSolid(accent: string | null | undefined): string {
  return ACCENT_SOLID[accent ?? "sage"] ?? ACCENT_SOLID.sage;
}

type CoverProps = {
  seed: string;
  gradient?: string | null;
  accent?: string | null;
  coverKey?: string | null;
  className?: string;
  rounded?: string;
  priority?: boolean;
  label?: string;
  overlay?: boolean;
};

/**
 * Procedural cover art: seeded geometric compositions drawn as SVG on top of a
 * palette gradient. Uploaded covers are served through the storage adapter.
 */
export function Cover({
  seed,
  gradient,
  accent = "sage",
  coverKey,
  className,
  rounded = "rounded-xl",
  label,
  overlay = true,
}: CoverProps) {
  const hash = hashString(seed || "nocturne");
  const variant = hash % 4;
  const rotation = (hash % 60) - 30;
  const color = accentSolid(accent);
  const background = gradient && gradient.includes("gradient") ? gradient : accentGradient(accent);

  return (
    <div
      className={classNames("relative overflow-hidden isolate", rounded, className)}
      style={{ background, backgroundColor: "#11151d" }}
      aria-label={label ?? "Cover art"}
      role="img"
    >
      {coverKey ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/api/media/cover/${coverKey}`}
          alt={label ?? "Cover art"}
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <svg
          viewBox="0 0 100 100"
          className="absolute inset-0 h-full w-full"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden
        >
          <defs>
            <radialGradient id={`glow-${hash}`} cx="30%" cy="20%" r="80%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="100" height="100" fill={`url(#glow-${hash})`} />
          <g transform={`rotate(${rotation} 50 50)`} opacity="0.9">
            {variant === 0 && (
              <>
                {[14, 24, 34, 44].map((radius, index) => (
                  <circle
                    key={radius}
                    cx="50"
                    cy="54"
                    r={radius}
                    fill="none"
                    stroke={color}
                    strokeOpacity={0.55 - index * 0.1}
                    strokeWidth={index === 0 ? 1.4 : 0.8}
                  />
                ))}
                <circle cx="50" cy="54" r="5" fill={color} fillOpacity="0.85" />
              </>
            )}
            {variant === 1 && (
              <>
                <circle cx="50" cy="46" r="21" fill={color} fillOpacity="0.35" />
                <circle cx="50" cy="46" r="21" fill="none" stroke={color} strokeOpacity="0.7" strokeWidth="0.8" />
                {[62, 70, 78, 86].map((y, index) => (
                  <line
                    key={y}
                    x1="10"
                    y1={y}
                    x2="90"
                    y2={y}
                    stroke={color}
                    strokeOpacity={0.5 - index * 0.1}
                    strokeWidth="0.8"
                  />
                ))}
              </>
            )}
            {variant === 2 && (
              <>
                {[0, 1, 2, 3, 4].map((index) => (
                  <path
                    key={index}
                    d={`M -10 ${40 + index * 11} Q 50 ${8 + index * 11} 110 ${40 + index * 11}`}
                    fill="none"
                    stroke={color}
                    strokeOpacity={0.62 - index * 0.09}
                    strokeWidth={index === 0 ? 1.5 : 0.9}
                  />
                ))}
              </>
            )}
            {variant === 3 && (
              <>
                {[0, 1, 2, 3].map((row) =>
                  [0, 1, 2, 3].map((col) => (
                    <rect
                      key={`${row}-${col}`}
                      x={16 + col * 18}
                      y={16 + row * 18}
                      width={10 - ((row + col) % 3) * 2}
                      height={10 - ((row + col) % 3) * 2}
                      rx="2"
                      fill={color}
                      fillOpacity={0.18 + ((row * 4 + col) % 5) * 0.12}
                    />
                  )),
                )}
              </>
            )}
          </g>
        </svg>
      )}
      {overlay && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(120% 100% at 80% 0%, rgba(255,255,255,0.16), transparent 55%), linear-gradient(180deg, transparent 45%, rgba(4,6,10,0.5) 100%)",
          }}
        />
      )}
    </div>
  );
}
