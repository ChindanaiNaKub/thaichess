import { useState } from 'react';
import type { Position, PieceColor, Board as BoardType } from '@shared/types';
import { createInitialBoard } from '@shared/engine';
import {
  serializeAnalysisPosition,
  type AnalysisPositionSnapshot,
} from '@shared/engineAdapter';
import { BoardErrorBoundary } from './BoardErrorBoundary';
import Board from './Board';
import type { Arrow } from './Board';
import {
  createEmptyEditorBoard,
  getEditorValidationMessage,
  type EditorPieceTool,
  type EditorPositionStatus,
  type EditorTool,
} from './AnalysisEditorLogic';
import { EditorPieceBank } from './AnalysisEditorTools';
import BoardImageImportModal from './BoardImageImportModal';
import { preloadOcrModel } from '../lib/makrukOcrModel';
import Header from './Header';
import { AnalysisPgnImport } from './AnalysisPgnImport';
import type { TranslateFn } from './analysisPageHelpers';

type AnalysisEditorViewProps = {
  t: TranslateFn;
  viewAs: PieceColor;
  editorBoard: BoardType;
  editorTurn: PieceColor;
  editorTool: EditorTool;
  editorSelectedSquare: Position | null;
  editorSnapshot: AnalysisPositionSnapshot;
  editorPositionStatus: EditorPositionStatus;
  editorUrl: string;
  editorCopyFeedback: 'position' | 'link' | 'failed' | null;
  canUndo: boolean;
  arrows: Arrow[];
  onViewAsChange: (color: PieceColor) => void;
  onEditorTurnChange: (color: PieceColor) => void;
  onEditorToolChange: (tool: EditorTool) => void;
  onEditorBoardChange: (board: BoardType) => void;
  onEditorSquareClick: (pos: Position) => void;
  onEditorSquareRightClick: (pos: Position) => void;
  onEditorPieceDrop: (from: Position, to: Position) => void;
  onEditorUndo: () => void;
  onEditorFenSubmit: (fen: string) => boolean;
  onArrowsChange: (arrows: Arrow[]) => void;
  onAnalyzePosition: () => void;
  onCopyPosition: () => void;
  onCopyLink: () => void;
  onBackHome: () => void;
  onSaveToStudy?: () => void;
  onImportPgn: (pgn: string) => boolean;
};

function EditorFenField({
  position,
  t,
  onFenSubmit,
}: {
  position: string;
  t: TranslateFn;
  onFenSubmit: (fen: string) => boolean;
}) {
  const [draft, setDraft] = useState(position);
  const [invalid, setInvalid] = useState(false);

  return (
    <>
      <textarea
        aria-label={t('analysis.editor.position')}
        value={draft}
        onChange={(event) => {
          setDraft(event.target.value);
          setInvalid(false);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            setInvalid(!onFenSubmit(draft));
          }
        }}
        spellCheck={false}
        className="ui-input min-h-24 w-full font-mono text-xs"
      />
      <p className="mt-1 text-xs text-text-dim">
        {invalid ? (
          <span className="text-danger">{t('analysis.editor.invalid_fen')}</span>
        ) : (
          t('analysis.editor.fen_hint')
        )}
      </p>
    </>
  );
}

