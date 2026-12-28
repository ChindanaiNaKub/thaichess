import { ProfilesAvatar } from '@winkfold/avatars/profiles';

interface PlayerAvatarProps {
  seed: string;
  size?: number;
  className?: string;
}

export default function PlayerAvatar({ seed, size = 44, className = '' }: PlayerAvatarProps) {
  return (
    <span
      className={`inline-flex shrink-0 overflow-hidden rounded-xl ${className}`.trim()}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <ProfilesAvatar
        name={seed}
        size={size}
        shape="squircle"
        colors="vivid"
        motion="hover"
        className="h-full w-full"
      />
    </span>
  );
}
