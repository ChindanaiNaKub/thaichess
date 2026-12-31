import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import MobileBottomSheet from '../components/MobileBottomSheet';

vi.mock('../components/PieceSVG', () => ({
  default: ({ color }: { color: string }) => <span data-testid={`piece-${color}`} />,
}));

const t = (key: string) => ({
  'bot.play_as': 'Play as',
  'common.white': 'White',
  'bot.random': 'Random',
  'common.black': 'Black',
  'bot.start': 'Start Game',
}[key] ?? key);

describe('MobileBottomSheet', () => {
  it('caps its height and pads for the bottom safe area', () => {
    render(<MobileBottomSheet sideChoice="white" onSideChange={vi.fn()} onPlay={vi.fn()} t={t} />);

    const sheet = screen.getByTestId('bot-bottom-sheet');
    expect(sheet.className).toContain('fixed bottom-0');

    const panel = sheet.firstElementChild as HTMLElement;
    expect(panel.className).toContain('max-h-[70dvh]');
    expect(panel.className).toContain('overflow-y-auto');
    expect(panel.className).toContain('pb-[max(1rem,env(safe-area-inset-bottom))]');
    expect(panel.className).toContain('[@media(max-height:520px)]:px-4');
    expect(panel.className).toContain('[@media(max-height:520px)]:pt-2');
  });

  it('selects a side and starts the game', () => {
    const onSideChange = vi.fn();
    const onPlay = vi.fn();
    render(<MobileBottomSheet sideChoice="white" onSideChange={onSideChange} onPlay={onPlay} t={t} />);

    fireEvent.click(screen.getByRole('button', { name: /random/i }));
    expect(onSideChange).toHaveBeenCalledWith('random');

    fireEvent.click(screen.getByTestId('start-game-button'));
    expect(onPlay).toHaveBeenCalledTimes(1);
  });
});
