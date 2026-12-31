import { useState } from 'react';
import type { TranslateFn } from './analysisPageHelpers';

type AnalysisPgnImportProps = {
  t: TranslateFn;
  onImportPgn: (pgn: string) => boolean;
  className?: string;
};

export function AnalysisPgnImport({ t, onImportPgn, className = '' }: AnalysisPgnImportProps) {
  const [draft, setDraft] = useState('');
  const [invalid, setInvalid] = useState(false);

  return (
    <div className={`rounded-xl border border-border bg-surface p-3 shadow-raised ${className}`}>
      <label
        htmlFor="analysis-pgn-input"
        className="mb-2 block text-sm font-semibold text-text-bright"
      >
        {t('analysis.import_pgn_label')}
      </label>
      <textarea
        id="analysis-pgn-input"
        value={draft}
        onChange={(event) => {
          setDraft(event.target.value);
          setInvalid(false);
        }}
        spellCheck={false}
        placeholder="1. e4 e5 2. ..."
        className="ui-input min-h-20 w-full font-mono text-xs"
      />
      <p className="mt-1 text-xs text-text-dim">
        {invalid
          ? <span className="text-danger">{t('analysis.import_pgn_invalid')}</span>
          : t('analysis.import_pgn_hint')}
      </p>
      <button
        type="button"
        data-testid="analysis-pgn-import-submit"
        onClick={() => setInvalid(!onImportPgn(draft))}
        className="mt-2 w-full rounded-lg border border-border bg-surface-alt px-3 py-2 text-sm text-text"
      >
        {t('analysis.import_pgn')}
      </button>
    </div>
  );
}
