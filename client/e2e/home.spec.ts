import { test, expect, type Page } from '@playwright/test';

async function gotoHome(page: Page) {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#main-content')).toBeVisible();
  await expect(page.locator('#main-content').getByRole('button', { name: /play now 5 min/i })).toBeVisible();
  await expect(page.getByRole('heading', { level: 1, name: /play makruk/i })).toBeVisible();
}

test.describe('Homepage', () => {
  test('puts the quick-play CTA and every main way to play above the fold', async ({ page }) => {
    await gotoHome(page);

    await expect(page).toHaveTitle(/Play Makruk Online Free/);

    await expect(page.locator('#home-cta').getByRole('button', { name: /play vs bot/i })).toBeVisible();
    const ways = page.locator('#home-ways');
    await expect(ways.getByRole('button', { name: /play a friend/i })).toBeVisible();
    await expect(ways.getByRole('button', { name: /puzzles/i })).toBeVisible();
    await expect(ways.getByRole('button', { name: /lessons/i })).toBeVisible();
    await expect(page.locator('#main-content').getByRole('button', { name: /play locally/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /more ways to play/i })).toHaveCount(0);
  });

  test('renders the hero board still at first paint, then animates it after idle', async ({ page }) => {
    await gotoHome(page);

    const board = page.getByTestId('home-hero-board');
    await expect(board).toBeVisible();
    await expect(board).toHaveAttribute('aria-hidden', 'true');
    await expect(board.locator('.home-demo-piece')).toHaveCount(32);

    await expect(board).toHaveAttribute('data-animating', 'true', { timeout: 10000 });

    const initial = await board.locator('.home-demo-piece').evaluateAll((nodes) =>
      nodes.map((node) => (node as HTMLElement).style.transform),
    );

    await expect
      .poll(
        async () =>
          board.locator('.home-demo-piece').evaluateAll((nodes) =>
            nodes.map((node) => (node as HTMLElement).style.transform),
          ),
        { timeout: 10000 },
      )
      .not.toEqual(initial);
  });

  test('keeps the hero board static when reduced motion is requested', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await gotoHome(page);

    const board = page.getByTestId('home-hero-board');
    await expect(board).toHaveAttribute('data-animating', 'false');

    const initial = await board.locator('.home-demo-piece').evaluateAll((nodes) =>
      nodes.map((node) => (node as HTMLElement).style.transform),
    );
    await page.waitForTimeout(2500);
    const later = await board.locator('.home-demo-piece').evaluateAll((nodes) =>
      nodes.map((node) => (node as HTMLElement).style.transform),
    );
    expect(later).toEqual(initial);
  });

  test('reveals the private game setup on demand', async ({ page }) => {
    await gotoHome(page);

    const main = page.locator('#main-content');
    const playFriendButton = main.getByRole('button', { name: /play a friend/i });

    await playFriendButton.click();

    await expect(main.getByRole('heading', { name: /play a friend/i })).toBeVisible();
    await expect(main.getByRole('button', { name: /play with a friend/i })).toBeVisible();
    await expect(main.getByText(/^time control$/i)).toBeVisible();
  });

  test('navigates to quick play', async ({ page }) => {
    await gotoHome(page);

    await page.locator('#main-content').getByRole('button', { name: /play now 5 min/i }).click();
    await expect(page).toHaveURL(/\/quick-play/);
    // Autostart may still be on Sending… or already in Finding opponent… once the socket connects.
    await expect(page.getByText(/5\+0\s+blitz/i)).toBeVisible({ timeout: 30000 });
    await expect(
      page.getByRole('button', { name: /sending/i }).or(page.getByRole('button', { name: /cancel/i })),
    ).toBeVisible({ timeout: 30000 });
  });

  test('navigates to puzzle streak', async ({ page }) => {
    await gotoHome(page);

    await page.locator('#home-ways').getByRole('button', { name: /puzzles/i }).click();
    await expect(page).toHaveURL('/puzzles/streak');
    await expect(page.getByRole('heading', { name: /puzzle streak/i })).toBeVisible({ timeout: 30000 });
  });

  test('keeps the puzzles dropdown open while moving to puzzle streak', async ({ page }) => {
    test.skip(!!test.info().project.use.isMobile, 'Desktop hover dropdown only — mobile uses the hamburger menu');
    await gotoHome(page);

    const nav = page.getByRole('navigation');
    await nav.getByRole('button', { name: /^puzzles$/i }).hover();
    await expect(page.getByRole('button', { name: /^random puzzle$/i })).toBeVisible();

    await page.getByRole('button', { name: /^puzzle streak$/i }).click();
    await expect(page).toHaveURL('/puzzles/streak');
    await expect(page.getByRole('heading', { name: /puzzle streak/i })).toBeVisible({ timeout: 30000 });
  });

  test('navigates to local game', async ({ page }) => {
    await gotoHome(page);

    await page.locator('#main-content').getByRole('button', { name: /play locally/i }).click();
    await expect(page).toHaveURL(/\/local/);
    await expect(page.getByTestId('board')).toBeVisible({ timeout: 30000 });
    await expect(page.locator('[data-testid^="board-square-"]')).toHaveCount(64);
  });

  test('navigates to bot game', async ({ page }) => {
    await gotoHome(page);

    await page.locator('#home-cta').getByRole('button', { name: /play vs bot/i }).click();
    await expect(page).toHaveURL('/bot');
    await expect(page.locator('[data-testid="start-game-button"]:visible').first()).toBeVisible({ timeout: 30000 });
  });
});
