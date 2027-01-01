import { test, expect, type Locator, type Page } from '@playwright/test';

interface ViewportSize {
  width: number;
  height: number;
}

interface RouteCase {
  path: string;
  ready: string;
}

const MATRIX_ROUTES: RouteCase[] = [
  { path: '/', ready: 'main h1' },
  { path: '/quick-play', ready: '[data-testid="quick-play-lobby"]' },
  { path: '/puzzles', ready: 'main h1' },
  { path: '/puzzles/streak', ready: '[data-testid="board"]' },
  { path: '/lessons', ready: 'main h1' },
  { path: '/analysis', ready: '[data-testid="analysis-quick-view"]' },
  { path: '/database', ready: 'main h1' },
  { path: '/leaderboard', ready: 'main h1' },
  { path: '/login', ready: 'main h1' },
  { path: '/settings/board-pieces', ready: '[role="tab"]' },
  { path: '/this-page-does-not-exist', ready: 'main h1' },
];

const TAP_ROUTES: RouteCase[] = [
  ...MATRIX_ROUTES,
  { path: '/about', ready: 'main h1' },
  { path: '/what-is-makruk', ready: 'main h1' },
  { path: '/puzzle/9601', ready: '[data-testid="board"]' },
  { path: '/puzzles/daily', ready: '[data-testid="board"]' },
  { path: '/training/coordinate', ready: '[data-testid="board"]' },
  { path: '/local', ready: '[data-testid="board"]' },
  { path: '/bot', ready: '[data-testid="start-game-button"]:visible' },
];

const MATRIX_VIEWPORTS: ViewportSize[] = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 568, height: 320 },
  { width: 667, height: 375 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
];

const LANDSCAPE_PHONES: ViewportSize[] = [
  { width: 568, height: 320 },
  { width: 667, height: 375 },
];

const TABLET_AND_DESKTOP: ViewportSize[] = [
  { width: 768, height: 1024 },
  { width: 1023, height: 768 },
  { width: 1024, height: 768 },
];

const BOARD_ROUTES: RouteCase[] = [
  { path: '/local', ready: '[data-testid="board"]' },
  { path: '/puzzle/9601', ready: '[data-testid="board"]' },
  { path: '/puzzles/streak', ready: '[data-testid="board"]' },
  { path: '/analysis', ready: '[data-testid="board"]' },
  { path: '/training/coordinate', ready: '[data-testid="board"]' },
  { path: '/puzzles/daily', ready: '[data-testid="board"]' },
  { path: '/bot', ready: '[data-testid="board"]' },
];

const TEXT_ZOOM_ROUTES: RouteCase[] = [
  { path: '/', ready: 'main h1' },
  { path: '/quick-play', ready: '[data-testid="quick-play-lobby"]' },
  { path: '/puzzles', ready: 'main h1' },
  { path: '/analysis', ready: '[data-testid="analysis-quick-view"]' },
];

const TEXT_ZOOM_VIEWPORTS: ViewportSize[] = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
];

const LANDSCAPE_FIRST_VIEW_CHECKS: Array<{ route: RouteCase; items: Array<{ selector: string; name: string }> }> = [
  {
    route: { path: '/', ready: 'main h1' },
    items: [
      { selector: 'main h1', name: 'home heading' },
      { selector: '#home-cta button', name: 'home Play CTA' },
    ],
  },
  {
    route: { path: '/quick-play', ready: '[data-testid="quick-play-lobby"]' },
    items: [
      { selector: 'main h1', name: 'quick-play heading' },
      { selector: '.quick-play-primary', name: 'quick-play primary action' },
    ],
  },
  {
    route: { path: '/puzzles/streak', ready: '[data-testid="board"]' },
    items: [{ selector: 'main h1', name: 'streak heading' }],
  },
  {
    route: { path: '/puzzles/daily', ready: '[data-testid="board"]' },
    items: [{ selector: 'main h1', name: 'daily puzzle heading' }],
  },
  {
    route: { path: '/analysis', ready: '[data-testid="analysis-quick-view"]' },
    items: [
      { selector: '.analysis-view-as-row', name: 'analysis side switch' },
      { selector: '.analysis-nav-row', name: 'analysis move controls' },
    ],
  },
];

