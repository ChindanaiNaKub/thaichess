import { test, expect } from '@playwright/test';

async function gotoLocalGame(page: import('@playwright/test').Page) {
  await page.goto('/local', { waitUntil: 'domcontentloaded' });
  await expect(page.getByTestId('board')).toBeVisible({ timeout: 30000 });
}

test.describe('Board keyboard model', () => {
  test('tabs into the board, moves the cursor with arrows, and plays a move with Enter', async ({ page }) => {
    await gotoLocalGame(page);

    const board = page.getByTestId('board');
    await expect(board).toHaveAttribute('tabindex', '0');

    await page.keyboard.press('Tab');
    for (let i = 0; i < 80; i += 1) {
      const focused = await board.evaluate((element) => element === document.activeElement);
      if (focused) break;
      await page.keyboard.press('Tab');
    }
    await expect(board).toBeFocused();

    // The board is a single tab stop: Tab leaves it and Shift+Tab returns to it.
    await page.keyboard.press('Tab');
    await expect(board).not.toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(board).toBeFocused();

    const activeSquare = () => board.getAttribute('aria-activedescendant');
    expect(await activeSquare()).toMatch(/-square-0-4$/);

    await page.keyboard.press('ArrowUp');
    expect(await activeSquare()).toMatch(/-square-1-4$/);
    await page.keyboard.press('ArrowUp');
    expect(await activeSquare()).toMatch(/-square-2-4$/);

    await page.keyboard.press('Enter');
    const source = page.getByTestId('board-square-2-4');
    await expect(source).toHaveClass(/board-square-selected/);

    await page.keyboard.press('ArrowUp');
    expect(await activeSquare()).toMatch(/-square-3-4$/);
    await expect(page.getByTestId('board-square-3-4').locator('.legal-dot')).toHaveCount(1);

    await page.keyboard.press('Enter');
    await expect(page.getByTestId('board-piece-3-4')).toBeVisible();
    await expect(page.getByTestId('board-square-3-4')).toHaveClass(/board-square-lastmove/);
    await expect(page.getByTestId('board-announcer')).toContainText(/e3 .* e4/i);
  });
});
