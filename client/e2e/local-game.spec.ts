import { test, expect } from '@playwright/test';

async function gotoLocalGame(page: import('@playwright/test').Page) {
  await page.goto('/local', { waitUntil: 'domcontentloaded' });
  await expect(page.getByTestId('board')).toBeVisible({ timeout: 30000 });
}

test.describe('Local Game', () => {
  test('renders the initial board and pieces', async ({ page }) => {
    await gotoLocalGame(page);

    await expect(page.locator('[data-testid^="board-square-"]')).toHaveCount(64);
    await expect(page.locator('[data-testid^="board-piece-"]')).toHaveCount(32);
  });

  test('supports selecting, previewing, moving, and highlighting a move', async ({ page }) => {
    await gotoLocalGame(page);

    const sourceSquare = page.getByTestId('board-square-2-4');
    const destinationSquare = page.getByTestId('board-square-3-4');

    await sourceSquare.click();
    await expect(sourceSquare).toHaveClass(/board-square-selected/);
    await expect(destinationSquare.locator('.legal-dot')).toHaveCount(1);

    await destinationSquare.click();

    await expect(page.getByTestId('board-piece-3-4')).toBeVisible();
    await expect(page.locator('[data-testid^="board-piece-"]')).toHaveCount(32);
    await expect(sourceSquare).toHaveClass(/board-square-lastmove/);
    await expect(destinationSquare).toHaveClass(/board-square-lastmove/);
  });

  test('ends the game as a draw when both sides repeat the same moves three times', async ({ page }) => {
    await gotoLocalGame(page);

    const shuffle = [
      { from: 'board-square-0-1', to: 'board-square-1-3', piece: 'board-piece-1-3' },
      { from: 'board-square-7-1', to: 'board-square-6-3', piece: 'board-piece-6-3' },
      { from: 'board-square-1-3', to: 'board-square-0-1', piece: 'board-piece-0-1' },
      { from: 'board-square-6-3', to: 'board-square-7-1', piece: 'board-piece-7-1' },
    ];

    for (let ply = 0; ply < 7; ply += 1) {
      const move = shuffle[ply % shuffle.length];
      await page.getByTestId(move.from).click();
      await page.getByTestId(move.to).click();
      await expect(page.getByTestId(move.piece)).toBeVisible();
    }

    await expect(page.getByTestId('game-over-modal')).toHaveCount(0);

    const lastMove = shuffle[shuffle.length - 1];
    await page.getByTestId(lastMove.from).click();
    await page.getByTestId(lastMove.to).click();

    await expect(page.getByTestId('game-over-modal')).toBeVisible({ timeout: 10000 });
  });

  test('keeps the page anchored while move history auto-scrolls on tablet layouts', async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width: 820, height: 1180 });
    await gotoLocalGame(page);

    const initialScrollY = await page.evaluate(() => window.scrollY);
    const initialBoardTop = await page.getByTestId('board').evaluate((element) => element.getBoundingClientRect().top);

    // Each position must be unique: threefold repetition ends a Makruk game as a draw.
    const progressingMoves = [
      { from: 'board-square-2-0', to: 'board-square-3-0', piece: 'board-piece-3-0' },
      { from: 'board-square-5-7', to: 'board-square-4-7', piece: 'board-piece-4-7' },
      { from: 'board-square-2-1', to: 'board-square-3-1', piece: 'board-piece-3-1' },
      { from: 'board-square-5-6', to: 'board-square-4-6', piece: 'board-piece-4-6' },
      { from: 'board-square-2-2', to: 'board-square-3-2', piece: 'board-piece-3-2' },
      { from: 'board-square-5-5', to: 'board-square-4-5', piece: 'board-piece-4-5' },
      { from: 'board-square-2-3', to: 'board-square-3-3', piece: 'board-piece-3-3' },
      { from: 'board-square-5-4', to: 'board-square-4-4', piece: 'board-piece-4-4' },
      { from: 'board-square-2-4', to: 'board-square-3-4', piece: 'board-piece-3-4' },
      { from: 'board-square-5-3', to: 'board-square-4-3', piece: 'board-piece-4-3' },
      { from: 'board-square-2-5', to: 'board-square-3-5', piece: 'board-piece-3-5' },
      { from: 'board-square-5-2', to: 'board-square-4-2', piece: 'board-piece-4-2' },
      { from: 'board-square-2-6', to: 'board-square-3-6', piece: 'board-piece-3-6' },
      { from: 'board-square-5-1', to: 'board-square-4-1', piece: 'board-piece-4-1' },
      { from: 'board-square-2-7', to: 'board-square-3-7', piece: 'board-piece-3-7' },
      { from: 'board-square-5-0', to: 'board-square-4-0', piece: 'board-piece-4-0' },
      { from: 'board-square-0-3', to: 'board-square-1-3', piece: 'board-piece-1-3' },
      { from: 'board-square-7-4', to: 'board-square-6-4', piece: 'board-piece-6-4' },
      { from: 'board-square-1-3', to: 'board-square-1-2', piece: 'board-piece-1-2' },
      { from: 'board-square-6-4', to: 'board-square-6-3', piece: 'board-piece-6-3' },
      { from: 'board-square-1-2', to: 'board-square-2-2', piece: 'board-piece-2-2' },
      { from: 'board-square-6-3', to: 'board-square-5-3', piece: 'board-piece-5-3' },
      { from: 'board-square-2-2', to: 'board-square-2-1', piece: 'board-piece-2-1' },
      { from: 'board-square-5-3', to: 'board-square-5-2', piece: 'board-piece-5-2' },
    ];

    for (const move of progressingMoves) {
      const fromSquare = page.getByTestId(move.from);
      const toSquare = page.getByTestId(move.to);

      await fromSquare.click();
      await expect(fromSquare).toHaveClass(/board-square-selected/);
      await expect(toSquare.locator('.legal-dot, .legal-capture')).toHaveCount(1);
      await toSquare.click();
      await expect(page.getByTestId(move.piece)).toBeVisible();
      await expect(fromSquare).not.toHaveClass(/board-square-selected/);
    }

    const scrollY = await page.evaluate(() => window.scrollY);
    const boardTop = await page.getByTestId('board').evaluate((element) => element.getBoundingClientRect().top);

    expect(scrollY).toBeLessThan(initialScrollY + 40);
    expect(Math.abs(boardTop - initialBoardTop)).toBeLessThan(40);
  });
});
