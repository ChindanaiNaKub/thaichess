import { useEffect, useState } from 'react';
import type { StreakReminderSettings } from '@shared/reminders';
import { useTranslation } from '../lib/i18n';

function currentTimezoneOffsetMinutes(): number {
  return -new Date().getTimezoneOffset();
}

export default function StreakReminderSetting() {
  const { t } = useTranslation();
  const [settings, setSettings] = useState<StreakReminderSettings | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/streak/reminder')
      .then(async (response) => (response.ok ? await response.json() as StreakReminderSettings : null))
      .then((data) => {
        if (!cancelled) setSettings(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const save = async (next: StreakReminderSettings) => {
    const payload = { ...next, timezoneOffsetMinutes: currentTimezoneOffsetMinutes() };
    setSettings(payload);
    setSaved(false);
    try {
      const response = await fetch('/api/streak/reminder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (response.ok) {
        setSettings(await response.json() as StreakReminderSettings);
        setSaved(true);
      }
    } catch {
      /* keep the optimistic state; the next visit re-reads the server */
    }
  };

  if (!settings) return null;

  return (
    <section className="space-y-3 border-t border-surface-hover/70 pt-8" data-testid="streak-reminder-setting">
      <h2 className="text-xl font-bold text-text-bright">{t('account.reminder_title')}</h2>
      <p className="max-w-2xl text-sm leading-6 text-text-dim">{t('account.reminder_desc')}</p>
      <label className="flex cursor-pointer items-center gap-2 text-sm text-text-bright">
        <input
          type="checkbox"
          checked={settings.enabled}
          onChange={(event) => {
            void save({ ...settings, enabled: event.target.checked });
          }}
        />
        {t('account.reminder_enable')}
      </label>
      {settings.enabled ? (
        <label className="flex items-center gap-2 text-sm text-text-dim">
          {t('account.reminder_time_label')}
          <select
            value={settings.hour}
            onChange={(event) => {
              void save({ ...settings, hour: Number(event.target.value) });
            }}
            className="rounded-lg border border-surface-hover bg-surface px-2 py-1 text-sm text-text-bright"
          >
            {Array.from({ length: 24 }, (_, hour) => (
              <option key={hour} value={hour}>
                {String(hour).padStart(2, '0')}:00
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {saved ? <p className="text-xs text-text-dim">{t('account.reminder_saved')}</p> : null}
    </section>
  );
}
