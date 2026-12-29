import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

/** Optional second reading layer. Never clips or shortens the underlying content. */
export function ReadingDetails({ title = 'Почему так? Расчёты и подробности', children }: {
  title?: string;
  children: ReactNode;
}) {
  return (
    <details className="group rounded-xl border border-border bg-background/50 p-3">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-sm text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
        {title}
        <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" />
      </summary>
      <div className="mt-3 space-y-3 border-t border-border pt-3">{children}</div>
    </details>
  );
}

export function MeaningGrid({ items }: { items: ReadonlyArray<{ label: string; value: ReactNode }> }) {
  return (
    <dl className="grid gap-2 sm:grid-cols-2">
      {items.map(({ label, value }) => (
        <div key={label} className="min-w-0 rounded-xl bg-secondary/60 p-3">
          <dt className="text-xs font-medium opacity-75">{label}</dt>
          <dd className="mt-1 break-words text-sm font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