export function AnalysisEditorView({
  t,
  viewAs,
  editorBoard,
  editorTurn,
  editorTool,
  editorSelectedSquare,
  editorSnapshot,
  editorPositionStatus,
  editorUrl,
  editorCopyFeedback,
  canUndo,
  arrows,
  onViewAsChange,
  onEditorTurnChange,
  onEditorToolChange,
  onEditorBoardChange,
  onEditorSquareClick,
  onEditorSquareRightClick,
  onEditorPieceDrop,
  onEditorUndo,
  onEditorFenSubmit,
  onArrowsChange,
  onAnalyzePosition,
  onCopyPosition,
  onCopyLink,
  onBackHome,
  onSaveToStudy,
  onImportPgn,
}: AnalysisEditorViewProps) {
  const serialized = serializeAnalysisPosition(editorSnapshot);
  const [imageImportOpen, setImageImportOpen] = useState(false);

  return (
    <div className="min-h-screen bg-surface flex flex-col" tabIndex={-1}>
      <Header
        active="tools"
        subtitle={t('analysis.editor.label')}
        right={onSaveToStudy ? (
          <button type="button" onClick={onSaveToStudy} className="ui-btn-secondary px-2.5 py-1.5 text-xs">
            {t('studies.save_to_study')}
          </button>
        ) : undefined}
      />

      <h1 className="sr-only">{t('analysis.editor.label')}</h1>
      <main id="main-content" className="flex-1 flex items-start justify-center px-4 py-4 overflow-y-auto">
        <div className="flex flex-col lg:flex-row items-center lg:items-start gap-4 sm:gap-6 w-full max-w-[1200px]">
          <div className="flex w-full min-w-0 lg:flex-1 lg:max-w-[calc(100vh-140px)] max-w-[720px] lg:sticky lg:top-4 lg:self-start">
            <div className="flex flex-col items-center gap-2 flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-sm w-full justify-between">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="text-text-dim">{t('analysis.editor.label')}</span>
                  <button type="button"
                    onClick={() => onEditorTurnChange('white')}
                    className={`px-3 py-1 rounded text-xs ${editorTurn === 'white' ? 'bg-primary text-on-action' : 'bg-surface-hover text-text'}`}
                  >
                    {t('analysis.editor.turn_to_move', { color: t('common.white') })}
                  </button>
                  <button type="button"
                    onClick={() => onEditorTurnChange('black')}
                    className={`px-3 py-1 rounded text-xs ${editorTurn === 'black' ? 'bg-primary text-on-action' : 'bg-surface-hover text-text'}`}
                  >
                    {t('analysis.editor.turn_to_move', { color: t('common.black') })}
                  </button>
                </div>
              </div>

              <EditorPieceBank
                color="black"
                label={t('analysis.editor.black_pieces')}
                selectedTool={editorTool}
                onSelectTool={(tool: EditorPieceTool) => onEditorToolChange(tool)}
              />

              <BoardErrorBoundary onRetry={() => window.location.reload()}>
                <Board
                  board={editorBoard}
                  playerColor={viewAs}
                  draggableColor={null}
                  allowAnyPieceDrag={editorTool === 'move'}
                  isMyTurn={true}
                  legalMoves={[]}
                  selectedSquare={editorSelectedSquare}
                  lastMove={null}
                  isCheck={false}
                  checkSquare={null}
                  onSquareClick={onEditorSquareClick}
                  onSquareRightClick={onEditorSquareRightClick}
                  onPieceDrop={onEditorPieceDrop}
                  disabled={false}
                  arrows={arrows}
                  onArrowsChange={onArrowsChange}
                />
              </BoardErrorBoundary>

              <EditorPieceBank
                color="white"
                label={t('analysis.editor.white_pieces')}
                selectedTool={editorTool}
                onSelectTool={(tool: EditorPieceTool) => onEditorToolChange(tool)}
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 lg:w-80 w-full max-w-[720px] lg:self-start">
            <div className="rounded-card border border-border bg-surface p-3 shadow-raised">
              <h3 className="mb-2 text-sm font-semibold text-text-bright">{t('analysis.editor.tools')}</h3>
              <div className="grid grid-cols-3 gap-2">
                <button type="button"
                  onClick={() => onEditorToolChange('move')}
                  className={`rounded-control border px-3 py-2 text-sm ${editorTool === 'move' ? 'border-primary bg-primary/15 text-primary-light' : 'border-border bg-surface-alt text-text'}`}
                >
                  {t('analysis.editor.move_pieces')}
                </button>
                <button type="button"
                  onClick={() => onEditorToolChange('erase')}
                  className={`rounded-control border px-3 py-2 text-sm ${editorTool === 'erase' ? 'border-primary bg-primary/15 text-primary-light' : 'border-border bg-surface-alt text-text'}`}
                >
                  {t('analysis.editor.erase_square')}
                </button>
                <button type="button"
                  onClick={onEditorUndo}
                  disabled={!canUndo}
                  className="rounded-control border border-border bg-surface-alt px-3 py-2 text-sm text-text disabled:opacity-50"
                >
                  {t('analysis.editor.undo')}
                </button>
              </div>
              <button type="button"
                onClick={() => setImageImportOpen(true)}
                onPointerEnter={() => { preloadOcrModel().catch(() => {}); }}
                onFocus={() => { preloadOcrModel().catch(() => {}); }}
                className="mt-2 w-full rounded-control border border-border bg-surface-alt px-3 py-2 text-sm text-text"
              >
                {t('analysis.editor.import_image')}
              </button>
              <p className="mt-2 text-xs text-text-dim">{t('analysis.editor.right_click_hint')}</p>
            </div>

            <div className="rounded-card border border-border bg-surface p-3 shadow-raised">
              <h3 className="mb-2 text-sm font-semibold text-text-bright">{t('analysis.editor.validation')}</h3>
              {editorPositionStatus.canAnalyze ? (
                <div className="rounded-control border border-success/30 bg-success/10 px-3 py-2 text-sm text-success">
                  {t('analysis.editor.position_legal')}
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="rounded-control border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
                    {t('analysis.editor.position_needs_work')}
                  </div>
                  <ul className="space-y-1 text-sm text-text-dim">
                    {editorPositionStatus.errors.map(errorMessage => (
                      <li key={errorMessage} className="rounded-control border border-border bg-surface-alt px-3 py-2">
                        {getEditorValidationMessage(errorMessage, t)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="rounded-card border border-border bg-surface p-3 shadow-raised">
              <h3 className="mb-2 text-sm font-semibold text-text-bright">{t('analysis.editor.actions')}</h3>
              <div className="grid grid-cols-2 gap-2">
                <button type="button"
                  onClick={() => onViewAsChange(viewAs === 'white' ? 'black' : 'white')}
                  className="rounded-control border border-border bg-surface-alt px-3 py-2 text-sm text-text"
                >
                  {t('analysis.editor.flip_board')}
                </button>
                <button type="button"
                  onClick={() => onEditorBoardChange(createInitialBoard())}
                  className="rounded-control border border-border bg-surface-alt px-3 py-2 text-sm text-text"
                >
                  {t('analysis.editor.reset_board')}
                </button>
                <button type="button"
                  onClick={() => onEditorBoardChange(createEmptyEditorBoard())}
                  className="rounded-control border border-border bg-surface-alt px-3 py-2 text-sm text-text"
                >
                  {t('analysis.editor.clear_board')}
                </button>
                <button type="button"
                  onClick={onAnalyzePosition}
                  disabled={!editorPositionStatus.canAnalyze}
                  className="rounded-control bg-primary px-3 py-2 text-sm font-semibold text-on-action disabled:opacity-60"
                >
                  {t('analysis.editor.analyze_position')}
                </button>
              </div>
            </div>

            <div className="rounded-card border border-border bg-surface p-3 shadow-raised">
              <h3 className="mb-2 text-sm font-semibold text-text-bright">{t('analysis.editor.position')}</h3>
              <EditorFenField
                key={serialized.position}
                position={serialized.position}
                t={t}
                onFenSubmit={onEditorFenSubmit}
              />
              <label className="mt-3 block text-xs text-text-dim">
                {t('analysis.editor.url')}
                <input
                  readOnly
                  aria-label={t('analysis.editor.url')}
                  value={editorUrl}
                  onFocus={(event) => event.currentTarget.select()}
                  className="ui-input mt-1 w-full font-mono text-xs"
                />
              </label>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button type="button" onClick={onCopyPosition} className="rounded-control border border-border bg-surface-alt px-3 py-2 text-sm text-text">
                  {editorCopyFeedback === 'position' ? t('analysis.editor.copied') : t('analysis.editor.copy_position')}
                </button>
                <button type="button" onClick={onCopyLink} className="rounded-control border border-border bg-surface-alt px-3 py-2 text-sm text-text">
                  {editorCopyFeedback === 'link' ? t('analysis.editor.copied') : t('analysis.editor.copy_link')}
                </button>
              </div>
              {editorCopyFeedback === 'failed' && (
                <p className="mt-2 text-xs text-danger">{t('analysis.editor.copy_failed')}</p>
              )}
            </div>

            <AnalysisPgnImport t={t} onImportPgn={onImportPgn} />

            <div className="grid grid-cols-1 gap-2">
              <button type="button"
                onClick={onBackHome}
                className="rounded-control bg-primary px-3 py-2 text-sm font-semibold text-on-action"
              >
                {t('common.back_home')}
              </button>
            </div>
          </div>
        </div>
      </main>
      {imageImportOpen && (
        <BoardImageImportModal
          onClose={() => setImageImportOpen(false)}
          onApply={onEditorFenSubmit}
        />
      )}
    </div>
  );
}