const KEY_CONTROL_CHECKS: Array<{ route: RouteCase; selector: string }> = [
  { route: { path: '/', ready: 'main h1' }, selector: '#home-cta button' },
  { route: { path: '/', ready: 'main h1' }, selector: '#home-ways button' },
  { route: { path: '/quick-play', ready: '[data-testid="quick-play-lobby"]' }, selector: 'main button, main a[class*="button-"]' },
  { route: { path: '/quick-play', ready: '[data-testid="quick-play-lobby"]' }, selector: '.quick-play-primary' },
  { route: { path: '/puzzles', ready: 'main h1' }, selector: 'main button.ui-tap, main button.ui-btn-secondary' },
  { route: { path: '/puzzles/streak', ready: '[data-testid="board"]' }, selector: 'main button, [data-testid="board"] [role="button"]' },
  { route: { path: '/puzzles/daily', ready: '[data-testid="board"]' }, selector: 'main button, main [role="button"]' },
  { route: { path: '/puzzle/9601', ready: '[data-testid="board"]' }, selector: 'main button, [data-testid="board"] [role="button"]' },
  { route: { path: '/analysis', ready: '[data-testid="analysis-quick-view"]' }, selector: 'main button' },
  { route: { path: '/login', ready: 'main h1' }, selector: 'main button, main a[class*="button-"]' },
  { route: { path: '/settings/board-pieces', ready: '[role="tab"]' }, selector: '[role="tab"]' },
  { route: { path: '/lessons', ready: 'main h1' }, selector: 'main button, header button.ui-tap' },
  { route: { path: '/what-is-makruk', ready: 'main h1' }, selector: 'main a[class*="button-"], main a.ui-tap, main button' },
  { route: { path: '/about', ready: 'main h1' }, selector: 'main a.ui-tap, main a[class*="button-"], main button' },
  { route: { path: '/training/coordinate', ready: '[data-testid="board"]' }, selector: 'main button' },
];

async function settle(page: Page): Promise<void> {
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await page.waitForTimeout(200);
}

async function openRoute(page: Page, route: RouteCase): Promise<void> {
  await page.goto(route.path, { waitUntil: 'domcontentloaded' });
  await expect(page.locator(route.ready).first()).toBeVisible({ timeout: 30000 });
  await settle(page);
}

async function openBoard(page: Page, route: RouteCase): Promise<Locator> {
  if (route.path === '/bot') {
    await page.goto('/bot', { waitUntil: 'domcontentloaded' });
    const start = page.locator('[data-testid="start-game-button"]:visible').first();
    await expect(page.locator('[data-testid="start-game-button"]:visible, [data-testid="board"]').first()).toBeVisible({ timeout: 30000 });
    if (await start.isVisible()) await start.click();
  } else {
    await page.goto(route.path, { waitUntil: 'domcontentloaded' });
  }
  const board = page.locator('[data-testid="board"]').first();
  await expect(board).toBeVisible({ timeout: 30000 });
  await settle(page);
  return board;
}

function scanViewportOverflow() {
  const viewportWidth = window.innerWidth;
  const isHidden = (element: Element): boolean => {
    let node: Element | null = element;
    while (node && node !== document.documentElement) {
      const style = getComputedStyle(node);
      if (style.opacity === '0' || style.visibility === 'hidden') return true;
      node = node.parentElement;
    }
    return false;
  };
  const isClippedHorizontally = (element: Element): boolean => {
    let node = element.parentElement;
    while (node && node !== document.documentElement) {
      const style = getComputedStyle(node);
      if (/(hidden|clip|auto|scroll)/.test(style.overflowX)) return true;
      node = node.parentElement;
    }
    return false;
  };
  const offenders: string[] = [];
  for (const element of Array.from(document.querySelectorAll('body *'))) {
    if (element.closest('svg') || element.tagName.toLowerCase() === 'svg') continue;
    if (element.closest('.sr-only') || element.closest('[class*="tsqd"]')) continue;
    if (isHidden(element) || isClippedHorizontally(element)) continue;
    const rect = element.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) continue;
    if (rect.right > viewportWidth + 1 || rect.left < -1) {
      const label = String(element.className).slice(0, 40);
      offenders.push(`${element.tagName.toLowerCase()}.${label} [${Math.round(rect.left)}, ${Math.round(rect.right)}]`);
    }
  }
  return {
    documentOverflow: document.documentElement.scrollWidth - viewportWidth,
    offenders: offenders.slice(0, 5),
  };
}

