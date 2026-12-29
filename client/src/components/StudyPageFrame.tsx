import type { ReactNode } from 'react';
import Header from './Header';

export default function StudyPageFrame({
  children,
  mainClassName = 'ui-page py-6',
  ariaLive,
}: {
  children: ReactNode;
  mainClassName?: string;
  ariaLive?: 'polite';
}) {
  return (
    <div className="min-h-screen bg-surface">
      <Header active="studies" />
      <main id="main-content" className={mainClassName} aria-live={ariaLive}>
        {children}
      </main>
    </div>
  );
}
