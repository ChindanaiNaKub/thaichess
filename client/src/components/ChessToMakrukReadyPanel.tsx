import { routes } from '../lib/routes';
import { interpolateGuideCopy, type ChessToMakrukCopy } from '../lib/chessToMakrukUiCopy';
import { GUIDE_STEPS } from '../lib/chessToMakrukGuide';

interface ChessToMakrukReadyPanelProps {
  copy: ChessToMakrukCopy;
  readyDoneCount: number;
  onNavigate: (path: string) => void;
}

export default function ChessToMakrukReadyPanel({
  copy,
  readyDoneCount,
  onNavigate,
}: ChessToMakrukReadyPanelProps) {
  return (
    <div className="mt-6">
      <p className="text-sm text-text-dim">
        {interpolateGuideCopy(copy.readyProgress, {
          done: readyDoneCount,
          total: GUIDE_STEPS.length,
        })}
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => onNavigate(routes.bot)}
          className="button-accent-contrast rounded-md px-5 py-3 text-sm font-bold"
        >
          {copy.readyPlayBot}
        </button>
        <button
          type="button"
          onClick={() => onNavigate(routes.lessons)}
          className="ui-btn-secondary px-5 py-3 text-sm"
        >
          {copy.readyLessons}
        </button>
        <button
          type="button"
          onClick={() => onNavigate(routes.quickPlay)}
          className="ui-btn-secondary px-5 py-3 text-sm"
        >
          {copy.readyOnline}
        </button>
      </div>
    </div>
  );
}
