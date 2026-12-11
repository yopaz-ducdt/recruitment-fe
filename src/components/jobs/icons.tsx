import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

const base = (props: IconProps) => ({
  viewBox: '0 0 20 20',
  fill: 'none',
  'aria-hidden': true as const,
  ...props,
});

export function SearchIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="8.75" cy="8.75" r="5.25" stroke="currentColor" strokeWidth="1.7" />
      <path d="m12.8 12.8 4 4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export function LocationIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path
        d="M10 17.2s5.4-4.3 5.4-8.4A5.4 5.4 0 0 0 4.6 8.8c0 4.1 5.4 8.4 5.4 8.4Z"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <circle cx="10" cy="8.6" r="1.9" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function ChevronDownIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path
        d="m5 7.5 5 5 5-5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ChevronLeftIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path
        d="m12 5-5 5 5 5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ChevronRightIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path
        d="m8 5 5 5-5 5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function HeartIcon({ filled = false, ...props }: IconProps & { filled?: boolean }) {
  return (
    <svg {...base(props)}>
      <path
        d="M10 16.4s-6-3.6-6-7.6a3.3 3.3 0 0 1 6-1.9 3.3 3.3 0 0 1 6 1.9c0 4-6 7.6-6 7.6Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
        fill={filled ? 'currentColor' : 'none'}
      />
    </svg>
  );
}

export function BuildingIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path
        d="M4 17V5.5A1.5 1.5 0 0 1 5.5 4h5A1.5 1.5 0 0 1 12 5.5V17M12 9h3.5A1.5 1.5 0 0 1 17 10.5V17M2.8 17h14.4M6.6 7.5h2.8M6.6 10.5h2.8M6.6 13.5h2.8M14.5 12h.01"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ClockIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="10" cy="10" r="6.4" stroke="currentColor" strokeWidth="1.5" />
      <path d="M10 6.4v3.8l2.6 1.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function MoneyIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3" y="5.4" width="14" height="9.2" rx="1.8" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="10" cy="10" r="2.2" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function UsersIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="8" cy="7.3" r="2.5" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M3.6 15.5c.4-2.2 2.2-3.6 4.4-3.6s4 1.4 4.4 3.6M12.8 5.2a2.4 2.4 0 0 1 0 4.5M14 12.2c1.5.4 2.5 1.5 2.8 3"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CalendarIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3.5" y="4.8" width="13" height="11.4" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M3.5 8.2h13M7 3.4v2.6M13 3.4v2.6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function VerifiedIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path
        d="m10 2.8 1.9 1.4 2.3-.2.8 2.2 2 1.3-.8 2.2.8 2.2-2 1.3-.8 2.2-2.3-.2L10 17.2l-1.9-1.4-2.3.2-.8-2.2-2-1.3.8-2.2-.8-2.2 2-1.3.8-2.2 2.3.2L10 2.8Z"
        fill="currentColor"
        opacity="0.16"
      />
      <path
        d="m7.2 9.9 1.9 1.9 3.7-4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function FilterIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path
        d="M3.5 5.5h13M6 10h8M8.4 14.5h3.2"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m5.5 5.5 9 9m0-9-9 9" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export function BriefcaseIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="2.8" y="6.4" width="14.4" height="9.4" rx="1.8" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M7.4 6.4V5.2A1.4 1.4 0 0 1 8.8 3.8h2.4a1.4 1.4 0 0 1 1.4 1.4v1.2M2.8 10.6h14.4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function FlameIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path
        d="M10 17c2.8 0 4.8-1.9 4.8-4.5 0-3.4-3-4.9-3.6-8.3-1.5.9-2.4 2-2.6 3.5-.8-.6-1.3-1.4-1.5-2.4C5.6 6.6 5.2 8.8 5.2 12.5 5.2 15.1 7.2 17 10 17Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ArrowLeftIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path
        d="M16 10H4m0 0 4.5-4.5M4 10l4.5 4.5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BellIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path
        d="M5.2 13.8h9.6c.8 0 1.3-.9.8-1.5l-1.4-1.8V7.8a3.2 3.2 0 0 0-6.4 0v2.7l-1.4 1.8c-.5.6 0 1.5.8 1.5M8 16.2h4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function FlagIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path
        d="M5 3.8v12.4M5 4.6h10l-1.7 3 1.7 3H5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