function scanTapTargets() {
  const selector = 'button, [role="button"], [role="tab"], a[class*="ui-btn"], a[class*="button-"]';
  const isHidden = (element: Element): boolean => {
    let node: Element | null = element;
    while (node && node !== document.documentElement) {
      const style = getComputedStyle(node);
      if (style.opacity === '0' || style.visibility === 'hidden') return true;
      node = node.parentElement;
    }
    return false;
  };
  const tiny: string[] = [];
  for (const element of Array.from(document.querySelectorAll(selector))) {
    if (element.closest('svg') || element.closest('.sr-only') || element.closest('[class*="tsqd"]')) continue;
    if (isHidden(element)) continue;
    const rect = element.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) continue;
    if (rect.width < 23.5 || rect.height < 23.5) {
      const label = (element.getAttribute('aria-label') ?? element.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 32);
      tiny.push(`${element.tagName.toLowerCase()} "${label}" ${Math.round(rect.width)}x${Math.round(rect.height)}`);
    }
  }
  return tiny.slice(0, 8);
}

function measureControlHeights(selector: string) {
  const heights: number[] = [];
  for (const element of Array.from(document.querySelectorAll(selector))) {
    if (element.closest('svg') || element.closest('.sr-only')) continue;
    const style = getComputedStyle(element);
    if (style.display === 'none' || style.visibility === 'hidden') continue;
    const rect = element.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) continue;
    heights.push(Math.round(rect.height));
  }
  return heights;
}

function scanZoomClipping(rootSelector: string) {
  const viewportWidth = window.innerWidth;
  const root = document.querySelector(rootSelector);
  if (!root) return [`missing ${rootSelector}`];
  const clipped: string[] = [];
  for (const element of Array.from(root.querySelectorAll('h1, h2, h3, p, a, button, li'))) {
    if (element.classList.contains('sr-only')) continue;
    const style = getComputedStyle(element);
    if (style.display === 'none' || style.visibility === 'hidden') continue;
    const rect = element.getBoundingClientRect();
    if (rect.width <= 1 || rect.height <= 1) continue;
    const overflowsClip = element.scrollWidth > element.clientWidth + 1 && /(hidden|clip)/.test(style.overflowX);
    if (rect.right > viewportWidth + 1 || rect.left < -1 || overflowsClip) {
      const label = (element.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 32);
      clipped.push(`${element.tagName.toLowerCase()} "${label}" [${Math.round(rect.left)}, ${Math.round(rect.right)}]`);
    }
  }
  return clipped.slice(0, 6);
}

function scanAppearanceComposition() {
  const galleries = Array.from(document.querySelectorAll('main div.grid')).filter((grid) => grid.querySelector(':scope > button[aria-pressed]'));
  const gallery = galleries.sort((a, b) => b.children.length - a.children.length)[0];
  if (!gallery) return null;
  const cards = Array.from(gallery.children).map((child) => child.getBoundingClientRect());
  const firstRow = cards.filter((rect) => Math.abs(rect.top - cards[0].top) < 2).length;
  const aside = document.querySelector('main aside')?.getBoundingClientRect() ?? null;
  return {
    cardCount: cards.length,
    firstRow,
    asideLeft: aside ? Math.round(aside.left) : null,
    pageHeight: document.documentElement.scrollHeight,
  };
}

