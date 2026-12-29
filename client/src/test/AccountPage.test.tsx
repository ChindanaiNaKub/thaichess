import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import AccountPage from '../components/AccountPage';
import type { AuthUser } from '../lib/auth';

const fetchMock = vi.fn();

function renderAccount() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  return render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>
        <AccountPage />
      </QueryClientProvider>
    </MemoryRouter>
  );
}

const {
  navigateMock,
  logoutMock,
  refreshUserMock,
  updateProfileMock,
  updateAvatarMock,
  removeAvatarMock,
  createAvatarBlobMock,
  enableTwoFactorMock,
  verifyTotpMock,
  listSessionsMock,
  revokeSessionMock,
  revokeOtherSessionsMock,
  useSessionMock,
  headerPropsSpy,
  authState,
  puzzleProgressSummaryState,
} = vi.hoisted(() => ({
  navigateMock: vi.fn(),
  logoutMock: vi.fn(),
  refreshUserMock: vi.fn(),
  updateProfileMock: vi.fn(),
  updateAvatarMock: vi.fn(),
  removeAvatarMock: vi.fn(),
  createAvatarBlobMock: vi.fn(),
  enableTwoFactorMock: vi.fn(),
  verifyTotpMock: vi.fn(),
  listSessionsMock: vi.fn(),
  revokeSessionMock: vi.fn(),
  revokeOtherSessionsMock: vi.fn(),
  useSessionMock: vi.fn(),
  headerPropsSpy: vi.fn(),
  authState: {
    user: {
      id: 'user-1',
      email: 'player@example.com',
      twoFactorEnabled: false,
      username: 'player_one',
      role: 'user' as const,
      fair_play_status: 'clear' as const,
      rated_restricted_at: null,
      rated_restriction_note: null,
      rating: 1612,
      rated_games: 24,
      wins: 14,
      losses: 6,
      draws: 4,
      created_at: 0,
      updated_at: 0,
      last_login_at: null,
    } as AuthUser | null,
    loading: false,
    authError: null as 'session_check_failed' | null,
  },
  puzzleProgressSummaryState: {
    completedCount: 3,
    totalCount: 7,
    percentComplete: 43,
    attemptCount: 6,
    successRate: 67,
    recommendedDifficultyScore: 1180,
    favoriteTheme: 'HangingPiece',
    continuePuzzle: {
      id: 5001,
      title: 'Trapped Knight',
      description: 'Win material in 2. Start with the move that traps the knight, then collect it.',
      difficulty: 'intermediate',
      theme: 'TrappedPiece',
    },
    nextPuzzle: {
      id: 5001,
      title: 'Trapped Knight',
      description: 'Win material in 2. Start with the move that traps the knight, then collect it.',
      difficulty: 'intermediate',
      theme: 'TrappedPiece',
    },
    lastPlayed: {
      puzzle: {
        id: 5001,
        title: 'Trapped Knight',
        description: 'Win material in 2. Start with the move that traps the knight, then collect it.',
        difficulty: 'intermediate',
        theme: 'TrappedPiece',
      },
      lastPlayedAt: 1711660000,
      completedAt: null,
    },
    recentCompleted: [
      {
        puzzle: {
          id: 10,
          title: 'Rook Harvest',
          description: 'Win material by grabbing the loose knight.',
          difficulty: 'beginner',
          theme: 'HangingPiece',
        },
        lastPlayedAt: 1711650000,
        completedAt: 1711650000,
      },
    ],
  },
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');

  return {
    ...actual,
    useNavigate: () => navigateMock,
  };
});

vi.mock('../lib/auth', () => ({
  useAuth: () => ({
    user: authState.user,
    loading: authState.loading,
    authError: authState.authError,
    logout: logoutMock,
    refreshUser: refreshUserMock,
    updateProfile: updateProfileMock,
    updateAvatar: updateAvatarMock,
    removeAvatar: removeAvatarMock,
  }),
}));

vi.mock('../lib/avatarImage', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/avatarImage')>();
  return {
    ...actual,
    createAvatarBlob: createAvatarBlobMock,
  };
});

