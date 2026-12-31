import { useId, useState } from 'react';
import { useTranslation } from '../lib/i18n';
import {
  getGuestDisplayName,
  getGuestProfile,
  GUEST_NAME_MAX_LENGTH,
  setGuestProfileName,
} from '../lib/guestProfile';

export default function GuestNameField({ className = '' }: { className?: string }) {
  const { t } = useTranslation();
  const [profile, setProfile] = useState(() => getGuestProfile());
  const inputId = useId();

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
        className="ui-input w-full"
        autoComplete="nickname"
      />
    </div>
  );
}
