import { memo } from 'react';

export interface TimePreset {
  label: string;
  nameKey: string;
  initial: number;
  increment: number;
}

interface TimeControlGridProps {
  presets: TimePreset[];
  selected: TimePreset;
  onSelect: (preset: TimePreset) => void;
  t: (key: string) => string;
  columns?: 2 | 3 | 4 | 6;
}

const columnClasses: Record<number, string> = {
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-4',
  6: 'grid-cols-6',
};

function TimeControlGrid({
  presets,
  selected,
  onSelect,
  t,
  columns = 3,
}: TimeControlGridProps) {
  const gridClass = columnClasses[columns] || 'grid-cols-3';

  return (
    <div
      className={`grid ${gridClass} gap-2`}
      role="radiogroup"
      aria-label={t('home.time_control')}
    >
      {presets.map((preset) => {
        const isSelected = selected.label === preset.label;

        return (
          <button
            key={preset.label}
            onClick={() => onSelect(preset)}
            role="radio"
            aria-checked={isSelected}
            className={`
              relative py-3 px-2 rounded-card text-center font-medium
              transition-all duration-200 ease-out
              focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-light focus-visible:ring-offset-2
              ${
                isSelected
                  ? 'bg-primary text-white shadow-[0_8px_20px_rgba(92,160,26,0.28)] scale-[1.02] ring-2 ring-primary-light ring-offset-2'
                  : 'bg-surface border border-surface-hover text-text hover:bg-surface-hover hover:border-primary/30 hover:-translate-y-0.5'
              }
            `}
          >
            <div className="text-base font-bold">{preset.label}</div>
            <div className={`text-xs mt-0.5 ${isSelected ? 'text-white/80' : 'text-text-dim'}`}>
              {t(preset.nameKey)}
            </div>
          </button>
        );
      })}
    </div>
  );
}

export default memo(TimeControlGrid);
