import { ProfilesAvatar } from '@winkfold/avatars/profiles';
import type { BotAvatarDefinition } from '@shared/botPersonas';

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
      <ProfilesAvatar
        avatar={avatar.winkfold}
        name={avatar.monogram}
        size={size}
        shape="squircle"
        colors={[avatar.colors[0], avatar.colors[1], avatar.accent]}
        motion="hover"
      />
    </span>
  );
}
