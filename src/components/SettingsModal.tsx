import { RefreshCw, X } from 'lucide-react';
import type { OfpSettings, UiScaleMode, UpdaterState } from '../types/ofp';

interface SettingsModalProps {
  open: boolean;
  settings: OfpSettings;
  liveScaleFactor: number;
  updater: UpdaterState | null;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<OfpSettings>) => void;
  onCheckUpdates: () => void;
}

const SCALE_OPTIONS: { value: UiScaleMode; label: string }[] = [
  { value: 'auto', label: 'Auto (Display)' },
  { value: '0.85', label: '85%' },
  { value: '0.95', label: '95%' },
  { value: '1', label: '100%' },
  { value: '1.1', label: '110%' },
  { value: '1.25', label: '125%' },
  { value: '1.4', label: '140%' },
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

  return (
    <div className="modal-scrim" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-window" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>Settings</h2>
            <div className="k-note" style={{ marginTop: 3 }}>
              OFPX v{updater?.currentVersion || '1.0.1'} · Interactive SimBrief OFP Decoder &amp; Enroute Companion
            </div>
          </div>
          <button type="button" className="topbar-icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          {/* Theme & View Mode */}
          <div className="split-2" style={{ gap: 14 }}>
            <div className="field">
              <span className="field-label">Color Theme</span>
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
              <span className="field-label">View Mode</span>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button
                  type="button"
                  className={`btn btn-sm ${settings.mode === 'decode' ? 'btn-accent' : ''}`}
                  onClick={() => onUpdateSettings({ mode: 'decode' })}
                >
                  Decode
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${settings.mode === 'flight' ? 'btn-accent' : ''}`}
                  onClick={() => onUpdateSettings({ mode: 'flight' })}
                >
                  Flight
                </button>
              </div>
            </div>
          </div>

          {/* Display Auto-Scaler */}
          <div className="field">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="field-label">Display Scale (Auto-Scaler)</span>
              <span className="mono" style={{ fontSize: 12, color: 'var(--accent)', fontWeight: 700 }}>
                Active: {Math.round(liveScaleFactor * 100)}%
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
                  {opt.label}
                </button>
              ))}
            </div>
            <span className="field-hint">
              In Auto mode, the desktop app adjusts zoom automatically to Fullscreen, Ultrawide, 1440p, or 4K with zero overlaps.
            </span>
          </div>

          <div className="rule" />

          {/* SimBrief Default Account */}
          <div className="field">
            <label className="field-label" htmlFor="settings-simbrief-user">
              Saved SimBrief Account (Auto-Fetch on Startup)
            </label>
            <input
              id="settings-simbrief-user"
              type="text"
              className="input mono"
              placeholder="Leave empty for built-in reference OFP"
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
                {updater?.message || 'Silent auto-updates enabled on startup (Desktop app)'}
              </div>
            </div>
            <button type="button" className="btn btn-sm" onClick={onCheckUpdates}>
              <RefreshCw size={13} />
              Check
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
