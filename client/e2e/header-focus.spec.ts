import { test, expect } from '@playwright/test';

test.describe('Header navigation focus', () => {
  test('moves focus to the new page heading after header navigation', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('header')).toBeVisible({ timeout: 30000 });

    const lessons = page.getByRole('button', { name: 'Lessons', exact: true });
    if (!(await lessons.first().isVisible().catch(() => false))) {
      await page.locator('header button[aria-controls="mobile-site-menu"]').click();
    }
    await lessons.locator('visible=true').first().click();
    await expect(page).toHaveURL(/\/lessons/);

    const heading = page.locator('h1').first();
    await expect(heading).toBeVisible({ timeout: 15000 });
    await expect(heading).toBeFocused();
  });
});
