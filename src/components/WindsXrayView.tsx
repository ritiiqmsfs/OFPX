import { useMemo, useState } from 'react';
import { BookOpen, Check, Copy, FileText, Search, Wind } from 'lucide-react';
import type { AppLang, AppMode, DecodedOfp, OfpNavTab } from '../types/ofp';
import { tr } from '../data/aviationDecoders';
import { copyTextToClipboard } from '../engine/ofpApi';

interface WindsXrayViewProps {
  ofp: DecodedOfp;
  lang: AppLang;
  mode: AppMode;
  onJumpTab: (tab: OfpNavTab) => void;
}

export function WindsXrayView({ ofp, lang, mode, onJumpTab }: WindsXrayViewProps) {
  const isDecode = mode === 'decode';
  const [copiedWinds, setCopiedWinds] = useState(false);
  const [copiedRaw, setCopiedRaw] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleCopyCruiseWinds = async () => {
    const cruiseCols = ofp.windMatrix.filter((c) => c.stage === 'CRUISE');
    const lines = cruiseCols.map((col) => {
      const target =
        col.levels.find((l) => l.fl === ofp.initFl) || col.levels[Math.floor(col.levels.length / 2)];
      if (!target) return col.ident;
      const dir = String(target.windDir).padStart(3, '0');
      const spd = String(target.windSpd).padStart(3, '0');
      const temp = target.oatC < 0 ? `-${Math.abs(target.oatC)}` : `+${target.oatC}`;
      return `${col.ident.padEnd(6, ' ')} FL${target.fl}  ${dir}/${spd}  ${temp}C`;
    });
    const ok = await copyTextToClipboard(lines.join('\n'));
    if (ok) {
      setCopiedWinds(true);
      setTimeout(() => setCopiedWinds(false), 1800);
    }
  };

  const handleCopyRaw = async () => {
    const ok = await copyTextToClipboard(ofp.rawPlanText);
    if (ok) {
      setCopiedRaw(true);
      setTimeout(() => setCopiedRaw(false), 1800);
    }
  };

  const rawLines = useMemo(() => ofp.rawPlanText.split('\n'), [ofp.rawPlanText]);
  const queryNorm = searchQuery.trim().toUpperCase();
  const matchCount = useMemo(() => {
    if (!queryNorm) return 0;
    return rawLines.filter((l) => l.toUpperCase().includes(queryNorm)).length;
  }, [rawLines, queryNorm]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Wind Information Matrix (Page 24 of FSC PDF) */}
      <section className="panel">
        <div className="panel-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Wind size={15} color="var(--accent)" />
            <span className="panel-bar-title">
              {tr(lang, 'Höhenwind-Matrix (Wind Information · Climb / Cruise / Descent)', 'Upper Winds Matrix (Climb / Cruise / Descent)')}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="tag tag-warn">JET ≥ 70 KT</span>
            <button type="button" className="btn btn-sm" onClick={handleCopyCruiseWinds}>
              {copiedWinds ? <Check size={13} color="var(--ok)" /> : <Copy size={13} />}
              {copiedWinds ? tr(lang, 'Kopiert', 'Copied') : tr(lang, 'Cruise-Winde kopieren', 'Copy Cruise Winds')}
            </button>
          </div>
        </div>

        <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="wind-matrix-grid">
            {ofp.windMatrix.map((col) => (
              <div
                key={`${col.stage}-${col.ident}`}
                className={`wind-col-card stage-${col.stage.toLowerCase()}`}
              >
                <div className="wind-col-head">
                  <span className="mono" style={{ fontWeight: 700, color: 'var(--text)' }}>
                    {col.ident}
                  </span>
                  <span
                    className={`tag ${
                      col.stage === 'CLIMB'
                        ? 'tag-accent'
                        : col.stage === 'DESCENT'
                        ? 'tag-ok'
                        : 'tag-muted'
                    }`}
                  >
                    {col.stage}
                  </span>
                </div>
                <div className="wind-col-rows">
                  {col.levels.map((lv) => {
                    const isPlanned = col.stage === 'CRUISE' && lv.fl === ofp.initFl;
                    const isJet = lv.windSpd >= 70;
                    return (
                      <div
                        key={lv.fl}
                        className={`wind-lv-row mono ${isPlanned ? 'is-planned' : ''}`}
                      >
                        <span className="wind-lv-fl">FL{lv.fl}</span>
                        <span style={{ color: isJet ? 'var(--warn)' : 'var(--text)' }}>
                          {String(lv.windDir).padStart(3, '0')}/{String(lv.windSpd).padStart(3, '0')}
                        </span>
                        <span style={{ color: 'var(--text-3)' }}>
                          {lv.oatC >= 0 ? `+${lv.oatC}` : lv.oatC}°
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {isDecode && (
            <div className="explain-box">
              <BookOpen size={15} color="var(--accent)" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>
                  {tr(lang, 'Warum diese Wind-Tabelle für Step Climbs & FMC so wertvoll ist', 'Why This Wind Matrix Matters for Step Climbs & FMC Entry')}
                </strong>
                <p>
                  {tr(
                    lang,
                    `Die markierte Zeile (FL${ofp.initFl}) ist deine geplante Reiseflughöhe. Steht über oder unter dir ein deutlich günstigerer Wind (z. B. weniger Gegenwind oder stärkerer Rückenwind bei Jetstreams ≥ 70 kt), kannst du bei ATC frühzeitig einen Step Climb oder ein tieferes Level anfragen — und die Werte per „Cruise-Winde kopieren“ direkt in dein FMC/MCDU übernehmen.`,
                    `The highlighted row (FL${ofp.initFl}) is your planned cruise level. If a level above or below shows significantly less headwind or stronger tailwind (jetstreams ≥ 70 kt flagged amber), request an early step climb or lower level from ATC — and copy the values directly into your FMC/MCDU.`
                  )}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Original-OFP X-Ray View */}
      <section className="panel">
        <div className="panel-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileText size={15} color="var(--accent)" />
            <span className="panel-bar-title">
              {tr(lang, 'Original-OFP „X-Ray View“ & Kapitel-Sprungmarken', 'Original OFP “X-Ray View” & Section Jump Links')}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <div className="xray-search-wrap">
              <Search size={13} color="var(--text-3)" />
              <input
                type="text"
                className="xray-search-input mono"
                placeholder={tr(lang, 'Im OFP suchen (z. B. UNDL, MORA)...', 'Search OFP (e.g. UNDL, MORA)...')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {queryNorm && (
                <span className="mono" style={{ fontSize: 11, color: 'var(--accent)' }}>
                  {matchCount}
                </span>
              )}
            </div>
            <button type="button" className="btn btn-sm" onClick={handleCopyRaw}>
              {copiedRaw ? <Check size={13} color="var(--ok)" /> : <Copy size={13} />}
              {copiedRaw ? tr(lang, 'Kopiert', 'Copied') : tr(lang, 'OFP kopieren', 'Copy OFP')}
            </button>
          </div>
        </div>

        {/* Section Jump Pills */}
        <div
          style={{
            padding: '10px 16px',
            borderBottom: '1px solid var(--line)',
            background: 'var(--bg-inset)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            flexWrap: 'wrap',
          }}
        >
          <span className="k-label">{tr(lang, 'KAPITEL ÖFFNEN:', 'JUMP TO DECODER:')}</span>
          <button type="button" className="pill-btn" onClick={() => onJumpTab('flight')}>
            01–02 Flight & Distances
          </button>
          <button type="button" className="pill-btn" onClick={() => onJumpTab('weights')}>
            03–07 Weights, Fuel & Alternate
          </button>
          <button type="button" className="pill-btn" onClick={() => onJumpTab('navlog')}>
            04 / 08–10 Route & Navlog
          </button>
          <button type="button" className="pill-btn" onClick={() => onJumpTab('fpl')}>
            11 ATC Flight Plan
          </button>
        </div>

        <div style={{ padding: 16 }}>
          <div className="xray-scroll">
            {rawLines.map((line, idx) => {
              const isMatch = Boolean(queryNorm && line.toUpperCase().includes(queryNorm));
              return (
                <div key={idx} className={`xray-line mono ${isMatch ? 'is-match' : ''}`}>
                  <span className="xray-ln">{String(idx + 1).padStart(3, ' ')}</span>
                  <span className="xray-txt">{line || ' '}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
