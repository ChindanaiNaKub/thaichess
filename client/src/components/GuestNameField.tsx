import { useId, useState } from 'react';
import { useTranslation } from '../lib/i18n';
import {
  getGuestDisplayName,
  getGuestProfile,
  GUEST_NAME_MAX_LENGTH,
  setGuestProfileName,
} from '../lib/guestProfile';

export default function GuestNameField({
  className = '',
  collapsible = false,
}: {
  className?: string;
  collapsible?: boolean;
}) {
  const { t } = useTranslation();
  const [profile, setProfile] = useState(() => getGuestProfile());
  const [editing, setEditing] = useState(false);
  const inputId = useId();
  const displayName = profile.name?.trim() || getGuestDisplayName(t, profile);

  if (collapsible && !editing) {
    return (
      <div className={className}>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="ui-tap text-xs text-text-dim underline-offset-4 transition-colors hover:text-text-bright hover:underline"
        >
          {t('guest.playing_as', { name: displayName })} · {t('guest.edit')}
        </button>
      </div>
    );
  }

  return (
    <div className={className}>
      <label htmlFor={inputId} className="mb-1 block text-xs font-medium text-text-dim">
        {t('guest.name_label')}
      </label>
      <input
        id={inputId}
        type="text"
        value={profile.name ?? ''}
        maxLength={GUEST_NAME_MAX_LENGTH}
        placeholder={getGuestDisplayName(t, profile)}
        onChange={(event) => {
          setProfile(setGuestProfileName(event.target.value));
        }}
        onBlur={() => {
          if (collapsible) setEditing(false);
        }}
        className="ui-input w-full"
        autoComplete="nickname"
      />
      <p className="mt-1 text-xs text-text-dim">{t('guest.name_hint')}</p>
    </div>
  );
}
