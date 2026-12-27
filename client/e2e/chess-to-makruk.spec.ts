import { test, expect } from '@playwright/test';

test.describe('Chess to Makruk guide', () => {
  test('walks a chess player through the changed pieces and ends at the play buttons', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('thaichess-lang', 'en'));
    await page.goto('/chess-to-makruk', { waitUntil: 'domcontentloaded' });

    await expect(page.getByRole('heading', { name: 'From chess to Thai chess' })).toBeVisible();
    await page.getByRole('button', { name: 'Next step' }).click();

    await expect(page.getByRole('heading', { name: 'Your queen is a Met.' })).toBeVisible();
    await page.getByTestId('board-square-3-3').click();
    await page.getByTestId('board-square-2-2').click();
    await expect(page.getByText(/That is a Met move/)).toBeVisible();

    await page.getByRole('button', { name: 'Next step' }).click();
    await expect(page.getByRole('heading', { name: 'Your bishop is a Khon.' })).toBeVisible();
    await page.getByTestId('board-square-3-4').click();
    await page.getByTestId('board-square-4-4').click();
    await expect(page.getByText(/The Khon captured straight forward/)).toBeVisible();

    await page.getByRole('button', { name: 'Next step' }).click();
    await expect(page.getByRole('heading', { name: 'Pawns start on rank 3 and promote on rank 6.' })).toBeVisible();
    await page.getByTestId('board-square-4-3').click();
    await page.getByTestId('board-square-5-3').click();
    await expect(page.getByText(/The pawn is now a Bia Ngai/)).toBeVisible();

    await page.getByRole('button', { name: 'Next step' }).click();
    await page.getByRole('button', { name: 'Castling' }).click();
    await page.getByRole('button', { name: 'En passant' }).click();
    await page.getByRole('button', { name: 'Double-square first pawn move' }).click();
    await page.getByRole('button', { name: 'Check answer' }).click();
    await expect(page.getByText(/No castling, no en passant/)).toBeVisible();

    await page.getByRole('button', { name: 'Next step' }).click();
    await expect(page.getByRole('heading', { name: 'The endgame counting rule.' })).toBeVisible();
    await page.getByRole('button', { name: 'Start 16-move countdown' }).click();
    await expect(page.getByText('16 moves left')).toBeVisible();

    await page.getByRole('button', { name: 'Next step' }).click();
    await expect(page.getByRole('heading', { name: 'You are ready to play Makruk.' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Play vs bot' })).toBeVisible();
  });
});