test.describe('Responsive layout guard', () => {
  test.skip(({ isMobile }) => Boolean(isMobile), 'Viewports are set explicitly per test; run once in the desktop chromium project');

  test.describe('no horizontal overflow', () => {
    for (const route of MATRIX_ROUTES) {
      test(`${route.path} stays inside the viewport at every breakpoint`, async ({ page }) => {
        for (const viewport of MATRIX_VIEWPORTS) {
          await page.setViewportSize(viewport);
          await page.goto(route.path, { waitUntil: 'domcontentloaded' });
          await expect(page.locator(route.ready).first()).toBeVisible({ timeout: 30000 });
          await settle(page);
          const result = await page.evaluate(scanViewportOverflow);
          const label = `${route.path} at ${viewport.width}x${viewport.height}`;
          expect(result.documentOverflow, `${label} scrolls sideways`).toBeLessThanOrEqual(0);
          expect(result.offenders, `${label} has elements past the viewport`).toEqual([]);
        }
      });
    }
  });

  test.describe('board sizing', () => {
    for (const route of BOARD_ROUTES) {
      test(`${route.path} board fits the first viewport in short landscape`, async ({ page }) => {
        for (const viewport of LANDSCAPE_PHONES) {
          await page.setViewportSize(viewport);
          const board = await openBoard(page, route);
          const box = await board.boundingBox();
          const label = `${route.path} board at ${viewport.width}x${viewport.height}`;
          expect(box, label).not.toBeNull();
          if (!box) continue;
          expect(Math.abs(box.width - box.height), `${label} is square`).toBeLessThanOrEqual(2);
          expect(box.width, `${label} is large enough to play`).toBeGreaterThanOrEqual(100);
          expect(box.height, `${label} leaves room for the header`).toBeLessThanOrEqual(viewport.height - 64);
          expect(box.y + box.height, `${label} stays in the first viewport`).toBeLessThanOrEqual(viewport.height + 1);
          expect(box.y, `${label} starts inside the viewport`).toBeGreaterThanOrEqual(0);
        }
      });

      test(`${route.path} board keeps a readable size from tablet to desktop`, async ({ page }) => {
        const widths: number[] = [];
        for (const viewport of TABLET_AND_DESKTOP) {
          await page.setViewportSize(viewport);
          const board = await openBoard(page, route);
          const box = await board.boundingBox();
          const label = `${route.path} board at ${viewport.width}x${viewport.height}`;
          expect(box, label).not.toBeNull();
          if (!box) continue;
          expect(box.width, `${label} width`).toBeGreaterThanOrEqual(200);
          expect(box.width, `${label} width`).toBeLessThanOrEqual(640);
          widths.push(box.width);
        }
        expect(widths[2], `${route.path} board does not shrink when the lg tier starts`).toBeGreaterThanOrEqual(widths[1] * 0.85);
      });
    }

    test('keeps headings and key controls above the fold in short landscape', async ({ page }) => {
      for (const viewport of LANDSCAPE_PHONES) {
        await page.setViewportSize(viewport);
        for (const check of LANDSCAPE_FIRST_VIEW_CHECKS) {
          await openRoute(page, check.route);
          for (const item of check.items) {
            const box = await page.locator(item.selector).first().boundingBox();
            const label = `${item.name} at ${viewport.width}x${viewport.height}`;
            expect(box, label).not.toBeNull();
            if (!box) continue;
            expect(box.y, `${label} starts inside the viewport`).toBeGreaterThanOrEqual(0);
            expect(box.y + box.height, `${label} sits above the fold`).toBeLessThanOrEqual(viewport.height + 1);
          }
        }
        for (const route of [
          { path: '/puzzle/9601', ready: '[data-testid="board"]' },
          { path: '/puzzles/streak', ready: '[data-testid="board"]' },
        ]) {
          await openRoute(page, route);
          const hint = page.getByRole('button', { name: /^hint$/i }).locator('visible=true').first();
          const box = await hint.boundingBox();
          const label = `Hint on ${route.path} at ${viewport.width}x${viewport.height}`;
          expect(box, label).not.toBeNull();
          if (!box) continue;
          expect(box.y + box.height, `${label} sits above the fold`).toBeLessThanOrEqual(viewport.height + 1);
        }
      }
    });
  });

  test.describe('touch targets and press feedback', () => {
    for (const route of TAP_ROUTES) {
      test(`${route.path} has no visible control under 24px on phones`, async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await openRoute(page, route);
        const tiny = await page.evaluate(scanTapTargets);
        expect(tiny, `${route.path} has controls smaller than 24x24 CSS px`).toEqual([]);
      });
    }

    test('keeps key touch controls at least 44px tall on phones', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      for (const check of KEY_CONTROL_CHECKS) {
        await openRoute(page, check.route);
        const heights = await page.evaluate(measureControlHeights, check.selector);
        expect(heights.length, `${check.route.path} has no visible controls for ${check.selector}`).toBeGreaterThan(0);
        for (const height of heights) {
          expect(height, `${check.selector} on ${check.route.path} is ${height}px tall`).toBeGreaterThanOrEqual(44);
        }
      }
    });

    test('shrinks shared buttons and choice chips while pressed', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await openRoute(page, { path: '/puzzles', ready: 'main h1' });
      const button = page.locator('main button.ui-btn-secondary:visible').first();
      await button.scrollIntoViewIfNeeded();
      const buttonBox = await button.boundingBox();
      expect(buttonBox).not.toBeNull();
      if (!buttonBox) return;
      await page.mouse.move(buttonBox.x + buttonBox.width / 2, buttonBox.y + buttonBox.height / 2);
      await page.mouse.down();
      await page.waitForTimeout(200);
      expect(await button.evaluate((element) => getComputedStyle(element).transform)).toBe('matrix(0.97, 0, 0, 0.97, 0, 0)');
      await page.mouse.up();
      await page.waitForTimeout(200);
      expect(await button.evaluate((element) => getComputedStyle(element).transform)).toBe('none');

      await openRoute(page, { path: '/bot', ready: '[data-testid="start-game-button"]:visible' });
      const choice = page.locator('button.ui-choice:visible').first();
      const choiceBox = await choice.boundingBox();
      expect(choiceBox).not.toBeNull();
      if (!choiceBox) return;
      await page.mouse.move(choiceBox.x + choiceBox.width / 2, choiceBox.y + choiceBox.height / 2);
      await page.mouse.down();
      await page.waitForTimeout(200);
      expect(await choice.evaluate((element) => getComputedStyle(element).transform)).toBe('matrix(0.97, 0, 0, 0.97, 0, 0)');
      await page.mouse.up();
    });
  });

  test.describe('text zoom', () => {
    for (const route of TEXT_ZOOM_ROUTES) {
      test(`${route.path} reflows at 200% text zoom without sideways scroll or clipped copy`, async ({ page }) => {
        for (const viewport of TEXT_ZOOM_VIEWPORTS) {
          await page.setViewportSize(viewport);
          await page.goto(route.path, { waitUntil: 'domcontentloaded' });
          await expect(page.locator(route.ready).first()).toBeVisible({ timeout: 30000 });
          await page.addStyleTag({ content: 'html { font-size: 32px !important; }' });
          await page.waitForTimeout(250);
          const label = `${route.path} at ${viewport.width}x${viewport.height} with 32px root text`;
          const documentOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
          expect(documentOverflow, `${label} scrolls sideways`).toBeLessThanOrEqual(0);
          if (route.path === '/') {
            await page.evaluate(() => document.querySelector('.home-learn')?.scrollIntoView({ block: 'start' }));
            await page.waitForTimeout(300);
            const heroClipping = await page.evaluate(scanZoomClipping, '.home-hero-copy');
            expect(heroClipping, `${label} clips hero text`).toEqual([]);
            const learnClipping = await page.evaluate(scanZoomClipping, '.home-learn');
            expect(learnClipping, `${label} clips learn text`).toEqual([]);
          }
        }
      });
    }
  });

  test.describe('desktop composition', () => {
    test('keeps home ways cards and appearance settings composed on desktop', async ({ page }) => {
      await page.setViewportSize({ width: 1024, height: 768 });
      await openRoute(page, { path: '/', ready: 'main h1' });
      const ways = await page.locator('#home-ways button').evaluateAll((buttons) =>
        buttons.map((button) => {
          const rect = button.getBoundingClientRect();
          return { width: rect.width, height: rect.height, right: rect.right };
        }),
      );
      expect(ways).toHaveLength(3);
      for (const card of ways) {
        expect(card.width, 'home ways card width at 1024x768').toBeGreaterThanOrEqual(200);
        expect(card.height, 'home ways card height at 1024x768').toBeLessThanOrEqual(120);
        expect(card.right, 'home ways card stays inside the viewport').toBeLessThanOrEqual(1024);
      }

      for (const viewport of [{ width: 1024, height: 768 }, { width: 1180, height: 900 }, { width: 1279, height: 800 }]) {
        await page.setViewportSize(viewport);
        await openRoute(page, { path: '/settings/board-pieces', ready: '[role="tab"]' });
        const layout = await page.evaluate(scanAppearanceComposition);
        const label = `appearance at ${viewport.width}x${viewport.height}`;
        expect(layout, label).not.toBeNull();
        if (!layout) continue;
        expect(layout.cardCount, `${label} renders the piece gallery`).toBeGreaterThan(2);
        expect(layout.firstRow, `${label} shows two piece cards per row`).toBe(2);
        expect(layout.pageHeight, `${label} page height`).toBeLessThan(4000);
        expect(layout.asideLeft, `${label} preview sits beside the gallery`).toBeGreaterThan(viewport.width / 2);
      }

      await page.setViewportSize({ width: 1280, height: 800 });
      await openRoute(page, { path: '/settings/board-pieces', ready: '[role="tab"]' });
      const wide = await page.evaluate(scanAppearanceComposition);
      expect(wide, 'appearance at 1280x800').not.toBeNull();
      if (wide) {
        expect(wide.firstRow, 'appearance at 1280x800 shows three piece cards per row').toBe(3);
      }
    });
  });
});
