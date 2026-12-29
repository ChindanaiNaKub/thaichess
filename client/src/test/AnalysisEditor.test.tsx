import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createInitialBoard } from '@shared/engine';
import {
  createEmptyEditorBoard,
  getEditorAnalysisSnapshotKey,
  getEditorPositionStatus,
  getEditorValidationMessage,
  parseEditorFen,
} from '../components/AnalysisEditorLogic';
import { EditorPieceBank } from '../components/AnalysisEditorTools';
import { I18nProvider } from '../lib/i18n';

vi.mock('../components/PieceSVG', () => ({
  default: ({ type, color }: { type: string; color: string }) => (
    <span data-testid={`piece-${type}-${color}`} />
  ),
}));

describe('Analysis editor helpers', () => {
  it('renders PyChess-style piece banks around the editable board', async () => {
    render(
      <I18nProvider>
        <EditorPieceBank color="black" selectedTool="move" onSelectTool={vi.fn()} />
        <EditorPieceBank color="white" selectedTool="move" onSelectTool={vi.fn()} />
      </I18nProvider>,
    );

    const blackBank = await screen.findByRole('group', { name: 'Black pieces' });
    const whiteBank = screen.getByRole('group', { name: 'White pieces' });

    expect(await within(blackBank).findByRole('button', { name: 'Black Khun (King)' })).toBeInTheDocument();
    expect(within(blackBank).getByRole('button', { name: 'Black Bia Ngai (Promoted)' })).toBeInTheDocument();
    expect(within(whiteBank).getByRole('button', { name: 'White Khun (King)' })).toBeInTheDocument();
    expect(within(whiteBank).getByRole('button', { name: 'White Bia Ngai (Promoted)' })).toBeInTheDocument();
  });

  it('shows validation errors and prevents analysis for unfinished positions', async () => {
    const status = getEditorPositionStatus(createEmptyEditorBoard());

    expect(status.canAnalyze).toBe(false);
    expect(status.errors).toContain('white must have exactly one king.');
    expect(status.errors).toContain('black must have exactly one king.');
  });

  it('marks the starting position as legal for analysis', async () => {
    const status = getEditorPositionStatus(createInitialBoard());

    expect(status.canAnalyze).toBe(true);
    expect(status.errors).toEqual([]);
  });

  it('maps shared validation errors to localizable editor copy', () => {
    const t = vi.fn((key: string, params?: Record<string, string | number>) => `${key}:${JSON.stringify(params ?? {})}`);

    const message = getEditorValidationMessage('white must have exactly one king.', t);

    expect(message).toBe('analysis.editor.validation.one_king:{"color":"common.white:{}"}');
  });

  it('parses pasted FEN text through the shared position deserializer', () => {
    const snapshot = parseEditorFen('4k3/8/8/8/8/8/8/4K3 w');

    expect(snapshot?.turn).toBe('white');
    expect(snapshot?.board[0][4]).toEqual({ type: 'K', color: 'white' });
    expect(snapshot?.board[7][4]).toEqual({ type: 'K', color: 'black' });
    expect(parseEditorFen('not a position')).toBeNull();
  });

  it('keys engine analysis results to the exact edited snapshot', () => {
    const board = createInitialBoard();
    const firstKey = getEditorAnalysisSnapshotKey({ board, turn: 'white', counting: null });

    board[2][0] = null;
    const secondKey = getEditorAnalysisSnapshotKey({ board, turn: 'white', counting: null });

    expect(secondKey).not.toBe(firstKey);
  });
});
