import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MemoryRouter, Navigate, Route, Routes, useParams } from 'react-router-dom';
import { puzzleRoute } from '../lib/routes';

function PuzzleIdRedirect() {
  const { id } = useParams<{ id: string }>();
  return <Navigate to={puzzleRoute(id || '')} replace />;
}

function PuzzleProbe() {
  const { id } = useParams();
  return <div>player:{id}</div>;
}

describe('puzzle routes', () => {
  it('redirects /puzzles/:id to the puzzle player path', () => {
    render(
      <MemoryRouter initialEntries={['/puzzles/9006']}>
        <Routes>
          <Route path="/puzzles/:id" element={<PuzzleIdRedirect />} />
          <Route path="/puzzle/:id" element={<PuzzleProbe />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('player:9006')).toBeInTheDocument();
  });
});
