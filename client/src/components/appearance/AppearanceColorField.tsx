export default function AppearanceColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-3 rounded-card border border-border bg-surface px-3 py-2.5">
      <span className="text-sm font-medium text-text-bright">{label}</span>
      <span className="flex items-center gap-2">
        <span className="font-mono text-xs uppercase tracking-wide text-text-dim">{value}</span>
        <span className="relative inline-flex h-7 w-7 overflow-hidden rounded-control border border-border shadow-inner">
          <input
            type="color"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            aria-label={label}
            className="absolute -inset-2 h-[calc(100%+1rem)] w-[calc(100%+1rem)] cursor-pointer border-0 bg-transparent p-0"
          />
        </span>
      </span>
    </label>
  );
}
