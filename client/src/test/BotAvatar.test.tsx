import { render, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BOT_PERSONAS, getBotPersonaById } from '@shared/botPersonas';
import BotAvatar from '../components/BotAvatar';

describe('BotAvatar', () => {
  it('renders a Winkfold profile for the selected bot', async () => {
    const bot = getBotPersonaById('saman-noi');
    const { container } = render(<BotAvatar avatar={bot.avatar} size={60} />);

    await waitFor(() => {
      const svg = container.querySelector('svg');
      expect(svg).not.toBeNull();
      expect(svg).toHaveAttribute('width', '60');
      expect(svg).toHaveAttribute('height', '60');
    });
  });

  it('pins a unique Winkfold face on every bot persona', () => {
    const faces = BOT_PERSONAS.map((persona) => persona.avatar.winkfold);

    expect(new Set(faces).size).toBe(BOT_PERSONAS.length);
    expect(faces.every((face) => face.startsWith('profiles/'))).toBe(true);
  });
});
