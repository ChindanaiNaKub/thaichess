import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import TwoFactorRoute from '../routes/TwoFactorRoute';

const { navigateMock, verifyTotpMock, verifyBackupCodeMock } = vi.hoisted(() => ({
  navigateMock: vi.fn(),
  verifyTotpMock: vi.fn(),
  verifyBackupCodeMock: vi.fn(),
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');

  return {
    ...actual,
    useNavigate: () => navigateMock,
  };
});

vi.mock('../lib/authClient', () => ({
  authClient: {
    twoFactor: {
      verifyTotp: verifyTotpMock,
      verifyBackupCode: verifyBackupCodeMock,
    },
  },
}));

vi.mock('../components/HomePage', () => ({
  default: () => <div>home-page</div>,
}));

const TWO_FACTOR_COPY: Record<string, string> = {
  'two_factor.eyebrow': 'Account security',
  'two_factor.title_totp': 'Two-factor verification',
  'two_factor.title_backup': 'Backup code verification',
  'two_factor.label_totp': 'Authenticator code',
  'two_factor.label_backup': 'Backup code',
  'two_factor.helper_totp': 'Enter the 6-digit code from your authenticator app to finish signing in.',
  'two_factor.helper_backup': 'Use one of your saved backup codes if your authenticator app is unavailable.',
  'two_factor.trust_device': 'Trust this device for 30 days',
  'two_factor.verify': 'Verify and continue',
  'two_factor.verifying': 'Verifying...',
  'two_factor.use_backup': 'Use backup code instead',
  'two_factor.use_totp': 'Use authenticator code instead',
  'two_factor.failed': 'Verification failed.',
};

vi.mock('../lib/i18n', () => ({
  useTranslation: () => ({
    lang: 'en',
    setLang: vi.fn(),
    t: (key: string) => TWO_FACTOR_COPY[key] ?? key,
  }),
}));

vi.mock('../lib/seo', () => ({
  SeoHeadManager: () => null,
}));

vi.mock('../lib/perfDebug', () => ({
  logClientPerfEvent: vi.fn(),
}));

vi.mock('../components/FeedbackWidget', () => ({
  default: () => null,
}));

describe('TwoFactorRoute', () => {
  beforeEach(() => {
    navigateMock.mockReset();
    verifyTotpMock.mockReset();
    verifyBackupCodeMock.mockReset();
    verifyTotpMock.mockResolvedValue({ error: null });
    verifyBackupCodeMock.mockResolvedValue({ error: null });
  });

  it('renders the two-factor verification route at /2fa', async () => {
    render(
      <MemoryRouter initialEntries={['/2fa']}>
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'Two-factor verification' })).toBeInTheDocument();
  });

  it('submits a TOTP code and redirects to the account page', async () => {
    render(
      <MemoryRouter>
        <TwoFactorRoute />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText('Authenticator code'), {
      target: { value: '123456' },
    });
    fireEvent.click(screen.getByLabelText('Trust this device for 30 days'));
    fireEvent.click(screen.getByRole('button', { name: 'Verify and continue' }));

    await waitFor(() => {
      expect(verifyTotpMock).toHaveBeenCalledWith({
        code: '123456',
        trustDevice: true,
      });
    });
    expect(navigateMock).toHaveBeenCalledWith('/account', { replace: true });
  });

  it('can switch to backup code verification', async () => {
    render(
      <MemoryRouter>
        <TwoFactorRoute />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Use backup code instead' }));
    fireEvent.change(screen.getByLabelText('Backup code'), {
      target: { value: 'BACKUP-0001' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Verify and continue' }));

    await waitFor(() => {
      expect(verifyBackupCodeMock).toHaveBeenCalledWith({
        code: 'BACKUP-0001',
        trustDevice: false,
      });
    });
    expect(navigateMock).toHaveBeenCalledWith('/account', { replace: true });
  });
});
