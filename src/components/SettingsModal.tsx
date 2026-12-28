import { RefreshCw, X } from 'lucide-react';
import type { OfpSettings, UiScaleMode, UpdaterState } from '../types/ofp';
import { tr } from '../data/aviationDecoders';

interface SettingsModalProps {
  open: boolean;
  settings: OfpSettings;
  liveScaleFactor: number;
  updater: UpdaterState | null;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<OfpSettings>) => void;
  onCheckUpdates: () => void;
}

const SCALE_OPTIONS: { value: UiScaleMode; labelDe: string; labelEn: string }[] = [
  { value: 'auto', labelDe: 'Auto (Bildschirm)', labelEn: 'Auto (Display)' },
  { value: '0.85', labelDe: '85%', labelEn: '85%' },
  { value: '0.95', labelDe: '95%', labelEn: '95%' },
  { value: '1', labelDe: '100%', labelEn: '100%' },
  { value: '1.1', labelDe: '110%', labelEn: '110%' },
  { value: '1.25', labelDe: '125%', labelEn: '125%' },
  { value: '1.4', labelDe: '140%', labelEn: '140%' },
];

export function SettingsModal({
  open,
  settings,
  liveScaleFactor,
  updater,
  onClose,
  onUpdateSettings,
  onCheckUpdates,
}: SettingsModalProps) {
  if (!open) return null;
  const lang = settings.lang;

  return (
    <div className="modal-scrim" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-window" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>
              {tr(lang, 'Einstellungen', 'Settings')}
            </h2>
            <div className="k-note" style={{ marginTop: 3 }}>
              OFPX v{updater?.currentVersion || '1.0.0'} ·{' '}
              {tr(lang, 'Interaktiver SimBrief OFP-Decoder & Enroute Companion', 'Interactive SimBrief OFP Decoder & Enroute Companion')}
            </div>
          </div>
          <button type="button" className="topbar-icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          {/* Theme & Language */}
          <div className="split-2" style={{ gap: 14 }}>
            <div className="field">
              <span className="field-label">{tr(lang, 'Farbschema (Theme)', 'Color Theme')}</span>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button
                  type="button"
                  className={`btn btn-sm ${settings.theme === 'dark' ? 'btn-accent' : ''}`}
                  onClick={() => onUpdateSettings({ theme: 'dark' })}
                >
                  Dark Cockpit
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${settings.theme === 'light' ? 'btn-accent' : ''}`}
                  onClick={() => onUpdateSettings({ theme: 'light' })}
                >
                  Bright Day
                </button>
              </div>
            </div>

            <div className="field">
              <span className="field-label">{tr(lang, 'Erklärungssprache', 'Explanation Language')}</span>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button
                  type="button"
                  className={`btn btn-sm ${settings.lang === 'de' ? 'btn-accent' : ''}`}
                  onClick={() => onUpdateSettings({ lang: 'de' })}
                >
                  Deutsch
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${settings.lang === 'en' ? 'btn-accent' : ''}`}
                  onClick={() => onUpdateSettings({ lang: 'en' })}
                >
                  English
                </button>
              </div>
            </div>
          </div>

          {/* Mode */}
          <div className="field">
            <span className="field-label">{tr(lang, 'Ansichtsmodus', 'View Mode')}</span>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button
                type="button"
                className={`btn btn-sm ${settings.mode === 'decode' ? 'btn-accent' : ''}`}
                onClick={() => onUpdateSettings({ mode: 'decode' })}
              >
                {tr(lang, 'Decode-Modus (mit Erklärungen)', 'Decode Mode (with Explanations)')}
              </button>
              <button
                type="button"
                className={`btn btn-sm ${settings.mode === 'flight' ? 'btn-accent' : ''}`}
                onClick={() => onUpdateSettings({ mode: 'flight' })}
              >
                {tr(lang, 'Flight-Modus (kompakt im Cockpit)', 'Flight Mode (Compact Cockpit)')}
              </button>
            </div>
          </div>

          {/* Display Auto-Scaler */}
          <div className="field">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="field-label">{tr(lang, 'UI-Skalierung (Display Auto-Scaler)', 'UI Scaling (Display Auto-Scaler)')}</span>
              <span className="mono" style={{ fontSize: 12, color: 'var(--accent)', fontWeight: 700 }}>
                {tr(lang, 'Aktiv:', 'Active:')} {Math.round(liveScaleFactor * 100)}%
              </span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {SCALE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`btn btn-sm ${settings.uiScale === opt.value ? 'btn-accent' : ''}`}
                  onClick={() => onUpdateSettings({ uiScale: opt.value })}
                >
                  {lang === 'de' ? opt.labelDe : opt.labelEn}
                </button>
              ))}
            </div>
            <span className="field-hint">
              {tr(
                lang,
                'Im Auto-Modus passt die Desktop-App den Zoom automatisch an Fullscreen, Ultrawide, 1440p oder 4K an — ohne Überlappungen.',
                'In Auto mode, the desktop app adjusts zoom automatically to Fullscreen, Ultrawide, 1440p, or 4K with zero overlaps.'
              )}
            </span>
          </div>

          <div className="rule" />

          {/* SimBrief Default Account */}
          <div className="field">
            <label className="field-label" htmlFor="settings-simbrief-user">
              {tr(lang, 'Gespeicherter SimBrief Account (Auto-Fetch beim Start)', 'Saved SimBrief Account (Auto-Fetch on Startup)')}
            </label>
            <input
              id="settings-simbrief-user"
              type="text"
              className="input mono"
              placeholder={tr(lang, 'Leer lassen für FSC-Referenz-OFP', 'Leave empty for built-in FSC sample OFP')}
              value={settings.simbriefUsername}
              onChange={(e) => onUpdateSettings({ simbriefUsername: e.target.value })}
            />
          </div>

          {/* Auto-Updater Status */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              padding: '12px 14px',
              background: 'var(--bg-inset)',
              border: '1px solid var(--line)',
              borderRadius: 'var(--radius)',
            }}
          >
            <div>
              <div className="k-label">AUTO-UPDATER</div>
              <div className="k-note" style={{ marginTop: 2 }}>
                {updater?.message || tr(lang, 'Automatische Updates beim Start aktiv (Desktop-App)', 'Silent auto-updates enabled on startup (Desktop app)')}
              </div>
            </div>
            <button type="button" className="btn btn-sm" onClick={onCheckUpdates}>
              <RefreshCw size={13} />
              {tr(lang, 'Prüfen', 'Check')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
