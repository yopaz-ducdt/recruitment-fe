import type { ReactNode } from 'react';

/** TopCV-style heading with a green bar on the left. */
export function SectionTitle({ children, action, id }: { children: ReactNode; action?: ReactNode; id?: string }) {
  return (
    <div id={id} className="flex scroll-mt-32 items-center justify-between gap-3">
      <h2 className="flex items-center gap-2.5 text-lg font-bold text-ink-strong">
        <span aria-hidden="true" className="h-6 w-1.5 rounded-full bg-primary" />
        {children}
      </h2>
      {action}
    </div>
  );
}
