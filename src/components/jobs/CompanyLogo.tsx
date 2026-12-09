import { BuildingIcon } from './icons';

interface CompanyLogoProps {
  name: string;
  logoUrl: string | null;
  size?: 'sm' | 'md';
}

const PALETTE = [
  'bg-[#e5f7ed] text-[#009643]',
  'bg-[#e8f3ff] text-[#0b6bcb]',
  'bg-[#fff4e6] text-[#c2660a]',
  'bg-[#f3ecff] text-[#6b3fbf]',
  'bg-[#fdecec] text-[#bf2a1d]',
];

const hashName = (name: string): number =>
  Array.from(name).reduce((total, char) => total + char.charCodeAt(0), 0);

export function CompanyLogo({ name, logoUrl, size = 'md' }: CompanyLogoProps) {
  const dimensions = size === 'md' ? 'size-16 sm:size-20' : 'size-14';

  if (logoUrl) {
    return (
      <span
        className={`flex ${dimensions} shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-[#ececec] bg-surface p-1.5`}
      >
        <img src={logoUrl} alt={name} className="size-full rounded-[6px] object-contain" loading="lazy" />
      </span>
    );
  }

  const initials = name
    .replace(/^Công ty\s+(Cổ phần\s+)?/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join('');

  if (!initials) {
    return (
      <span
        className={`flex ${dimensions} shrink-0 items-center justify-center rounded-[10px] border border-[#ececec] bg-surface text-muted`}
      >
        <BuildingIcon className="size-8" />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`flex ${dimensions} shrink-0 items-center justify-center rounded-[10px] border border-[#ececec] text-lg font-bold ${PALETTE[hashName(name) % PALETTE.length]}`}
    >
      {initials}
    </span>
  );
}
