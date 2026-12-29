import { lazy, Suspense } from 'react';
import type { BotAvatarDefinition } from '@shared/botPersonas';

const ProfilesAvatar = lazy(() =>
  import('@winkfold/avatars/profiles').then((mod) => ({ default: mod.ProfilesAvatar })),
);

interface BotAvatarProps {
  avatar: BotAvatarDefinition;
  size?: number;
  className?: string;
}

export default function BotAvatar({ avatar, size = 72, className = '' }: BotAvatarProps) {
  return (
    <span
      className={`inline-flex shrink-0 overflow-hidden rounded-card ${className}`.trim()}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <Suspense fallback={null}>
        <ProfilesAvatar
          avatar={avatar.winkfold}
          name={avatar.monogram}
          size={size}
          shape="squircle"
          colors={[avatar.colors[0], avatar.colors[1], avatar.accent]}
          motion="hover"
        />
      </Suspense>
    </span>
  );
}
