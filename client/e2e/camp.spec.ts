import { test, expect } from '@playwright/test';

test.describe('AI Camp manager loop', () => {
  test('founds a camp, tracks site points and plays a daily bout', async ({ page }) => {
    test.setTimeout(180_000);

    await page.goto('/camp', { waitUntil: 'domcontentloaded' });
    const nameInput = page.getByLabel('Camp name');
    await expect(nameInput).toBeVisible({ timeout: 30000 });
    await nameInput.fill('E2E Elephants');
    await page.getByRole('button', { name: /found camp/i }).click();

    await expect(page.getByRole('heading', { name: 'E2E Elephants' })).toBeVisible({ timeout: 30000 });
    await expect(page.getByText('Site points: 40').first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Weekly league' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Back fixture' }).first()).toBeVisible();
    await expect(page.getByText('Training & specializations')).toBeVisible();

    await page.getByRole('button', { name: 'Play daily bout' }).click();
    await expect(page.getByRole('button', { name: 'Play daily bout' })).toHaveCount(0, { timeout: 90000 });
    await expect(page.getByText(/Site points: (4[6-9]|5\d)/).first()).toBeVisible({ timeout: 30000 });
  });
});
