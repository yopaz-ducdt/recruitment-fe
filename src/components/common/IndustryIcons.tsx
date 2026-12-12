import type { ReactNode } from 'react';

type IndustryKey =
  | 'sales'
  | 'marketing'
  | 'support'
  | 'hr'
  | 'it'
  | 'accounting'
  | 'finance'
  | 'realestate'
  | 'engineering'
  | 'design'
  | 'general';

const RULES: { key: IndustryKey; pattern: RegExp }[] = [
  { key: 'sales', pattern: /kinh doanh|bán hàng/i },
  { key: 'marketing', pattern: /marketing|truyền thông|quảng cáo|\bpr\b/i },
  { key: 'support', pattern: /chăm sóc|khách hàng/i },
  { key: 'hr', pattern: /nhân sự|hành chính/i },
  { key: 'it', pattern: /(^|[\s·-])it([\s·-]|$)|phần mềm|công nghệ/i },
  { key: 'accounting', pattern: /kế toán|kiểm toán|thuế/i },
  { key: 'finance', pattern: /tài chính|ngân hàng/i },
  { key: 'realestate', pattern: /bất động sản/i },
  { key: 'engineering', pattern: /kỹ thuật|cơ khí/i },
  { key: 'design', pattern: /thiết kế|sáng tạo/i },
];

const ICONS: Record<IndustryKey, ReactNode> = {
  sales: (
    <>
      <path d="M6 26 24 8h17v17L23 43 6 26Z" />
      <circle cx="33" cy="15" r="2.5" />
    </>
  ),
  marketing: (
    <>
      <path d="M6 19h7l18-8v26l-18-8H6V19Z" />
      <path d="M13 29l3 10h5l-2.5-8.5" />
      <path d="M37 18a8 8 0 0 1 0 12" />
    </>
  ),
  support: (
    <>
      <path d="M9 27v-5a15 15 0 0 1 30 0v5" />
      <rect x="6" y="26" width="7" height="11" rx="2.5" />
      <rect x="35" y="26" width="7" height="11" rx="2.5" />
      <path d="M39 37c0 3-3 4.5-8 4.5h-5" />
    </>
  ),
  hr: (
    <>
      <rect x="6" y="14" width="36" height="26" rx="3" />
      <path d="M17 14v-4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v4M6 24h36" />
    </>
  ),
  it: (
    <>
      <rect x="9" y="11" width="30" height="21" rx="2.5" />
      <path d="M4 39h40M20 32v7M28 32v7" />
    </>
  ),
  accounting: (
    <>
      <rect x="11" y="6" width="26" height="36" rx="3" />
      <rect x="16" y="11" width="16" height="7" rx="1" />
      <path d="M16 25h2M23 25h2M30 25h2M16 32h2M23 32h2M30 32h2M16 37h2M23 37h9" />
    </>
  ),
  finance: (
    <>
      <path d="M24 6 42 17H6L24 6Z" />
      <path d="M11 21v14M19 21v14M29 21v14M37 21v14M6 41h36" />
    </>
  ),
  realestate: (
    <>
      <rect x="10" y="8" width="20" height="32" rx="1.5" />
      <path d="M16 15h2M22 15h2M16 22h2M22 22h2M16 29h2M22 29h2M30 21h8v19M6 40h36" />
    </>
  ),
  engineering: (
    <>
      <circle cx="24" cy="24" r="6" />
      <circle cx="24" cy="24" r="13" />
      <path d="M24 4v6M24 38v6M4 24h6M38 24h6M9.4 9.4l4.2 4.2M34.4 34.4l4.2 4.2M9.4 38.6l4.2-4.2M34.4 13.6l4.2-4.2" />
    </>
  ),
  design: (
    <>
      <path d="M31 9l8 8L18 39l-10 2 2-10L31 9Z" />
      <path d="M26 14l8 8" />
    </>
  ),
  general: (
    <>
      <rect x="7" y="7" width="15" height="15" rx="2" />
      <rect x="26" y="7" width="15" height="15" rx="2" />
      <rect x="7" y="26" width="15" height="15" rx="2" />
      <rect x="26" y="26" width="15" height="15" rx="2" />
    </>
  ),
};

const resolveKey = (name: string): IndustryKey =>
  RULES.find((rule) => rule.pattern.test(name))?.key ?? 'general';

interface IndustryIconProps {
  name: string;
  className?: string;
}

export function IndustryIcon({ name, className }: IndustryIconProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {ICONS[resolveKey(name)]}
    </svg>
  );
}
