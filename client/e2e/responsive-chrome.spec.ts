import { test, expect, type Page } from '@playwright/test';

const LESSON_URL = '/lessons/board-and-battlefield';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem('thaichess-lang', 'en');
  });
});

async function gotoAndWaitForHeader(page: Page, path: string) {
  await page.goto(path, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('header').first()).toBeVisible({ timeout: 30000 });
}

test.describe('mobile menu on short viewports', () => {
  const viewports = [
    { width: 320, height: 568 },
    { width: 568, height: 320 },
    { width: 667, height: 375 },
  ];

  for (const viewport of viewports) {
    test(`menu items are reachable and scrollable at ${viewport.width}x${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await gotoAndWaitForHeader(page, '/');

      const toggle = page.locator('header button[aria-controls="mobile-site-menu"]');
      await expect(toggle).toBeVisible();
      await toggle.click();

      const panel = page.locator('#mobile-site-menu');
      await expect(panel).toBeVisible();
      await expect(toggle).toBeInViewport();

      await panel.getByRole('button', { name: /more tools/i }).click();

      const geometry = await page.evaluate(() => {
        const header = document.querySelector('header') as HTMLElement;
        const menu = document.getElementById('mobile-site-menu') as HTMLElement;
        const headerRect = header.getBoundingClientRect();
        const menuRect = menu.getBoundingClientRect();
        return {
          headerHeight: headerRect.height,
          menuTop: menuRect.top,
          menuHeight: menuRect.height,
          menuBottom: menuRect.bottom,
          viewportHeight: window.innerHeight,
          overflowY: getComputedStyle(menu).overflowY,
          scrollable: menu.scrollHeight > menu.clientHeight,
        };
      });

      expect(geometry.menuTop).toBeGreaterThanOrEqual(geometry.headerHeight - 1);
      expect(geometry.menuHeight).toBeLessThanOrEqual(geometry.viewportHeight - geometry.headerHeight + 1);
      expect(geometry.menuBottom).toBeLessThanOrEqual(geometry.viewportHeight + 1);
      expect(geometry.overflowY).toMatch(/auto|scroll/);
      expect(geometry.scrollable).toBe(true);

      await panel.evaluate((element) => {
        element.scrollTop = element.scrollHeight;
      });

      const signIn = panel.getByRole('button', { name: /sign in/i });
      const language = panel.getByRole('button', { name: /^(th|en)$/i });
      await expect(signIn).toBeInViewport();
      await expect(language).toBeInViewport();

      await signIn.click();
      await expect(page).toHaveURL(/\/login$/);
    });
  }
});

test.describe('header breakpoint and text zoom', () => {
  test('shows the hamburger below md and the desktop nav at md and up', async ({ page }) => {
    await page.setViewportSize({ width: 767, height: 900 });
    await gotoAndWaitForHeader(page, '/');

    const toggle = page.locator('header button[aria-controls="mobile-site-menu"]');
    const nav = page.locator('header nav');

    await expect(toggle).toBeVisible();
    await expect(nav).toBeHidden();

    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(nav).toBeVisible();
    await expect(toggle).toBeHidden();
    await expect(nav.getByRole('button', { name: /^lessons$/i })).toBeVisible();

    await page.setViewportSize({ width: 1023, height: 768 });
    await expect(nav).toBeVisible();
    await expect(toggle).toBeHidden();
  });

  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    test(`header fits without overflow at 200% text size at ${viewport.width}x${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.addInitScript(() => {
        document.addEventListener('DOMContentLoaded', () => {
          document.documentElement.style.fontSize = '32px';
        });
      });
      await gotoAndWaitForHeader(page, LESSON_URL);
      await expect(page.getByTestId('lesson-board-frame')).toBeVisible({ timeout: 30000 });

      const metrics = await page.evaluate((expectedWidth) => {
        const header = document.querySelector('header') as HTMLElement;
        const toggle = header.querySelector<HTMLElement>('button[aria-controls="mobile-site-menu"]');
        const toggleRect = toggle?.getBoundingClientRect();
        const buttons = [...header.querySelectorAll<HTMLElement>('button')].filter((button) => {
          const rect = button.getBoundingClientRect();
          return getComputedStyle(button).display !== 'none' && rect.width > 0;
        });
        const offscreen = buttons.filter((button) => {
          const rect = button.getBoundingClientRect();
          return rect.left < -0.5 || rect.right > expectedWidth + 0.5;
        });
        return {
          docScrollWidth: document.documentElement.scrollWidth,
          headerScrollWidth: header.scrollWidth,
          headerClientWidth: header.clientWidth,
          innerWidth: window.innerWidth,
          rootFont: getComputedStyle(document.documentElement).fontSize,
          toggleVisible: toggle ? getComputedStyle(toggle).display !== 'none' && (toggleRect?.width ?? 0) > 0 : false,
          toggleRect: toggleRect
            ? { left: toggleRect.left, right: toggleRect.right, top: toggleRect.top, bottom: toggleRect.bottom }
            : null,
          offscreenCount: offscreen.length,
        };
      }, viewport.width);

      expect(metrics.rootFont).toBe('32px');
      expect(metrics.docScrollWidth).toBeLessThanOrEqual(viewport.width);
      expect(metrics.innerWidth).toBeLessThanOrEqual(viewport.width);
      expect(metrics.headerScrollWidth).toBeLessThanOrEqual(metrics.headerClientWidth);
      expect(metrics.offscreenCount).toBe(0);
      expect(metrics.toggleVisible).toBe(true);
      expect(metrics.toggleRect).not.toBeNull();
      expect(metrics.toggleRect!.left).toBeGreaterThanOrEqual(0);
      expect(metrics.toggleRect!.right).toBeLessThanOrEqual(viewport.width + 0.5);
      expect(metrics.toggleRect!.top).toBeGreaterThanOrEqual(0);
      expect(metrics.toggleRect!.bottom).toBeLessThanOrEqual(viewport.height + 0.5);
    });
  }
});

