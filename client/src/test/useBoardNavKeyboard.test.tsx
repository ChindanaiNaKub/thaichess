import { describe, expect, it, vi } from 'vitest';
import { fireEvent, renderHook } from '@testing-library/react';
import { useBoardNavKeyboard } from '../hooks/useBoardNavKeyboard';

function handlers() {
  return {
    onBack: vi.fn(),
    onForward: vi.fn(),
    onStart: vi.fn(),
    onEnd: vi.fn(),
  };
}

describe('useBoardNavKeyboard', () => {
  it('maps arrow and Home/End keys to board navigation actions', () => {
    const h = handlers();
    renderHook(() => useBoardNavKeyboard({ enabled: true, handlers: h }));

    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    fireEvent.keyDown(window, { key: 'ArrowDown' });
    fireEvent.keyDown(window, { key: 'Home' });
    fireEvent.keyDown(window, { key: 'End' });
    fireEvent.keyDown(window, { key: 'a' });

    expect(h.onBack).toHaveBeenCalledTimes(1);
    expect(h.onForward).toHaveBeenCalledTimes(1);
    expect(h.onStart).toHaveBeenCalledTimes(1);
    expect(h.onEnd).toHaveBeenCalledTimes(1);
  });

  it('does not attach a listener when disabled', () => {
    const h = handlers();
    renderHook(() => useBoardNavKeyboard({ enabled: false, handlers: h }));
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(h.onBack).not.toHaveBeenCalled();
  });

  it('skips editable targets and modified chords when configured', () => {
    const h = handlers();
    renderHook(() => useBoardNavKeyboard({
      enabled: true,
      handlers: h,
      skipEditable: true,
      skipModified: true,
    }));

    const input = document.createElement('input');
    document.body.appendChild(input);
    fireEvent.keyDown(input, { key: 'ArrowLeft' });
    fireEvent.keyDown(window, { key: 'ArrowLeft', ctrlKey: true });

    expect(h.onBack).not.toHaveBeenCalled();
    input.remove();
  });
});
