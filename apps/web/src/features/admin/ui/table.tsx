import type { ReactNode, TdHTMLAttributes, ThHTMLAttributes } from 'react';

export function Table({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div className="overflow-x-auto rounded-md border-[1.5px] border-line bg-card">
      <table className="w-full min-w-[640px] border-collapse text-left text-sm" aria-label={label}>
        {children}
      </table>
    </div>
  );
}

export function Th({ className = '', ...props }: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      scope="col"
      {...props}
      className={`border-b border-line px-4 py-3 font-mono text-xs font-bold tracking-[0.06em] uppercase whitespace-nowrap text-ink-3 ${className}`}
    />
  );
}

export function Td({ className = '', ...props }: TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td
      {...props}
      className={`border-b border-line px-4 py-3 align-middle group-last:border-b-0 ${className}`}
    />
  );
}

export function Tr({ children, muted = false }: { children: ReactNode; muted?: boolean }) {
  return (
    <tr className={`group transition-colors hover:bg-surface/60 ${muted ? 'text-ink-3' : ''}`}>
      {children}
    </tr>
  );
}

export function IconButton({
  label,
  onClick,
  children,
  tone = 'default',
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  tone?: 'default' | 'danger';
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`grid size-9 place-items-center rounded-full transition-colors duration-[120ms] ${
        tone === 'danger'
          ? 'text-ink-3 hover:bg-danger-soft hover:text-danger'
          : 'text-ink-3 hover:bg-surface-2 hover:text-ink'
      }`}
    >
      {children}
    </button>
  );
}
