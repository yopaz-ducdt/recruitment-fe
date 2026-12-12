import type { SVGProps } from 'react';

export { SearchIcon } from '@/components/admin/AdminIcons';

export function VerifiedBadgeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" aria-label="Đã xác minh" role="img" {...props}>
      <path d="M10 1.5 12.2 3l2.7-.1.9 2.5 2.2 1.6-.8 2.6.8 2.6-2.2 1.6-.9 2.5-2.7-.1L10 18.5 7.8 17l-2.7.1-.9-2.5L2 13l.8-2.6L2 7.8l2.2-1.6.9-2.5L7.8 3z" />
      <path d="m6.8 10.2 2.2 2.2 4.3-4.6" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
