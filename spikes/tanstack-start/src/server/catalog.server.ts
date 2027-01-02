import '@tanstack/react-start/server-only';

// Server-only data module: reads process.env without VITE_ prefix (server-only).
export const serverSecretConfigured = Boolean(process.env.SPIKE_PRIVATE_SECRET);
export const databaseLoadLabel = 'server-local-invocation';

const PUZZLES = [
  { id: '1', title: 'เบียดน้ำหมากตา', rating: 900, sideToMove: 'ขาว' },
  { id: '2', title: 'โจมตีต่อเนื่อง', rating: 1200, sideToMove: 'ดำ' },
  { id: '3', title: 'ปิดล้อมเบียดโคน', rating: 1500, sideToMove: 'ขาว' },
];

export interface GameSummary {
  id: string;
  players: string;
  timeControl: string;
  filter: string;
}

export function listGames(input: { page: number; filter: 'all' | 'rated' | 'casual' }) {
  const all: GameSummary[] = [
    { id: 'g1', players: 'Somchai vs Mali', timeControl: '3+2', filter: 'rated' },
    { id: 'g2', players: 'Niran vs Anong', timeControl: '5+0', filter: 'casual' },
    { id: 'g3', players: 'Krit vs Ploy', timeControl: '2+1', filter: 'rated' },
  ];
  const filter = input.filter;
  const filtered = filter === 'all' ? all : all.filter((game) => game.filter === filter);
  return {
    page: input.page,
    filter,
    games: filtered,
    sourceLabel: `${databaseLoadLabel}#page${input.page}`,
  };
}

export function findPuzzle(id: string) {
  const found = PUZZLES.find((p) => p.id === id);
  return found ?? null;
}

export async function getSlowActivity(): Promise<string> {
  await new Promise((resolve) => setTimeout(resolve, 600));
  return 'พร้อมเล่นแบบสด 18 ห้อง (streamed after 600ms)';
}
