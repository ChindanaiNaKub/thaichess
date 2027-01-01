import { lazy, Suspense } from 'react';

const ProfilesAvatar = lazy(() =>
  import('@winkfold/avatars/profiles').then((mod) => ({ default: mod.ProfilesAvatar })),
);

interface PlayerAvatarProps {
  seed: string;
  size?: number;
  className?: string;
}

export default function PlayerAvatar({ seed, size = 44, className = '' }: PlayerAvatarProps) {
  return (
    <span
      className={`inline-flex shrink-0 overflow-hidden rounded-card ${className}`.trim()}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <Suspense fallback={null}>
        <ProfilesAvatar
          name={seed}
          size={size}
          shape="squircle"
          colors="vivid"
          motion="hover"
          className="h-full w-full"
        />
      </Suspense>
    </span>
  );
}
