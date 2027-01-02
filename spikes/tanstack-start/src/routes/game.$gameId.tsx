import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { connect } from 'socket.io-client';

export const Route = createFileRoute('/game/$gameId')({
  ssr: false,
  pendingComponent: () => (
    <div className="pending-box" data-testid="game-ssr-fallback">
      กำลังเชื่อมต่อห้อง / โหลดกระดาน…
    </div>
  ),
  component: LiveGamePage,
});

function LiveGamePage() {
  const { gameId } = Route.useParams();
  const [socketStatus, setSocketStatus] = useState('disconnected');
  const [guestId] = useState(() => localStorage.getItem('guest_id') ?? 'guest_spike');

  useEffect(() => {
    const socket = connect();
    socket.on('connect', () => setSocketStatus(`connected:${socket.id}`));
    return () => {
      socket.disconnect();
    };
  }, []);

  return (
    <main>
      <h1>เกม {gameId}</h1>
      <p data-testid="socket-status">{socketStatus}</p>
      <p data-testid="guest-id">{guestId}</p>
    </main>
  );
}
