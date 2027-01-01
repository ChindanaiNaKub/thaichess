import { MakrukChromeIcon } from './MakrukChromeIcon';

export type MoveNavKind = 'first' | 'previous' | 'next' | 'last';

export function MoveNavIcon({ kind }: { kind: MoveNavKind }) {
  return (
    <MakrukChromeIcon size={14} className="shrink-0">
      {kind === 'first' && (
        <>
          <path d="M22 22v36" />
          <path d="M54 24L28 40l26 16" />
        </>
      )}
      {kind === 'previous' && <path d="M50 22L26 40l24 18" />}
      {kind === 'next' && <path d="M30 22l24 18-24 18" />}
      {kind === 'last' && (
        <>
          <path d="M58 22v36" />
          <path d="M26 24l26 16-26 16" />
        </>
      )}
    </MakrukChromeIcon>
  );
}
