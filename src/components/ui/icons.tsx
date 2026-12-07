import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function base({ size = 18, ...props }: IconProps) {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    ...props,
  };
}

export const PlayIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })} fill="currentColor" stroke="none">
    <path d="M8 5.14v13.72c0 .8.87 1.3 1.56.9l11.1-6.86a1.05 1.05 0 0 0 0-1.8L9.56 4.24A1.05 1.05 0 0 0 8 5.14Z" />
  </svg>
);

export const PauseIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })} fill="currentColor" stroke="none">
    <rect x="6" y="4.5" width="4" height="15" rx="1.4" />
    <rect x="14" y="4.5" width="4" height="15" rx="1.4" />
  </svg>
);

export const NextIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })} fill="currentColor" stroke="none">
    <path d="M5 5.6v12.8c0 .8.9 1.3 1.6.9l9.4-6.4a1.05 1.05 0 0 0 0-1.8L6.6 4.7A1.05 1.05 0 0 0 5 5.6Z" />
    <rect x="17.4" y="4.6" width="2.2" height="14.8" rx="1.1" />
  </svg>
);

export const PrevIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })} fill="currentColor" stroke="none">
    <path d="M19 5.6v12.8c0 .8-.9 1.3-1.6.9L8 12.9a1.05 1.05 0 0 1 0-1.8l9.4-6.4A1.05 1.05 0 0 1 19 5.6Z" />
    <rect x="4.4" y="4.6" width="2.2" height="14.8" rx="1.1" />
  </svg>
);

export const ShuffleIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })}>
    <path d="M3 7h3.6c1.2 0 2.3.6 3 1.6l4.8 6.8c.7 1 1.8 1.6 3 1.6H21" />
    <path d="M3 17h3.6c1.2 0 2.3-.6 3-1.6l1-1.4" />
    <path d="M14.4 9.2l1-1.6c.7-1 1.8-1.6 3-1.6H21" />
    <path d="M18.4 3.6 21 6l-2.6 2.4M18.4 14.4 21 17l-2.6 2.4" />
  </svg>
);

export const RepeatIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })}>
    <path d="M17 3.5 20 6.5l-3 3" />
    <path d="M20 6.5H7.5A3.5 3.5 0 0 0 4 10v.5" />
    <path d="M7 20.5 4 17.5l3-3" />
    <path d="M4 17.5h12.5A3.5 3.5 0 0 0 20 14v-.5" />
  </svg>
);

export const RepeatOneIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })}>
    <path d="M17 3.5 20 6.5l-3 3" />
    <path d="M20 6.5H7.5A3.5 3.5 0 0 0 4 10v.5" />
    <path d="M7 20.5 4 17.5l3-3" />
    <path d="M4 17.5h12.5A3.5 3.5 0 0 0 20 14v-.5" />
    <path d="M11.4 10.4 12.8 9.6v4.8" strokeWidth="1.4" />
  </svg>
);

export const VolumeIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })}>
    <path d="M4 9.5h3.2L12 5.6v12.8L7.2 14.5H4z" />
    <path d="M15.5 9a4 4 0 0 1 0 6" />
    <path d="M18 6.5a7.5 7.5 0 0 1 0 11" />
  </svg>
);

export const MuteIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })}>
    <path d="M4 9.5h3.2L12 5.6v12.8L7.2 14.5H4z" />
    <path d="M16 9.5 21 14.5M21 9.5 16 14.5" />
  </svg>
);

export const HeartIcon = ({ size = 18, filled = false, ...props }: IconProps & { filled?: boolean }) => (
  <svg {...base({ size, ...props })} fill={filled ? "currentColor" : "none"}>
    <path d="M12 20s-7.5-4.6-7.5-9.4A4.1 4.1 0 0 1 12 7.6a4.1 4.1 0 0 1 7.5 3C19.5 15.4 12 20 12 20Z" />
  </svg>
);

export const PlusIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const SearchIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4.5 4.5" />
  </svg>
);

export const HomeIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })}>
    <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" />
  </svg>
);

export const LibraryIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })}>
    <path d="M5 4.5v15M10 4.5v15" />
    <path d="m14.6 5.4 3.8-1 3.1 14.2-3.8 1z" />
  </svg>
);

export const QueueIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })}>
    <path d="M4 6.5h11M4 12h11M4 17.5h7" />
    <path d="M18.5 9.5v8.2a2.1 2.1 0 1 1-1.4-2" />
  </svg>
);

export const ChevronDownIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })}>
    <path d="m6 9.5 6 6 6-6" />
  </svg>
);

export const ChevronLeftIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })}>
    <path d="m14.5 6-6 6 6 6" />
  </svg>
);

export const ChevronRightIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })}>
    <path d="m9.5 6 6 6-6 6" />
  </svg>
);

export const ChevronUpIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })}>
    <path d="m6 14.5 6-6 6 6" />
  </svg>
);

export const XIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

export const CheckIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })}>
    <path d="m5 12.5 4.5 4.5L19 7" />
  </svg>
);

export const UploadIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })}>
    <path d="M12 16V4.5m0 0L7.5 9M12 4.5 16.5 9" />
    <path d="M4.5 15v3.5a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1V15" />
  </svg>
);

export const MoreIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })} fill="currentColor" stroke="none">
    <circle cx="5.5" cy="12" r="1.7" />
    <circle cx="12" cy="12" r="1.7" />
    <circle cx="18.5" cy="12" r="1.7" />
  </svg>
);

export const TrashIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })}>
    <path d="M4.5 7h15M9.5 7V4.8h5V7M6.5 7l.9 12.2a1 1 0 0 0 1 .8h7.2a1 1 0 0 0 1-.8L17.5 7" />
    <path d="M10.5 11v5M13.5 11v5" />
  </svg>
);

export const PencilIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })}>
    <path d="M4.5 19.5h4L20 8a2.1 2.1 0 0 0-3-3L5.5 16.5z" />
    <path d="m15.5 6.5 3 3" />
  </svg>
);

export const MusicIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })}>
    <path d="M9.5 18V5.5l10-2v12.2" />
    <circle cx="6.8" cy="18.2" r="2.8" />
    <circle cx="16.8" cy="15.7" r="2.8" />
  </svg>
);

export const ClockIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </svg>
);

export const MicIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })}>
    <rect x="9" y="3.5" width="6" height="11" rx="3" />
    <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" />
  </svg>
);

export const UserIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })}>
    <circle cx="12" cy="8.5" r="3.8" />
    <path d="M5 20.5a7 7 0 0 1 14 0" />
  </svg>
);

export const LogOutIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })}>
    <path d="M14 4.5H6.5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1H14" />
    <path d="M17 8.5 20.5 12 17 15.5M11 12h9" />
  </svg>
);

export const SunIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" />
  </svg>
);

export const MoonIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })}>
    <path d="M19.5 14.2A8 8 0 1 1 9.8 4.5a6.5 6.5 0 0 0 9.7 9.7Z" />
  </svg>
);

export const SparkleIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })}>
    <path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z" />
    <path d="M18.5 16.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" />
  </svg>
);

export const DiscIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })}>
    <circle cx="12" cy="12" r="8.5" />
    <circle cx="12" cy="12" r="2.4" />
  </svg>
);

export const WaveIcon = ({ size = 18, ...props }: IconProps) => (
  <svg {...base({ size, ...props })}>
    <path d="M3 12h2M7 8.5v7M11 5.5v13M15 8v8M19 10.5v3M21.5 12H21" />
  </svg>
);
