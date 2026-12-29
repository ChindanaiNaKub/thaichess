import type { ReactNode } from 'react';

export function AccountSecondaryAction({
  children,
  danger = false,
  onClick,
}: {
  children: ReactNode;
  danger?: boolean;
  onClick: () => void | Promise<void>;
}) {
  return (
    <button
      type="button"
      onClick={() => void onClick()}
      className={`${danger ? 'ui-btn-danger' : 'ui-btn-secondary'} w-full`}
    >
      {children}
    </button>
  );
}