vi.mock('../lib/authClient', () => ({
  authClient: {
    twoFactor: {
      enable: enableTwoFactorMock,
      verifyTotp: verifyTotpMock,
    },
    listSessions: listSessionsMock,
    revokeSession: revokeSessionMock,
    revokeOtherSessions: revokeOtherSessionsMock,
    useSession: useSessionMock,
  },
}));

vi.mock('../lib/puzzleProgress', () => ({
  usePuzzleProgressSummary: () => puzzleProgressSummaryState,
}));

vi.mock('../lib/i18n', () => ({
  useTranslation: () => ({
    lang: 'en',
    t: (key: string, params?: Record<string, unknown>) => {
      switch (key) {
        case 'puzzle.completed':
          return `${params?.done}/${params?.total} completed`;
        case 'theme.HangingPiece':
          return 'Hanging Piece';
        case 'theme.TrappedPiece':
          return 'Trapped Piece';
        case 'account.puzzle_last_played_meta':
          return `${params?.status} · ${params?.date}`;
        case 'account.puzzle_recent_meta':
          return `Solved ${params?.date}`;
        case 'account.puzzle_status_in_progress':
          return 'In progress';
        case 'account.puzzle_status_solved':
          return 'Solved';
        default:
          return key;
      }
    },
  }),
}));

vi.mock('../components/Header', () => ({
  default: (props: { children?: ReactNode; active?: string | null }) => {
    headerPropsSpy(props);
    return <div data-testid="header">{props.children}</div>;
  },
}));

