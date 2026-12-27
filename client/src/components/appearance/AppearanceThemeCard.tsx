import type { ReactNode } from 'react';

interface AppearanceThemeCardProps {
  isActive: boolean;
  label: string;
  description: string;
  activeLabel: string;
  onSelect: () => void;
  onHover: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

export default function AppearanceThemeCard({
  isActive,
  label,
  description,
  activeLabel,
  onSelect,
  onHover,
  children,
  footer,
}: AppearanceThemeCardProps) {
  return (
    <button
      type="button"
      aria-pressed={isActive}
      onClick={onSelect}
      onMouseEnter={onHover}
      className={`group rounded-2xl border p-3 text-left transition-[border-color,box-shadow,background-color] duration-200 ${isActive ? 'border-primary/45 bg-primary/10 shadow-[0_14px_28px_rgba(85,148,63,0.18)]' : 'border-surface-hover bg-surface hover:border-primary/30 hover:bg-surface-hover'}`}
    >
      <div className="mb-3">{children}</div>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-semibold text-text-bright">{label}</span>
            {isActive && (
              <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-primary-light">
                {activeLabel}
              </span>
            )}
          </div>
          <div className="mt-1 text-xs text-text-dim">{description}</div>
        </div>
        <span className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold ${isActive ? 'border-primary bg-primary text-white' : 'border-surface-hover bg-surface text-text-dim group-hover:border-primary/40'}`}>
          {isActive ? '✓' : ''}
        </span>
      </div>
      {footer}
    </button>
  );
}
