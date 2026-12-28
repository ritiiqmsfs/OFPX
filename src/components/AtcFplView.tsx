import { useState } from 'react';
import { BookOpen, Check, Copy, FileCode2, Globe2, Radio, ShieldCheck } from 'lucide-react';
import type { AppLang, AppMode, DecodedOfp } from '../types/ofp';
import {
  decodeAftnAddress,
  decodeFirCode,
  EQUIPMENT_CODE_MAP,
  FLIGHT_RULES_MAP,
  FLIGHT_TYPE_MAP,
  parseEquipmentTokens,
  parseSurveillanceTokens,
  PBN_CODE_MAP,
  SURVEILLANCE_CODE_MAP,
  tr,
  WAKE_CATEGORY_MAP,
} from '../data/aviationDecoders';
import { copyTextToClipboard } from '../engine/ofpApi';

interface AtcFplViewProps {
  ofp: DecodedOfp;
  lang: AppLang;
  mode: AppMode;
}

export function AtcFplView({ ofp, lang, mode }: AtcFplViewProps) {
  const isDecode = mode === 'decode';
  const fpl = ofp.atcFpl;
  const [copiedFpl, setCopiedFpl] = useState(false);

  const equipTokens = parseEquipmentTokens(fpl.equipmentCodes);
  const survTokens = parseSurveillanceTokens(fpl.surveillanceCodes);

  const handleCopyFpl = async () => {
    const ok = await copyTextToClipboard(fpl.rawBlock);
    if (ok) {
      setCopiedFpl(true);
      setTimeout(() => setCopiedFpl(false), 1800);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Raw ICAO ATC Flight Plan Block */}
      <section className="panel">
        <div className="panel-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileCode2 size={15} color="var(--accent)" />
            <span className="panel-bar-title">
              11 · {tr(lang, 'ICAO ATC-Flugplan (AFTN-Telegramm)', 'ICAO ATC Flight Plan (AFTN Message)')}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="tag tag-accent">PRIORITY {fpl.priority}</span>
            <button type="button" className="btn btn-sm" onClick={handleCopyFpl}>
              {copiedFpl ? <Check size={13} color="var(--ok)" /> : <Copy size={13} />}
              {copiedFpl ? tr(lang, 'Kopiert', 'Copied') : tr(lang, 'FPL kopieren', 'Copy FPL')}
            </button>
          </div>
        </div>

        <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <pre className="xray-pre" style={{ maxHeight: 230 }}>
            {fpl.rawBlock}
          </pre>

          {isDecode && (
            <div className="explain-box">
              <BookOpen size={15} color="var(--accent)" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>
                  {tr(lang, 'Was ist der Unterschied zwischen OFP und ATC-FPL?', 'OFP vs. ATC Flight Plan — What is the Difference?')}
                </strong>
                <p>
                  {tr(
                    lang,
                    'Der komplette OFP ist für dich im Cockpit (Gewichte, Sprit, Navlog, Alternates). Die Flugsicherung erhält per AFTN-Netzwerk nur diesen kompakten Auszug — mit Priorität FF („Flight Safety Message“) an alle überflogenen FIRs und EUROCONTROL.',
                    'The full OFP is for the flight crew (masses, fuel, navlog, alternates). Air Traffic Control only receives this compact ICAO AFTN message — sent with priority FF (“Flight Safety”) to EUROCONTROL and every overflown FIR.'
                  )}
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* AFTN Recipients & Originator */}
      <section className="panel">
        <div className="panel-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Globe2 size={15} color="var(--accent)" />
            <span className="panel-bar-title">
              {tr(lang, 'AFTN-Empfänger & Absender (Adresszeilen)', 'AFTN Recipients & Originator Addresses')}
            </span>
          </div>
          <span className="tag tag-muted">
            {tr(lang, 'Absender:', 'Originator:')} {fpl.originator}
          </span>
        </div>

        <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="aftn-grid">
            {fpl.aftnAddresses.map((addr) => (
              <div key={addr} className="aftn-card">
                <span className="mono" style={{ fontWeight: 700, color: 'var(--accent)', fontSize: 'var(--fs-sm)' }}>
                  {addr}
                </span>
                <span className="k-note">{decodeAftnAddress(addr, lang)}</span>
              </div>
            ))}
            <div className="aftn-card is-originator">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                <span className="mono" style={{ fontWeight: 700, color: 'var(--ok)', fontSize: 'var(--fs-sm)' }}>
                  {fpl.originator}
                </span>
                <span className="tag tag-ok">ORIGINATOR</span>
              </div>
              <span className="k-note">{decodeAftnAddress(fpl.originator, lang)}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Fields 7–16 Summary Strip */}
      <section className="panel">
        <div className="panel-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Radio size={15} color="var(--accent)" />
            <span className="panel-bar-title">
              {tr(lang, 'ICAO-Felder 7–16: Flugregeln, Flugzeug, Ausrüstung & Transponder', 'ICAO Fields 7–16: Rules, Aircraft, Equipment & Surveillance')}
            </span>
          </div>
          <span className="tag tag-muted mono">
            -{fpl.callsign}-{fpl.flightRules}
            {fpl.flightType} · {fpl.aircraftIcao}/{fpl.wakeCategory}
          </span>
        </div>

        <div className="split-4" style={{ border: 'none', borderRadius: 0 }}>
          <div className="grid-cell">
            <span className="k-label">F7 · CALLSIGN / F8 · RULES</span>
            <span className="k-value mono">
              {fpl.callsign} · {fpl.flightRules}
              {fpl.flightType}
            </span>
            <span className="k-note">
              {FLIGHT_RULES_MAP[fpl.flightRules]?.[lang] || fpl.flightRules} ·{' '}
              {FLIGHT_TYPE_MAP[fpl.flightType]?.[lang] || fpl.flightType}
            </span>
          </div>

          <div className="grid-cell">
            <span className="k-label">F9 · TYPE & WAKE (WTC)</span>
            <span className="k-value mono">
              {fpl.aircraftIcao} / {fpl.wakeCategory}
            </span>
            <span className="k-note">
              {WAKE_CATEGORY_MAP[fpl.wakeCategory]?.[lang] || fpl.wakeCategory}
            </span>
          </div>

          <div className="grid-cell">
            <span className="k-label">F13 · DEP & EOBT</span>
            <span className="k-value mono">
              {fpl.depIcao} · {fpl.eobtUtc}Z
            </span>
            <span className="k-note">
              {tr(lang, 'Estimated Off-Block Time (UTC)', 'Estimated Off-Block Time (UTC)')}
            </span>
          </div>

          <div className="grid-cell">
            <span className="k-label">F16 · DEST / EET / ALTN</span>
            <span className="k-value mono">
              {fpl.destIcao} · {fpl.eetHhmm} · {fpl.altnIcaos.join(' ') || 'NONE'}
            </span>
            <span className="k-note">
              {tr(lang, 'Geplante Gesamtflugzeit (EET) & Alternate', 'Total Estimated Elapsed Time (EET) & Alternate')}
            </span>
          </div>
        </div>

        {/* Field 10a Equipment & Field 10b Surveillance */}
        <div className="split-2" style={{ padding: 16, borderTop: '1px solid var(--line)', alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="k-label">FIELD 10A · COM / NAV EQUIPMENT</span>
              <span className="mono" style={{ fontWeight: 700, color: 'var(--accent)' }}>
                {fpl.equipmentCodes}
              </span>
            </div>
            <div className="code-decode-list">
              {equipTokens.map((tok, i) => (
                <div key={`${tok}-${i}`} className="code-decode-row">
                  <span className="code-badge mono">{tok}</span>
                  <span>
                    {EQUIPMENT_CODE_MAP[tok]?.[lang] ||
                      tr(lang, 'ICAO-Ausrüstungscode', 'ICAO Equipment Code')}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="k-label">FIELD 10B · SURVEILLANCE (TRANSPONDER / ADS)</span>
              <span className="mono" style={{ fontWeight: 700, color: 'var(--ok)' }}>
                /{fpl.surveillanceCodes}
              </span>
            </div>
            <div className="code-decode-list">
              {survTokens.map((tok, i) => (
                <div key={`${tok}-${i}`} className="code-decode-row">
                  <span className="code-badge is-ok mono">{tok}</span>
                  <span>
                    {SURVEILLANCE_CODE_MAP[tok]?.[lang] ||
                      tr(lang, 'Überwachungscode', 'Surveillance Code')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Field 18: PBN, DOF, REG, EET Timeline, OPR, RVR, RMK */}
      <section className="panel">
        <div className="panel-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={15} color="var(--accent)" />
            <span className="panel-bar-title">
              {tr(lang, 'ICAO-Feld 18: PBN-Zulassungen, FIR-Zeiten (EET/) & Zusatzdaten', 'ICAO Field 18: PBN Approvals, FIR Crossings (EET/) & Other Info')}
            </span>
          </div>
          <span className="tag tag-muted mono">
            DOF/{fpl.dof} · REG/{fpl.reg}
          </span>
        </div>

        <div className="split-2" style={{ padding: 16, alignItems: 'start' }}>
          {/* PBN Codes */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="k-label">PBN/ · PERFORMANCE BASED NAVIGATION</span>
              <span className="mono" style={{ fontWeight: 700, color: 'var(--accent)' }}>
                {fpl.pbnCodes.join('') || '—'}
              </span>
            </div>
            <div className="code-decode-list">
              {fpl.pbnCodes.length > 0 ? (
                fpl.pbnCodes.map((p) => (
                  <div key={p} className="code-decode-row">
                    <span className="code-badge mono">{p}</span>
                    <span>{PBN_CODE_MAP[p]?.[lang] || `PBN ${p}`}</span>
                  </div>
                ))
              ) : (
                <div className="k-note">{tr(lang, 'Keine PBN-Codes angegeben.', 'No PBN codes listed.')}</div>
              )}
            </div>
          </div>

          {/* FIR EET Timeline + Meta Fields */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span className="k-label">EET/ · {tr(lang, 'FIR-EINFLUGZEITEN AB START', 'FIR BOUNDARY CROSSING TIMES (FROM TAKEOFF)')}</span>
              {fpl.eetEntries.length > 0 ? (
                <div className="fir-timeline">
                  {fpl.eetEntries.map((entry, idx) => (
                    <div key={`${entry.fir}-${idx}`} className="fir-timeline-item">
                      <span className="mono" style={{ fontWeight: 700, color: 'var(--accent)' }}>
                        +{entry.hhmm.slice(0, 2)}:{entry.hhmm.slice(2, 4)}
                      </span>
                      <span className="mono" style={{ fontWeight: 700 }}>
                        {entry.fir}
                      </span>
                      <span className="k-note">{decodeFirCode(entry.fir, lang)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="k-note">
                  {tr(lang, 'Keine FIR-Grenzübertritte in Feld 18 enthalten.', 'No FIR boundary crossings listed in Field 18.')}
                </div>
              )}
            </div>

            <div className="split-2" style={{ gap: 10 }}>
              <div className="mini-stat-box">
                <span className="k-label">DOF / REG / OPR</span>
                <span className="k-value mono" style={{ fontSize: 'var(--fs-sm)' }}>
                  {fpl.dof} · {fpl.reg} · {fpl.opr}
                </span>
                <span className="k-note">
                  {tr(lang, 'Flugdatum (JJMMTT), Kennzeichen & Betreiber', 'Date of Flight (YYMMDD), Registration & Operator')}
                </span>
              </div>
              <div className="mini-stat-box">
                <span className="k-label">RVR / RMK</span>
                <span className="k-value mono" style={{ fontSize: 'var(--fs-sm)' }}>
                  RVR/{fpl.rvr || '—'} · {fpl.rmk || '—'}
                </span>
                <span className="k-note">
                  {tr(lang, 'Min. zugelassene Pistensichtweite (m) & Bemerkungen', 'Min certified Runway Visual Range (m) & Remarks')}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
