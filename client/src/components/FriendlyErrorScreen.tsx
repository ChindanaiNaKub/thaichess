import type { ReactNode } from 'react';
import Footer from './Footer';
import Header from './Header';

interface FriendlyErrorScreenProps {
  code?: string;
  title: string;
  description: string;
  detail?: string;
  detailLabel?: string;
  actions: ReactNode;
  /** Render the site header and footer around the error screen. */
  chrome?: boolean;
}

function ErrorMascot() {
  return (
    <svg
      viewBox="0 0 260 200"
      className="mx-auto h-auto w-56 sm:w-64"
      role="img"
      aria-hidden="true"
    >
      <ellipse cx="130" cy="186" rx="92" ry="10" fill="currentColor" className="text-border/60" />

      <g className="motion-safe:animate-[error-float_3.4s_ease-in-out_infinite]">
        <g transform="rotate(-7 130 116)">
          <rect x="58" y="62" width="144" height="124" rx="18" fill="var(--color-surface-alt)" stroke="var(--color-border-strong)" strokeWidth="3" />
          <rect x="72" y="76" width="40" height="40" rx="9" fill="var(--color-primary)" opacity="0.3" />
          <rect x="150" y="76" width="40" height="40" rx="9" fill="var(--color-primary)" opacity="0.14" />
          <rect x="72" y="130" width="40" height="40" rx="9" fill="var(--color-primary)" opacity="0.14" />
          <rect x="150" y="130" width="40" height="40" rx="9" fill="var(--color-primary)" opacity="0.3" />
          <path d="M177 146l6 12-5 2 7 11 14-11-5-1 5-12z" fill="var(--color-accent)" opacity="0.75" />
        </g>

        <g className="motion-safe:animate-[error-wobble_4.2s_ease-in-out_infinite]">
          <ellipse cx="128" cy="152" rx="30" ry="26" fill="#f3e3c3" stroke="#4a3a28" strokeWidth="4" />
          <circle cx="128" cy="114" r="30" fill="#f3e3c3" stroke="#4a3a28" strokeWidth="4" />
          <circle cx="128" cy="82" r="9" fill="#f3e3c3" stroke="#4a3a28" strokeWidth="4" />

          <ellipse cx="116" cy="118" rx="7.5" ry="9" fill="#3a2c1f" />
          <ellipse cx="143" cy="118" rx="7.5" ry="9" fill="#3a2c1f" />
          <circle cx="118.5" cy="114.5" r="2.8" fill="#fff" />
          <circle cx="145.5" cy="114.5" r="2.8" fill="#fff" />
          <circle cx="113.5" cy="122" r="1.5" fill="#fff" opacity="0.8" />
          <circle cx="140.5" cy="122" r="1.5" fill="#fff" opacity="0.8" />

          <path d="M104 101c4-4 9-6 13-6" fill="none" stroke="#4a3a28" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M152 101c-4-4-9-6-13-6" fill="none" stroke="#4a3a28" strokeWidth="3.5" strokeLinecap="round" />

          <ellipse cx="101" cy="128" rx="5.5" ry="3.2" fill="#f39aa0" opacity="0.75" />
          <ellipse cx="157" cy="128" rx="5.5" ry="3.2" fill="#f39aa0" opacity="0.75" />

          <ellipse cx="129" cy="136" rx="5" ry="4" fill="#4a3a28" opacity="0.85" />
          <path d="M155 122c3 4 4 8 1 11-4 0-6-3-5-7 0-2 2-3 4-4z" fill="#7cc4e8" stroke="#4a7fa0" strokeWidth="1.5" />
        </g>

        <g className="motion-safe:animate-[error-bob_2.6s_ease-in-out_infinite]">
          <circle cx="52" cy="48" r="16" fill="var(--color-accent)" />
          <text x="52" y="57" textAnchor="middle" fontSize="22" fontWeight="700" fill="#2a2118">?</text>
        </g>
        <g className="motion-safe:animate-[error-bob_3.1s_ease-in-out_infinite_0.6s]">
          <circle cx="214" cy="72" r="12" fill="var(--color-primary-light)" />
          <text x="214" y="79" textAnchor="middle" fontSize="17" fontWeight="700" fill="#1c2a17">!</text>
        </g>
      </g>
    </svg>
  );
}

export default function FriendlyErrorScreen({
  code,
  title,
  description,
  detail,
  detailLabel,
  actions,
  chrome = false,
}: FriendlyErrorScreenProps) {
  const screen = (
    <main
      id="main-content"
      className={`flex ${chrome ? 'flex-1' : 'min-h-screen'} flex-col items-center justify-center px-4 py-12`}
    >
      <div className="ui-card w-full max-w-md px-6 py-8 text-center sm:px-8">
        <ErrorMascot />
        {code ? (
          <p className="mt-2 text-eyebrow font-semibold uppercase tracking-eyebrow text-accent-text">{code}</p>
        ) : null}
        <h1 className="mt-1 text-2xl font-bold text-text-bright">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-text-dim">{description}</p>
        <div className="mt-6 flex flex-col gap-3">{actions}</div>
        {detail ? (
          <details className="mt-5 text-left">
            <summary className="cursor-pointer text-xs text-text-dim hover:text-text-bright">
              {detailLabel}
            </summary>
            <p className="mt-2 break-all rounded-control bg-surface p-2 font-mono text-xs text-text-dim">{detail}</p>
          </details>
        ) : null}
      </div>
    </main>
  );

  if (!chrome) return screen;

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <Header />
      {screen}
      <Footer />
    </div>
  );
}
