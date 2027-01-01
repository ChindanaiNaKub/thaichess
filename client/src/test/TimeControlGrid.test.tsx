import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import TimeControlGrid, { TimePreset } from '../components/TimeControlGrid';

const mockPresets: TimePreset[] = [
  { label: '1+0', nameKey: 'time.bullet', initial: 60, increment: 0 },
  { label: '3+0', nameKey: 'time.blitz', initial: 180, increment: 0 },
  { label: '5+0', nameKey: 'time.blitz', initial: 300, increment: 0 },
  { label: '10+0', nameKey: 'time.rapid', initial: 600, increment: 0 },
];

describe('TimeControlGrid', () => {
  it('renders all presets as radio buttons', () => {
    const t = vi.fn((key: string) => {
      if (key === 'home.time_control') return 'Time Control';
      if (key === 'time.bullet') return 'Bullet';
      if (key === 'time.blitz') return 'Blitz';
      if (key === 'time.rapid') return 'Rapid';
      return key;
    });

    render(
      <TimeControlGrid
        presets={mockPresets}
        selected={mockPresets[0]}
        onSelect={vi.fn()}
        t={t}
      />
    );

    const radioButtons = screen.getAllByRole('radio');
    expect(radioButtons).toHaveLength(4);

    // Check that labels are rendered
    expect(screen.getByText('1+0')).toBeInTheDocument();
    expect(screen.getByText('3+0')).toBeInTheDocument();
    expect(screen.getByText('5+0')).toBeInTheDocument();
    expect(screen.getByText('10+0')).toBeInTheDocument();
  });

  it('calls onSelect with correct preset when clicked', () => {
    const onSelect = vi.fn();
    const t = vi.fn((key: string) => {
      if (key === 'home.time_control') return 'Time Control';
      if (key === 'time.bullet') return 'Bullet';
      if (key === 'time.blitz') return 'Blitz';
      if (key === 'time.rapid') return 'Rapid';
      return key;
    });

    render(
      <TimeControlGrid
        presets={mockPresets}
        selected={mockPresets[0]}
        onSelect={onSelect}
        t={t}
      />
    );

    // Click on the third preset (5+0)
    const button = screen.getByRole('radio', { name: /5\+0/i });
    fireEvent.click(button);

    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith(mockPresets[2]);
  });

  it('has correct aria-checked attribute for selected state', () => {
    const t = vi.fn((key: string) => {
      if (key === 'home.time_control') return 'Time Control';
      if (key === 'time.bullet') return 'Bullet';
      if (key === 'time.blitz') return 'Blitz';
      if (key === 'time.rapid') return 'Rapid';
      return key;
    });

    render(
      <TimeControlGrid
        presets={mockPresets}
        selected={mockPresets[1]}
        onSelect={vi.fn()}
        t={t}
      />
    );

    const radioButtons = screen.getAllByRole('radio');

    // First button (1+0) should not be checked
    expect(radioButtons[0]).toHaveAttribute('aria-checked', 'false');

    // Second button (3+0) should be checked (selected)
    expect(radioButtons[1]).toHaveAttribute('aria-checked', 'true');

    // Third button (5+0) should not be checked
    expect(radioButtons[2]).toHaveAttribute('aria-checked', 'false');

    // Fourth button (10+0) should not be checked
    expect(radioButtons[3]).toHaveAttribute('aria-checked', 'false');
  });

  it('has correct aria-checked after selection changes', () => {
    const t = vi.fn((key: string) => {
      if (key === 'home.time_control') return 'Time Control';
      if (key === 'time.bullet') return 'Bullet';
      if (key === 'time.blitz') return 'Blitz';
      if (key === 'time.rapid') return 'Rapid';
      return key;
    });

    const { rerender } = render(
      <TimeControlGrid
        presets={mockPresets}
        selected={mockPresets[0]}
        onSelect={vi.fn()}
        t={t}
      />
    );

    let radioButtons = screen.getAllByRole('radio');
    expect(radioButtons[0]).toHaveAttribute('aria-checked', 'true');
    expect(radioButtons[2]).toHaveAttribute('aria-checked', 'false');

    // Rerender with different selection
    rerender(
      <TimeControlGrid
        presets={mockPresets}
        selected={mockPresets[2]}
        onSelect={vi.fn()}
        t={t}
      />
    );

    radioButtons = screen.getAllByRole('radio');
    expect(radioButtons[0]).toHaveAttribute('aria-checked', 'false');
    expect(radioButtons[2]).toHaveAttribute('aria-checked', 'true');
  });

  it('translation function is called correctly for each preset', () => {
    const t = vi.fn((key: string) => {
      if (key === 'home.time_control') return 'Time Control';
      if (key === 'time.bullet') return 'Bullet';
      if (key === 'time.blitz') return 'Blitz';
      if (key === 'time.rapid') return 'Rapid';
      return key;
    });

    render(
      <TimeControlGrid
        presets={mockPresets}
        selected={mockPresets[0]}
        onSelect={vi.fn()}
        t={t}
      />
    );

    // Should be called for radiogroup label
    expect(t).toHaveBeenCalledWith('home.time_control');

    // Should be called for each preset's nameKey
    expect(t).toHaveBeenCalledWith('time.bullet');
    expect(t).toHaveBeenCalledWith('time.blitz');
    expect(t).toHaveBeenCalledWith('time.rapid');
  });

  it('renders with correct grid columns based on columns prop', () => {
    const t = vi.fn((key: string) => {
      if (key === 'home.time_control') return 'Time Control';
      return key;
    });

    const { container, rerender } = render(
      <TimeControlGrid
        presets={mockPresets}
        selected={mockPresets[0]}
        onSelect={vi.fn()}
        t={t}
        columns={2}
      />
    );

    const grid = container.querySelector('[role="radiogroup"]');
    expect(grid).toHaveClass('grid-cols-2');

    rerender(
      <TimeControlGrid
        presets={mockPresets}
        selected={mockPresets[0]}
        onSelect={vi.fn()}
        t={t}
        columns={4}
      />
    );

    expect(grid).toHaveClass('grid-cols-4');
  });

  it('defaults to 3 columns when columns prop is not provided', () => {
    const t = vi.fn((key: string) => {
      if (key === 'home.time_control') return 'Time Control';
      return key;
    });

    const { container } = render(
      <TimeControlGrid
        presets={mockPresets}
        selected={mockPresets[0]}
        onSelect={vi.fn()}
        t={t}
      />
    );

    const grid = container.querySelector('[role="radiogroup"]');
    expect(grid).toHaveClass('grid-cols-3');
  });

  it('has correct radiogroup role and aria-label', () => {
    const t = vi.fn((key: string) => {
      if (key === 'home.time_control') return 'Time Control';
      return key;
    });

    render(
      <TimeControlGrid
        presets={mockPresets}
        selected={mockPresets[0]}
        onSelect={vi.fn()}
        t={t}
      />
    );

    const radiogroup = screen.getByRole('radiogroup');
    expect(radiogroup).toHaveAttribute('aria-label', 'Time Control');
  });

  it('selected state has correct styling classes', () => {
    const t = vi.fn((key: string) => {
      if (key === 'home.time_control') return 'Time Control';
      if (key === 'time.bullet') return 'Bullet';
      return key;
    });

    render(
      <TimeControlGrid
        presets={mockPresets}
        selected={mockPresets[0]}
        onSelect={vi.fn()}
        t={t}
      />
    );

    const radioButtons = screen.getAllByRole('radio');

    // Selected button should have primary background
    expect(radioButtons[0]).toHaveClass('bg-primary');
    expect(radioButtons[0]).toHaveClass('text-white');
    expect(radioButtons[0]).toHaveClass('shadow-[0_8px_20px_rgba(92,160,26,0.28)]');
    expect(radioButtons[0]).toHaveClass('scale-[1.02]');
    expect(radioButtons[0]).toHaveClass('ring-2');
    expect(radioButtons[0]).toHaveClass('ring-primary-light');

    // Unselected button should have surface background
    expect(radioButtons[1]).toHaveClass('bg-surface');
    expect(radioButtons[1]).toHaveClass('border');
    expect(radioButtons[1]).toHaveClass('border-surface-hover');
  });
});
