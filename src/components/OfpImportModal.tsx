import { useRef, useState } from 'react';
import { BookOpen, CloudDownload, FileUp, Loader2, X } from 'lucide-react';
import type { DecodedOfp } from '../types/ofp';
import { fetchSimbriefOfpRaw } from '../engine/ofpApi';
import { parseSimbriefToDecodedOfp } from '../engine/ofpParser';
import { SAMPLE_PDF_OFP } from '../data/sampleOfp';

interface OfpImportModalProps {
  open: boolean;
  initialUsername: string;
  onClose: () => void;
  onLoadedOfp: (ofp: DecodedOfp, savedUsername?: string) => void;
}

export function OfpImportModal({
  open,
  initialUsername,
  onClose,
  onLoadedOfp,
}: OfpImportModalProps) {
  const [username, setUsername] = useState(initialUsername);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const handleFetchSimbrief = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = username.trim();
    if (!cleaned) {
      setError('Please enter a SimBrief username or numeric Pilot ID.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const raw = await fetchSimbriefOfpRaw(cleaned);
      const parsed = parseSimbriefToDecodedOfp(raw, 'simbrief', cleaned);
      onLoadedOfp(parsed, cleaned);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  const handleJsonUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const text = await file.text();
      const raw = JSON.parse(text) as Record<string, unknown>;
      const parsed = parseSimbriefToDecodedOfp(raw, 'json');
      onLoadedOfp(parsed);
      onClose();
    } catch {
      setError('The selected file is not a valid SimBrief JSON export.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleLoadSample = () => {
    setError(null);
    onLoadedOfp(SAMPLE_PDF_OFP);
    onClose();
  };

  return (
    <div className="modal-scrim" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-window" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>Load SimBrief OFP</h2>
            <div className="k-note" style={{ marginTop: 3 }}>
              Live SimBrief fetch, offline JSON file, or built-in reference OFP (GCFV → EDDH)
            </div>
          </div>
          <button type="button" className="topbar-icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="modal-body">
          <form onSubmit={handleFetchSimbrief} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="field">
              <label className="field-label" htmlFor="simbrief-user-input">
                SimBrief Username or Pilot ID
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  id="simbrief-user-input"
                  type="text"
                  className="input mono"
                  placeholder="e.g. PilotName or 123456"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoFocus
                />
                <button type="submit" className="btn btn-accent" disabled={loading}>
                  {loading ? <Loader2 size={15} className="spin" /> : <CloudDownload size={15} />}
                  {loading ? 'Loading...' : 'Fetch OFP'}
                </button>
              </div>
              <span className="field-hint">
                Your latest SimBrief flight plan will be synced automatically on app startup.
              </span>
            </div>
          </form>

          {error && <div className="notice notice-danger">{error}</div>}

          <div className="rule" />

          <div className="split-2" style={{ gap: 12 }}>
            <button type="button" className="decode-card" onClick={handleLoadSample}>
              <div className="decode-card-head">
                <span className="k-label">REFERENCE OFP</span>
                <BookOpen size={14} color="var(--accent)" />
              </div>
              <div className="mono" style={{ fontWeight: 700, fontSize: 15, color: 'var(--text)' }}>
                DE3455 / CFG78K
              </div>
              <div className="k-note">
                GCFV → EDDH · A320 (D-AICA) · Built-in reference flight plan
              </div>
            </button>

            <button
              type="button"
              className="decode-card"
              onClick={() => fileInputRef.current?.click()}
            >
              <div className="decode-card-head">
                <span className="k-label">OFFLINE JSON</span>
                <FileUp size={14} color="var(--accent)" />
              </div>
              <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text)' }}>
                Open SimBrief JSON File
              </div>
              <div className="k-note">Load a locally saved SimBrief JSON export</div>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              style={{ display: 'none' }}
              onChange={handleJsonUpload}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
