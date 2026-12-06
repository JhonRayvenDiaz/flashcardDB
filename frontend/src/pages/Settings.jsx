import { useEffect, useState } from 'react';
import { Palette, BellRing, Clock3, ShieldCheck, Check, Sun, Moon, Monitor, Save } from 'lucide-react';
import { applyTheme } from '../theme.js';

const STORAGE_KEY = 'flashlearn_preferences';
const defaults = {
  theme: 'light',
  emailUpdates: false,
  browserAlerts: false,
  weeklySummary: true,
  dailyReminder: true,
  reminderTime: '18:00',
  reviewDue: true,
};

function SettingToggle({ label, description, checked, onChange }) {
  return (
    <div className="setting-row"><div><strong>{label}</strong><span>{description}</span></div><button type="button" role="switch" aria-checked={checked} className={`toggle-switch${checked ? ' on' : ''}`} onClick={() => onChange(!checked)}><i /></button></div>
  );
}

export default function Settings() {
  const [preferences, setPreferences] = useState(defaults);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      const next = { ...defaults, ...stored };
      setPreferences(next);
      document.documentElement.dataset.theme = next.theme;
    } catch {
      document.documentElement.dataset.theme = 'light';
    }
  }, []);

  const update = (key, value) => {
    setPreferences((current) => ({ ...current, [key]: value }));
    setSaved(false);
    if (key === 'theme') {
      applyTheme(value);
      // Save the theme right away, so it is still applied after a refresh (no need to press Save)
      try {
        const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...stored, theme: value }));
      } catch {
        // Storage is unavailable: the theme still applies for this visit
      }
    }
  };

  const save = (event) => {
    event.preventDefault();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
    setSaved(true);
  };

  return (
    <div className="page-stack">
      <section className="page-heading-row"><div><span className="eyebrow">MAKE IT YOURS</span><h1>Settings</h1><p>Make FlashLearn work the way you learn.</p></div><button className="button button-primary" onClick={save}><Save size={16} /> Save preferences</button></section>
      {saved && <div className="settings-saved"><Check size={16} /> Your preferences have been saved on this browser.</div>}
      <form onSubmit={save} className="settings-grid">
        <div className="settings-column">
          <section className="panel settings-panel"><div className="settings-panel-title"><span className="settings-title-icon"><Palette size={18} /></span><div><h2>Appearance</h2><p>Choose a comfortable look for studying.</p></div></div>
            <div className="theme-choice-grid">
              <button type="button" className={`theme-choice${preferences.theme === 'light' ? ' selected' : ''}`} onClick={() => update('theme', 'light')}><Sun size={20} /><strong>Light mode</strong><span>{preferences.theme === 'light' ? 'Selected' : 'Choose light mode'}</span></button>
              <button type="button" className={`theme-choice${preferences.theme === 'dark' ? ' selected' : ''}`} onClick={() => update('theme', 'dark')}><Moon size={20} /><strong>Dark mode</strong><span>{preferences.theme === 'dark' ? 'Selected' : 'Choose dark mode'}</span></button>
            </div>
            <div className="device-theme-note"><Monitor size={17} /><span>Theme preference is saved in this browser.</span></div>
          </section>

          <section className="panel settings-panel"><div className="settings-panel-title"><span className="settings-title-icon"><BellRing size={18} /></span><div><h2>Notifications</h2><p>Choose which learning updates you want to see.</p></div></div>
            <SettingToggle label="Email notifications" description="Learning updates in your inbox." checked={preferences.emailUpdates} onChange={(value) => update('emailUpdates', value)} />
            <SettingToggle label="Browser notifications" description="Alerts while FlashLearn is open (permission is not requested yet)." checked={preferences.browserAlerts} onChange={(value) => update('browserAlerts', value)} />
            <SettingToggle label="Weekly progress summary" description="A reminder to review your learning progress." checked={preferences.weeklySummary} onChange={(value) => update('weeklySummary', value)} />
          </section>
        </div>

        <div className="settings-column">
          <section className="panel settings-panel"><div className="settings-panel-title"><span className="settings-title-icon"><Clock3 size={18} /></span><div><h2>Study reminders</h2><p>Set a time that suits your routine.</p></div></div>
            <SettingToggle label="Daily study reminder preference" description="Show your preferred daily reminder setting." checked={preferences.dailyReminder} onChange={(value) => update('dailyReminder', value)} />
            <div className="reminder-time-field"><label htmlFor="reminderTime">Preferred reminder time</label><input id="reminderTime" type="time" value={preferences.reminderTime} onChange={(event) => update('reminderTime', event.target.value)} disabled={!preferences.dailyReminder} /><small>This stores your preferred time; automatic background notifications are not enabled.</small></div>
            <SettingToggle label="Review due cards" description="Keep cards marked Need to Review visible in your study suggestions." checked={preferences.reviewDue} onChange={(value) => update('reviewDue', value)} />
          </section>
          <section className="panel settings-panel account-settings-panel"><div className="settings-panel-title"><span className="settings-title-icon"><ShieldCheck size={18} /></span><div><h2>Account and privacy</h2><p>Your FlashLearn account is protected by authentication.</p></div></div><div className="account-setting-row"><span>Account data</span><strong>Managed by your FlashLearn account</strong></div><div className="account-setting-row"><span>Preference storage</span><strong>This browser</strong></div><p className="settings-note">Study progress, decks, flashcards, and quiz results are stored through the application backend. Appearance and notification preferences are saved locally in this browser. Notification switches are preferences only; email and browser push delivery are not configured yet.</p></section>
        </div>
      </form>
    </div>
  );
}