describe('AccountPage', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (url: string) => {
      if (url.startsWith('/api/studies')) {
        return { ok: true, status: 200, json: async () => ({ items: [], total: 0 }) };
      }
      if (url === '/api/awards') {
        return { ok: true, status: 200, json: async () => ({ stats: {}, awards: [] }) };
      }
      return { ok: false, status: 404, json: async () => ({}) };
    });
    vi.stubGlobal('fetch', fetchMock);
    navigateMock.mockReset();
    logoutMock.mockReset();
    refreshUserMock.mockReset();
    updateProfileMock.mockReset();
    updateAvatarMock.mockReset();
    removeAvatarMock.mockReset();
    createAvatarBlobMock.mockReset();
    enableTwoFactorMock.mockReset();
    verifyTotpMock.mockReset();
    listSessionsMock.mockReset();
    revokeSessionMock.mockReset();
    revokeOtherSessionsMock.mockReset();
    useSessionMock.mockReset();
    headerPropsSpy.mockReset();
    enableTwoFactorMock.mockResolvedValue({
      error: null,
      data: {
        method: 'totp',
        totpURI: 'otpauth://totp/ThaiChess:admin@example.com',
        backupCodes: ['backup-1', 'backup-2'],
      },
    });
    verifyTotpMock.mockResolvedValue({ error: null });
    listSessionsMock.mockResolvedValue({
      error: null,
      data: [
        {
          token: 'current-token',
          userAgent: 'Current Browser',
          expiresAt: '2026-04-12T10:00:00.000Z',
          createdAt: '2026-04-09T10:00:00.000Z',
        },
        {
          token: 'other-token',
          userAgent: 'Other Device',
          expiresAt: '2026-04-13T10:00:00.000Z',
          createdAt: '2026-04-08T10:00:00.000Z',
        },
      ],
    });
    revokeSessionMock.mockResolvedValue({ error: null });
    revokeOtherSessionsMock.mockResolvedValue({ error: null });
    useSessionMock.mockReturnValue({
      data: {
        session: {
          token: 'current-token',
        },
      },
    });
    authState.loading = false;
    authState.authError = null;
    authState.user = {
      id: 'user-1',
      email: 'player@example.com',
      twoFactorEnabled: false,
      username: 'player_one',
      username_updated_at: null,
      role: 'user' as const,
      fair_play_status: 'clear' as const,
      rated_restricted_at: null,
      rated_restriction_note: null,
      rating: 1612,
      rated_games: 24,
      wins: 14,
      losses: 6,
      draws: 4,
      created_at: 0,
      updated_at: 0,
      last_login_at: null,
    } as AuthUser;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders rating and record stats for the authenticated user', () => {
    renderAccount();

    expect(screen.getByText('1612')).toBeInTheDocument();
    expect(screen.getByText('24')).toBeInTheDocument();
    expect(screen.getByText('14')).toBeInTheDocument();
    expect(screen.getByText('6')).toBeInTheDocument();
    expect(screen.getAllByText('4').length).toBeGreaterThan(0);
    expect(screen.getByText('account.title')).toBeInTheDocument();
    expect(screen.getByDisplayValue('player_one')).toBeInTheDocument();
    expect(screen.getByText('account.sign_out')).toBeInTheDocument();
    expect(screen.getByText('account.puzzle_title')).toBeInTheDocument();
    expect(screen.getByText('3/7 completed')).toBeInTheDocument();
    expect(screen.getAllByText('#5001 · Trapped Knight').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'account.show_history' }));
    expect(screen.getByText('account.puzzle_last_played_label')).toBeInTheDocument();
    expect(screen.getByText('#10 · Rook Harvest')).toBeInTheDocument();
    expect(screen.getByText('Hanging Piece')).toBeInTheDocument();
    expect(headerPropsSpy).toHaveBeenCalledWith(expect.objectContaining({ active: null }));
  });

  it('routes to the next recommended puzzle from the account page', () => {
    renderAccount();

    fireEvent.click(screen.getByRole('button', { name: 'account.puzzle_continue' }));
    expect(navigateMock).toHaveBeenCalledWith('/puzzle/5001');
  });

  it('shows rated restriction messaging when the account is restricted', () => {
    authState.user = {
      ...(authState.user as AuthUser),
      fair_play_status: 'restricted',
      rated_restricted_at: 1,
      rated_restriction_note: 'Restricted pending review',
    };

    renderAccount();

    expect(screen.getByText('account.rated_restricted_title')).toBeInTheDocument();
    expect(screen.getByText('Restricted pending review')).toBeInTheDocument();
    expect(screen.queryByText('account.puzzle_title')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'account.save_profile' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'account.show_details' }));
    expect(screen.getByText('account.puzzle_title')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'account.save_profile' })).toBeInTheDocument();
  });

  it('collapses account details when cached auth is stale until the player expands them', () => {
    authState.authError = 'session_check_failed';

    renderAccount();

    expect(screen.getByText(/player@example\.com/)).toBeInTheDocument();
    expect(screen.getByText('auth.session_check_failed')).toBeInTheDocument();
    expect(screen.queryByText('account.puzzle_title')).not.toBeInTheDocument();
    expect(navigateMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'common.retry' }));
    expect(refreshUserMock).toHaveBeenCalled();
  });

  it('shows a session check error instead of redirecting to login during auth outages', () => {
    authState.user = null;
    authState.authError = 'session_check_failed';

    renderAccount();

    expect(screen.getByText('auth.session_check_failed')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'common.retry' })).toBeInTheDocument();
    expect(navigateMock).not.toHaveBeenCalled();
  });

  it('disables username changes until the seven-day cooldown ends', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-04-17T10:00:00.000Z'));
    authState.user = {
      ...(authState.user as AuthUser),
      username_updated_at: Math.floor(Date.now() / 1000),
    };

    renderAccount();

    fireEvent.change(screen.getByDisplayValue('player_one'), {
      target: { value: 'player_two' },
    });

    expect(screen.getByText(/account.username_cooldown_until/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'account.save_profile' })).toBeDisabled();
  });

  it('shows a friendly profile update failure instead of raw exception text', async () => {
    updateProfileMock.mockRejectedValue(new Error('ECONNRESET boom'));

    renderAccount();

    fireEvent.change(screen.getByDisplayValue('player_one'), {
      target: { value: 'player_two' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'account.save_profile' }));

    expect(await screen.findByText('account.update_failed')).toBeInTheDocument();
    expect(screen.queryByText(/ECONNRESET/i)).not.toBeInTheDocument();
  });

  it('shows the admin security section when admin MFA is disabled', () => {
    authState.user = {
      ...(authState.user as AuthUser),
      email: 'admin@example.com',
      role: 'admin',
      twoFactorEnabled: false,
    };

    renderAccount();

    fireEvent.click(screen.getByRole('button', { name: 'account.show_security' }));

    expect(screen.getByText('account.admin_security_title')).toBeInTheDocument();
    expect(screen.getByText(/account.admin_security_status/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'account.admin_security_setup' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'account.show_admin_security' }));

    expect(screen.getByRole('button', { name: 'account.admin_security_setup' })).toBeInTheDocument();
  });

  it('starts admin MFA setup and verifies the first authenticator code', async () => {
    authState.user = {
      ...(authState.user as AuthUser),
      email: 'admin@example.com',
      role: 'admin',
      twoFactorEnabled: false,
    };

    renderAccount();

    fireEvent.click(screen.getByRole('button', { name: 'account.show_security' }));
    fireEvent.click(screen.getByRole('button', { name: 'account.show_admin_security' }));
    fireEvent.click(screen.getByRole('button', { name: 'account.admin_security_setup' }));

    expect(enableTwoFactorMock).toHaveBeenCalledWith({ issuer: 'ThaiChess' });
    expect(await screen.findByText('otpauth://totp/ThaiChess:admin@example.com')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('account.admin_security_code'), {
      target: { value: '123456' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'account.admin_security_verify' }));

    expect(verifyTotpMock).toHaveBeenCalledWith({ code: '123456' });
    expect(await screen.findByText('backup-1')).toBeInTheDocument();
    expect(screen.getByText('backup-2')).toBeInTheDocument();
    expect(refreshUserMock).toHaveBeenCalled();
  });

  it('uploads a new profile picture from the avatar picker', async () => {
    createAvatarBlobMock.mockResolvedValue(new Blob(['avatar'], { type: 'image/webp' }));
    updateAvatarMock.mockResolvedValue({
      ...(authState.user as AuthUser),
      image: 'data:image/webp;base64,AAAA',
    });

    renderAccount();

    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['avatar'], 'avatar.png', { type: 'image/png' });
    fireEvent.change(input, { target: { files: [file] } });

    expect(await screen.findByText('account.avatar_updated')).toBeInTheDocument();
    expect(createAvatarBlobMock).toHaveBeenCalledWith(file);
    expect(updateAvatarMock).toHaveBeenCalledWith(expect.any(Blob));
  });

  it('removes an existing profile picture', async () => {
    authState.user = {
      ...(authState.user as AuthUser),
      image: 'data:image/png;base64,AAAA',
    };
    removeAvatarMock.mockResolvedValue({ ...(authState.user as AuthUser), image: null });

    renderAccount();

    fireEvent.click(screen.getByRole('button', { name: 'account.avatar_remove' }));

    expect(await screen.findByText('account.avatar_removed')).toBeInTheDocument();
    expect(removeAvatarMock).toHaveBeenCalled();
  });

  it('shows a friendly error when the profile picture upload fails', async () => {
    createAvatarBlobMock.mockRejectedValue(new Error('upload failed'));

    renderAccount();

    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, {
      target: { files: [new File(['avatar'], 'avatar.png', { type: 'image/png' })] },
    });

    expect(await screen.findByText('account.avatar_error_failed')).toBeInTheDocument();
    expect(screen.queryByText(/upload failed/i)).not.toBeInTheDocument();
  });

  it('lists active sessions and can sign out other devices while keeping the current one', async () => {
    renderAccount();

    fireEvent.click(screen.getByRole('button', { name: 'account.show_security' }));

    expect(listSessionsMock).toHaveBeenCalled();
    expect(await screen.findByText('account.session_current')).toBeInTheDocument();
    expect(screen.getByText('account.session_other')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'account.session_sign_out_others' }));

    expect(revokeOtherSessionsMock).toHaveBeenCalled();
    expect(await screen.findByText('account.session_current')).toBeInTheDocument();
    expect(screen.queryByText('account.session_other')).not.toBeInTheDocument();
  });
});
