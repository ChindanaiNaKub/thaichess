import { describe, expect, it, vi } from 'vitest';
import { scrollActiveMoveIntoView } from '../lib/scrollActiveMoveIntoView';

function rect(top: number, bottom: number): DOMRect {
  return {
    x: 0,
    y: top,
    width: 100,
    height: bottom - top,
    top,
    right: 100,
    bottom,
    left: 0,
    toJSON: () => ({}),
  } as DOMRect;
}

describe('scrollActiveMoveIntoView', () => {
  it('centers the active move when it is below the move-list viewport', () => {
    const container = document.createElement('div');
    const activeMove = document.createElement('button');
    activeMove.dataset.analysisActiveMove = 'true';
    container.append(activeMove);
    container.scrollTop = 120;

    vi.spyOn(container, 'getBoundingClientRect').mockReturnValue(rect(100, 300));
    vi.spyOn(activeMove, 'getBoundingClientRect').mockReturnValue(rect(330, 360));

    scrollActiveMoveIntoView(container);

    expect(container.scrollTop).toBe(265);
  });

  it('centers the active move when it is above the move-list viewport', () => {
    const container = document.createElement('div');
    const activeMove = document.createElement('button');
    activeMove.dataset.analysisActiveMove = 'true';
    container.append(activeMove);
    container.scrollTop = 120;

    vi.spyOn(container, 'getBoundingClientRect').mockReturnValue(rect(100, 300));
    vi.spyOn(activeMove, 'getBoundingClientRect').mockReturnValue(rect(70, 90));

    scrollActiveMoveIntoView(container);

    expect(container.scrollTop).toBe(0);
  });

  it('centers the active move even when it is barely visible', () => {
    const container = document.createElement('div');
    const activeMove = document.createElement('button');
    activeMove.dataset.analysisActiveMove = 'true';
    container.append(activeMove);
    container.scrollTop = 120;

    vi.spyOn(container, 'getBoundingClientRect').mockReturnValue(rect(100, 300));
    vi.spyOn(activeMove, 'getBoundingClientRect').mockReturnValue(rect(140, 180));

    scrollActiveMoveIntoView(container);

    expect(container.scrollTop).toBe(80);
  });
});