test.describe('lesson player board sizing', () => {
  const cases = [
    { width: 390, height: 844, minBoard: 180 },
    { width: 320, height: 568, minBoard: 180 },
    { width: 844, height: 390, minViewportRatio: 0.4 },
    { width: 667, height: 375, minViewportRatio: 0.4 },
  ];

  for (const testCase of cases) {
    const minBoard = testCase.minBoard ?? Math.ceil(testCase.height * (testCase.minViewportRatio ?? 0));
    test(`board stays at least ${minBoard}px at ${testCase.width}x${testCase.height}`, async ({ page }) => {
      await page.setViewportSize({ width: testCase.width, height: testCase.height });
      await gotoAndWaitForHeader(page, LESSON_URL);

      const frame = page.getByTestId('lesson-board-frame');
      await expect(frame).toBeVisible({ timeout: 30000 });
      await expect
        .poll(async () => {
          const box = await frame.boundingBox();
          return box ? Math.round(Math.min(box.width, box.height)) : 0;
        })
        .toBeGreaterThanOrEqual(minBoard);

      const box = await frame.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.width).toBeGreaterThanOrEqual(minBoard);
      expect(box!.height).toBeGreaterThanOrEqual(minBoard);

      const copyOverflow = await page.getByTestId('lesson-copy-panel').evaluate((panel) => {
        const scroller = panel.querySelector('div');
        return scroller ? getComputedStyle(scroller).overflowY : 'missing';
      });
      expect(copyOverflow).not.toMatch(/auto|scroll/);
    });
  }
});

test.describe('bot setup bottom sheet', () => {
  test('sheet stays under half the viewport on a 568x320 landscape phone', async ({ page }) => {
    await page.setViewportSize({ width: 568, height: 320 });
    await gotoAndWaitForHeader(page, '/bot');

    const sheet = page.locator('div.fixed.bottom-0:visible');
    await expect(sheet).toHaveCount(1, { timeout: 30000 });
    const box = await sheet.first().boundingBox();
    expect(box).not.toBeNull();
    expect(box!.height).toBeLessThanOrEqual(320 * 0.5);

    const start = sheet.first().getByTestId('start-game-button');
    await expect(start).toBeVisible();
    await expect(start).toBeInViewport();
  });

  test('uses inline setup with no visible bottom sheet at 768x1024', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await gotoAndWaitForHeader(page, '/bot');

    await expect(page.getByTestId('bot-inline-setup')).toBeVisible({ timeout: 30000 });
    await expect(page.locator('div.fixed.bottom-0:visible')).toHaveCount(0);
    await expect(page.getByTestId('bot-bottom-sheet')).toBeHidden();
  });
});
