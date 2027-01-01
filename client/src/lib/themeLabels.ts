import type { BoardThemeConfig } from '../themes/boards';
import type { PieceThemeConfig } from '../themes/pieces';

type Translate = (key: string) => string;

export function localizeBoardThemeLabel(theme: Pick<BoardThemeConfig, 'id' | 'label'>, t: Translate): string {
  const key = `boardTheme.${theme.id}.label`;
  const translated = t(key);
  return translated === key ? theme.label : translated;
}

export function localizeBoardThemeDescription(theme: Pick<BoardThemeConfig, 'id' | 'description'>, t: Translate): string {
  const key = `boardTheme.${theme.id}.description`;
  const translated = t(key);
  return translated === key ? theme.description : translated;
}

export function localizePieceThemeLabel(theme: Pick<PieceThemeConfig, 'id' | 'label'>, t: Translate): string {
  const key = `pieceTheme.${theme.id}.label`;
  const translated = t(key);
  return translated === key ? theme.label : translated;
}

export function localizePieceThemeDescription(theme: Pick<PieceThemeConfig, 'id' | 'description'>, t: Translate): string {
  const key = `pieceTheme.${theme.id}.description`;
  const translated = t(key);
  return translated === key ? theme.description : translated;
}
