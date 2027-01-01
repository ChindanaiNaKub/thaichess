const ACTIVE_MOVE_SELECTOR = '[data-analysis-active-move="true"]';

export function scrollActiveMoveIntoView(container: HTMLElement): void {
  const activeMove = container.querySelector<HTMLElement>(ACTIVE_MOVE_SELECTOR);
  if (!activeMove) return;

  const activeRect = activeMove.getBoundingClientRect();
  const containerRect = container.getBoundingClientRect();

  const activeCenter = activeRect.top + activeRect.height / 2;
  const containerCenter = containerRect.top + containerRect.height / 2;
  const scrollDelta = activeCenter - containerCenter;

  container.scrollTop = Math.max(0, container.scrollTop + scrollDelta);
}
