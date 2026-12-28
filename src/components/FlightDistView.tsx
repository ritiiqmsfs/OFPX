import { useState } from 'react';
import { BookOpen, Compass, Info, PlaneTakeoff, Wind } from 'lucide-react';
import type { AppLang, AppMode, DecodedOfp } from '../types/ofp';
import { formatHhmm, tr } from '../data/aviationDecoders';

interface FlightDistViewProps {
  ofp: DecodedOfp;
  lang: AppLang;
  mode: AppMode;
}

function formatWindComp(kt: number): string {
  const abs = String(Math.abs(kt)).padStart(3, '0');
  return kt < 0 ? `M${abs}` : `P${abs}`;
}

export function FlightDistView({ ofp, lang, mode }: FlightDistViewProps) {
  const [selectedIdTopic, setSelectedIdTopic] = useState<'iata' | 'icao' | 'reg'>('iata');
  const isDecode = mode === 'decode';
  const d = ofp.distances;
  const maxDist = Math.max(d.greatCircleNm, d.flightPlanNm, d.airDistanceNam, 1);
  const flightHours = ofp.fuel.tripMin / 60;
  const namCheckWind = Math.round(d.flightPlanNm + -d.avgWindCompKt * flightHours);
  const namCheckTasGs =
    d.avgGsKt > 0 ? Math.round(d.flightPlanNm * (d.avgTasKt / d.avgGsKt)) : d.airDistanceNam;
  const altn = ofp.alternates[0];

  const isLowVisOrigin =
    /\b(0[0-7]\d{2}|FG|FZFG|VV00[0-2]|OVC00[12]|BKN00[12])\b/.test(ofp.origin.metarRaw || '');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Hero Dispatch Header (Exact BriefingX v2 Architectural Band) */}
      <section className="hero-band">
        <div className="hero-band-top">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <div className="hero-eyebrow">
              {ofp.ofpRevision} · {ofp.aircraftName} ({ofp.registration}) · AIRAC {ofp.airac}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className={`tag ${ofp.source === 'simbrief' ? 'tag-ok' : 'tag-accent'}`}>
                {ofp.source === 'simbrief'
                  ? 'SIMBRIEF LIVE OFP'
                  : ofp.source === 'json'
                  ? 'IMPORTED JSON'
                  : tr(lang, 'BEISPIEL-OFP (FSC PDF)', 'SAMPLE OFP (PDF REF)')}
              </span>
              <span className="tag tag-muted">{ofp.flightDateLabel}</span>
            </div>
          </div>

          <div className="hero-route-row">
            <div>
              <div className="hero-icao">
                {ofp.origin.icao}{' '}
                <span style={{ fontSize: '0.52em', color: 'var(--text-3)', fontWeight: 600 }}>
                  / {ofp.origin.iata}
                </span>
              </div>
              <div className="hero-airport-name">{ofp.origin.name}</div>
              <div className="hero-rwy-line">
                RWY {ofp.origin.plannedRunway} · ELEV {ofp.origin.elevationFt} FT · {ofp.sidIdent}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              <svg viewBox="0 0 360 66" width="100%" height="66" aria-label="Flight Profile">
                <line
                  x1="16"
                  y1="54"
                  x2="344"
                  y2="54"
                  stroke="var(--line-strong)"
                  strokeDasharray="3 4"
                />
                <path
                  d="M 22 54 L 88 18 L 272 18 L 338 54"
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                <path
                  d="M 22 54 L 88 18 L 272 18 L 338 54 Z"
                  fill="var(--accent-dim)"
                  opacity="0.5"
                />
                <circle cx="22" cy="54" r="3.5" fill="var(--accent)" />
                <circle cx="88" cy="18" r="3" fill="var(--bg-panel)" stroke="var(--accent)" strokeWidth="2" />
                <circle cx="272" cy="18" r="3" fill="var(--bg-panel)" stroke="var(--accent)" strokeWidth="2" />
                <circle cx="338" cy="54" r="3.5" fill="var(--accent)" />
                <text
                  x="180"
                  y="13"
                  textAnchor="middle"
                  fill="var(--accent)"
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  FL{ofp.initFl} · {d.flightPlanNm.toLocaleString()} NM · ETE{' '}
                  {formatHhmm(ofp.fuel.tripMin)}
                </text>
              </svg>
            </div>

            <div style={{ textAlign: 'right' }}>
              <div className="hero-icao">
                <span style={{ fontSize: '0.52em', color: 'var(--text-3)', fontWeight: 600 }}>
                  {ofp.destination.iata} /{' '}
                </span>
                {ofp.destination.icao}
              </div>
              <div className="hero-airport-name">{ofp.destination.name}</div>
              <div className="hero-rwy-line">
                RWY {ofp.destination.plannedRunway} · ELEV {ofp.destination.elevationFt} FT ·{' '}
                {ofp.starIdent}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Chapter 01: The 3 Names of a Commercial Flight */}
      <section className="panel">
        <div className="panel-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <PlaneTakeoff size={15} color="var(--accent)" />
            <span className="panel-bar-title">
              01 · {tr(lang, 'Flug, drei Identitäten & Kommunikation', 'Flight, Three Identities & Dispatch')}
            </span>
          </div>
          <span className="tag tag-muted">
            SELCAL {ofp.selcal} · ROUTE {ofp.routeName}
          </span>
        </div>

        <div className="split-3" style={{ padding: 16 }}>
          <button
            type="button"
            className={`decode-card ${selectedIdTopic === 'iata' ? 'is-selected' : ''}`}
            onClick={() => setSelectedIdTopic('iata')}
          >
            <div className="decode-card-head">
              <span className="k-label">IATA FLIGHT NO.</span>
              <span className="tag tag-accent">{tr(lang, 'PAX / HANDLING', 'PAX / HANDLING')}</span>
            </div>
            <div className="decode-card-val mono">{ofp.iataFlightNumber}</div>
            <div className="k-note">
              {tr(
                lang,
                `Ticket, Gate-Anzeige, Boarding & Handling-Partner (2-stelliger Code: ${ofp.airlineIata})`,
                `Tickets, gate displays, boarding & ground handling (2-letter IATA code: ${ofp.airlineIata})`
              )}
            </div>
          </button>

          <button
            type="button"
            className={`decode-card ${selectedIdTopic === 'icao' ? 'is-selected' : ''}`}
            onClick={() => setSelectedIdTopic('icao')}
          >
            <div className="decode-card-head">
              <span className="k-label">ICAO CALLSIGN</span>
              <span className="tag tag-ok">{tr(lang, 'NUR ATC-FUNK', 'ATC RADIO ONLY')}</span>
            </div>
            <div className="decode-card-val mono">{ofp.icaoCallsign}</div>
            <div className="k-note">
              {tr(
                lang,
                `Ausschließlich Funkverkehr mit der Flugsicherung (3-stelliger Code: ${ofp.airlineIcao})`,
                `Used exclusively for Air Traffic Control radio comms (3-letter ICAO code: ${ofp.airlineIcao})`
              )}
            </div>
          </button>

          <button
            type="button"
            className={`decode-card ${selectedIdTopic === 'reg' ? 'is-selected' : ''}`}
            onClick={() => setSelectedIdTopic('reg')}
          >
            <div className="decode-card-head">
              <span className="k-label">REGISTRATION / TYPE</span>
              <span className="tag tag-warn">{tr(lang, 'TANKDIENST / TECHNIK', 'FUEL / TECH')}</span>
            </div>
            <div className="decode-card-val mono">
              {ofp.registration} / {ofp.aircraftIcao}
            </div>
            <div className="k-note">
              {tr(
                lang,
                'Bleibt am Flugzeug (Tail/Tragfläche) — zwingend für Tankbestellung & Wartung',
                'Painted on tail & wings — essential for refuelers and maintenance engineers'
              )}
            </div>
          </button>
        </div>

        {isDecode && (
          <div className="explain-box" style={{ margin: '0 16px 16px' }}>
            <BookOpen size={16} color="var(--accent)" style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {selectedIdTopic === 'iata' && (
                <>
                  <strong>
                    {tr(
                      lang,
                      `Warum IATA (${ofp.iataFlightNumber}) statt Callsign im Terminal?`,
                      `Why IATA (${ofp.iataFlightNumber}) instead of Callsign at the terminal?`
                    )}
                  </strong>
                  <p>
                    {tr(
                      lang,
                      `Passagiere, Boarding-Personal und Handling-Partner kennen nur die 2-stellige IATA-Nummer (${ofp.iataFlightNumber}) und 3-stellige Flughafencodes (${ofp.origin.iata}–${ofp.destination.iata}). Weltweit zählt im Cockpit ausschließlich UTC (Z) — Lokalzeit wird nur im Kontakt mit Passagieren verwendet.`,
                      `Passengers, gate agents, and ground handling only recognize the 2-letter IATA number (${ofp.iataFlightNumber}) and 3-letter airport codes (${ofp.origin.iata}–${ofp.destination.iata}). Inside the cockpit, aviation runs strictly on UTC (Z) — local time is only for passengers.`
                    )}
                  </p>
                </>
              )}
              {selectedIdTopic === 'icao' && (
                <>
                  <strong>
                    {tr(
                      lang,
                      `ICAO-Rufzeichen (${ofp.icaoCallsign}) & OFP-Revision (${ofp.ofpRevision})`,
                      `ICAO Callsign (${ofp.icaoCallsign}) & OFP Revision (${ofp.ofpRevision})`
                    )}
                  </strong>
                  <p>
                    {tr(
                      lang,
                      `Alphanumerische Callsigns wie ${ofp.icaoCallsign} verhindern Verwechslungen im Funk („Callsign Confusion“) und sind nur Piloten & ATC bekannt. Die Revisionsnummer (${ofp.ofpRevision}) stellt sicher, dass Crew und Dispatch bei Wetter- oder Flugzeugwechsel über exakt denselben Rechenstand sprechen. SELCAL (${ofp.selcal}) löst im Cockpit ein Signal aus, wenn eine Bodenfunkstelle gezielt über HF/VHF ruft.`,
                      `Alphanumeric callsigns like ${ofp.icaoCallsign} prevent radio callsign confusion and are known only to pilots and ATC. The OFP revision (${ofp.ofpRevision}) guarantees crew and dispatch reference the exact same calculation if weather or tail swaps occur. SELCAL (${ofp.selcal}) alerts the flight deck when ground stations hail the aircraft on HF/VHF.`
                    )}
                  </p>
                </>
              )}
              {selectedIdTopic === 'reg' && (
                <>
                  <strong>
                    {tr(
                      lang,
                      `Registrierung (${ofp.registration}) — Warum der Tankwagen keine Flugnummer kennt`,
                      `Registration (${ofp.registration}) — Why refuelers ignore flight numbers`
                    )}
                  </strong>
                  <p>
                    {tr(
                      lang,
                      `Auf dem Rumpf steht keine Flugnummer, sondern nur ${ofp.registration}. Wenn du ${ofp.fuel.blockFuel.toLocaleString()} ${ofp.fuel.unit} Kerosin bestellst, nennst du dem Tankdienst immer die Registrierung, damit der Sprit im richtigen Flugzeug landet — genauso in der Kommunikation mit der Technik.`,
                      `Flight numbers are never painted on the fuselage — only ${ofp.registration}. When ordering ${ofp.fuel.blockFuel.toLocaleString()} ${ofp.fuel.unit} of Jet-A1, always quote the registration so fuel goes into the right aircraft. Same rule applies when calling maintenance.`
                    )}
                  </p>
                </>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Chapter 01b: DEP / ARR / ALT / ELEV / TKOF ALT */}
      <section className="panel">
        <div className="panel-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Compass size={15} color="var(--accent)" />
            <span className="panel-bar-title">
              01 · {tr(lang, 'Flugplätze, Landing Elevation & Take-off Alternate', 'Airports, Landing Elevation & Take-off Alternate')}
            </span>
          </div>
          <span className={`tag ${ofp.takeoffAlternate || !isLowVisOrigin ? 'tag-ok' : 'tag-warn'}`}>
            {ofp.takeoffAlternate
              ? `TKOF ALT: ${ofp.takeoffAlternate}`
              : isLowVisOrigin
              ? tr(lang, 'TKOF ALT PRÜFEN (LOW VIS)', 'CHECK TKOF ALT (LOW VIS)')
              : tr(lang, 'KEIN TKOF ALT ERFORDERLICH', 'NO TKOF ALT REQUIRED')}
          </span>
        </div>

        <div className="split-4" style={{ border: 'none', borderRadius: 0 }}>
          <div className="grid-cell">
            <span className="k-label">DEP · {ofp.origin.icao}</span>
            <span className="k-value mono">
              RWY {ofp.origin.plannedRunway} · {ofp.origin.elevationFt} FT
            </span>
            <span className="k-note">
              {ofp.origin.name} · TA {ofp.origin.transAltFt.toLocaleString()} ft
            </span>
          </div>

          <div className="grid-cell">
            <span className="k-label">ARR · {ofp.destination.icao}</span>
            <span className="k-value mono">
              RWY {ofp.destination.plannedRunway} · {ofp.destination.elevationFt} FT
            </span>
            <span className="k-note">
              {tr(
                lang,
                `Landing Elev ${ofp.destination.elevationFt} ft (Druckkabine)`,
                `Landing Elev ${ofp.destination.elevationFt} ft (pressurization)`
              )}
            </span>
          </div>

          <div className="grid-cell">
            <span className="k-label">ALT · {altn?.icao || 'NONE'}</span>
            <span className="k-value mono">
              {altn ? `RWY ${altn.runway} · ${altn.distanceNm} NM` : '—'}
            </span>
            <span className="k-note">
              {altn ? `${altn.name} · FL${altn.flightLevel}` : tr(lang, 'Kein Alternate', 'No alternate')}
            </span>
          </div>

          <div className="grid-cell">
            <span className="k-label">TKOF ALT</span>
            <span
              className="k-value mono"
              style={{
                color: ofp.takeoffAlternate
                  ? 'var(--accent)'
                  : isLowVisOrigin
                  ? 'var(--warn)'
                  : 'var(--text-2)',
              }}
            >
              {ofp.takeoffAlternate || tr(lang, 'NICHT GESETZT', 'NONE FILED')}
            </span>
            <span className="k-note">
              {tr(
                lang,
                'Pflicht wenn DEP < Landeminima (CAT I OEI) oder Rückkehr blockiert',
                'Required if DEP < landing minima (CAT I OEI) or return impossible'
              )}
            </span>
          </div>
        </div>

        {isDecode && (
          <div className="explain-box" style={{ margin: 16 }}>
            <Info size={16} color="var(--accent)" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>
                {tr(
                  lang,
                  'Praxiswissen: Landing Elevation & Take-off Alternate Regel',
                  'Cockpit Note: Landing Elevation & Take-off Alternate Rule'
                )}
              </strong>
              <p>
                {tr(
                  lang,
                  `1) ELEV (${ofp.destination.elevationFt} ft für ${ofp.destination.icao}): Falls die Kabinendrucksteuerung die Landing Elevation nicht automatisch aus dem FMS übernimmt, steht der Wert direkt hier im OFP — ohne Karten wälzen. 2) TKOF ALT: Da man beim Start immer mit einem Triebwerksausfall (OEI) rechnet, ist ein Startausweichflugplatz Pflicht, sobald das Wetter am Startplatz unter dem für OEI zulässigen Landeminimum liegt (z. B. CAT II/III ohne OEI-Autoland → TKOF ALT mit mindestens CAT I nötig) oder Performance/Hindernisse eine Rückkehr ausschließen.`,
                  `1) ELEV (${ofp.destination.elevationFt} ft at ${ofp.destination.icao}): If cabin pressurization cannot read Landing Elevation automatically from the FMS, pull it straight from the OFP header. 2) TKOF ALT: Because every takeoff assumes an engine failure (OEI), a Take-off Alternate is legally mandatory whenever origin weather is below OEI landing minima (e.g. CAT II/III without OEI autoland → need CAT I+ alternate) or terrain/performance prevents immediate return.`
                )}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Chapter 02: Speed, Altitude, Perf & The Three Distances */}
      <section className="panel">
        <div className="panel-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Wind size={15} color="var(--accent)" />
            <span className="panel-bar-title">
              02 · {tr(lang, 'Geschwindigkeit, Höhe & die drei Entfernungen', 'Speed, Cruise Level & The Three Distances')}
            </span>
          </div>
          <span className="tag tag-accent">
            CI {ofp.costIndex} · {ofp.speedProfile} · {formatWindComp(d.avgWindCompKt)}
          </span>
        </div>

        <div className="split-4" style={{ border: 'none', borderRadius: 0 }}>
          <div className="grid-cell">
            <span className="k-label">COST INDEX / SPEED</span>
            <span className="k-value mono">
              CI {ofp.costIndex} · {ofp.speedProfile}
            </span>
            <span className="k-note">
              {tr(
                lang,
                'Gewichtung Zeitkosten vs. Spritkosten (niedrig = sparsam, hoch = schnell)',
                'Time cost vs. fuel cost ratio (low = fuel saving, high = faster cruise)'
              )}
            </span>
          </div>

          <div className="grid-cell">
            <span className="k-label">PERF FACTOR</span>
            <span className="k-value mono">
              {ofp.perfFactorPct >= 0 ? '+' : ''}
              {ofp.perfFactorPct.toFixed(1)}%
            </span>
            <span className="k-note">
              {tr(
                lang,
                'Aerodynamische Flottenabweichung (Mehrverbrauch eingepreist)',
                'Airframe drag/burn factor vs. fleet baseline (degradation factored in)'
              )}
            </span>
          </div>

          <div className="grid-cell">
            <span className="k-label">INIT FL / TEMP</span>
            <span className="k-value mono">
              FL{ofp.initFl} / {ofp.initOatC < 0 ? `M${Math.abs(ofp.initOatC)}` : `P${ofp.initOatC}`}
            </span>
            <span className="k-note">
              {tr(
                lang,
                `Erste Reiseflughöhe FL${ofp.initFl}, erwartete OAT ${ofp.initOatC} °C`,
                `Initial cruise FL${ofp.initFl}, forecast OAT ${ofp.initOatC} °C`
              )}
            </span>
          </div>

          <div className="grid-cell">
            <span className="k-label">AVGE WC (WIND COMP)</span>
            <span
              className="k-value mono"
              style={{ color: d.avgWindCompKt < 0 ? 'var(--warn)' : 'var(--ok)' }}
            >
              {formatWindComp(d.avgWindCompKt)} ({Math.abs(d.avgWindCompKt)} kt{' '}
              {d.avgWindCompKt < 0
                ? tr(lang, 'Gegenwind', 'Headwind')
                : tr(lang, 'Rückenwind', 'Tailwind')}
              )
            </span>
            <span className="k-note">
              {tr(
                lang,
                'M = Minus (Gegenwind) · P = Plus (Rückenwind)',
                'M = Minus (Headwind) · P = Plus (Tailwind)'
              )}
            </span>
          </div>
        </div>

        {/* Visual 3-Distance Comparison Bars */}
        <div style={{ padding: 16, borderTop: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <strong style={{ fontSize: 'var(--fs-md)' }}>
              {tr(
                lang,
                '3 Entfernungen für denselben Flug — Warum die Zahlen unterschiedlich sind',
                '3 Distances for the Same Flight — Why Each Number Differs'
              )}
            </strong>
            <span className="mono" style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-3)' }}>
              NAM = NM × (TAS ÷ GS)
            </span>
          </div>

          <div className="dist-bar-list">
            <div className="dist-bar-row">
              <div className="dist-bar-meta">
                <span className="mono" style={{ fontWeight: 700, color: 'var(--text)' }}>
                  TTL G/C DIST
                </span>
                <span className="k-note">
                  {tr(lang, 'Großkreisentfernung (direkte Luftlinie)', 'Great Circle Distance (direct shortest path)')}
                </span>
              </div>
              <div className="dist-bar-track">
                <div
                  className="dist-bar-fill is-muted"
                  style={{ width: `${Math.round((d.greatCircleNm / maxDist) * 100)}%` }}
                />
              </div>
              <span className="dist-bar-val mono">{d.greatCircleNm.toLocaleString()} NM</span>
            </div>

            <div className="dist-bar-row">
              <div className="dist-bar-meta">
                <span className="mono" style={{ fontWeight: 700, color: 'var(--accent)' }}>
                  TTL F/P DIST
                </span>
                <span className="k-note">
                  {tr(
                    lang,
                    `Geplanter Flugweg (+${d.routeOverheadNm} NM / +${d.routeOverheadPct}% länger als Luftlinie)`,
                    `Planned Flight Plan Route (+${d.routeOverheadNm} NM / +${d.routeOverheadPct}% over Great Circle)`
                  )}
                </span>
              </div>
              <div className="dist-bar-track">
                <div
                  className="dist-bar-fill is-accent"
                  style={{ width: `${Math.round((d.flightPlanNm / maxDist) * 100)}%` }}
                />
              </div>
              <span className="dist-bar-val mono" style={{ color: 'var(--accent)' }}>
                {d.flightPlanNm.toLocaleString()} NM
              </span>
            </div>

            <div className="dist-bar-row">
              <div className="dist-bar-meta">
                <span className="mono" style={{ fontWeight: 700, color: d.avgWindCompKt < 0 ? 'var(--warn)' : 'var(--ok)' }}>
                  TTL ADIST (NAM)
                </span>
                <span className="k-note">
                  {d.avgWindCompKt < 0
                    ? tr(
                        lang,
                        'Nautical Air Miles — Gegenwind zwingt dich durch mehr Luftmasse zu fliegen („gegen den Strom“)',
                        'Nautical Air Miles — headwind forces you to fly through more air mass (“swimming upstream”)'
                      )
                    : tr(
                        lang,
                        'Nautical Air Miles — Rückenwind trägt dich durch eine kürzere Luftstrecke („mit dem Strom“)',
                        'Nautical Air Miles — tailwind carries you through less air distance (“swimming downstream”)'
                      )}
                </span>
              </div>
              <div className="dist-bar-track">
                <div
                  className={`dist-bar-fill ${d.avgWindCompKt < 0 ? 'is-warn' : 'is-ok'}`}
                  style={{ width: `${Math.round((d.airDistanceNam / maxDist) * 100)}%` }}
                />
              </div>
              <span
                className="dist-bar-val mono"
                style={{ color: d.avgWindCompKt < 0 ? 'var(--warn)' : 'var(--ok)' }}
              >
                {d.airDistanceNam.toLocaleString()} NAM
              </span>
            </div>
          </div>

          {isDecode && (
            <div className="explain-box">
              <BookOpen size={16} color="var(--accent)" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>
                  {tr(lang, 'Live-Prüfrechnung für deinen Flug:', 'Live Verification Math for Your Flight:')}
                </strong>
                <p className="mono" style={{ fontSize: 'var(--fs-sm)', marginTop: 4 }}>
                  {d.flightPlanNm.toLocaleString()} NM{' '}
                  {d.avgWindCompKt < 0 ? '+' : '−'} {Math.abs(d.avgWindCompKt)} kt ×{' '}
                  {flightHours.toFixed(1)} h ≈ <strong>{namCheckWind.toLocaleString()} NAM</strong>{' '}
                  &nbsp;|&nbsp; {d.flightPlanNm.toLocaleString()} × ({d.avgTasKt} TAS ÷ {d.avgGsKt}{' '}
                  GS) ≈ <strong>{namCheckTasGs.toLocaleString()} NAM</strong>{' '}
                  <span style={{ color: 'var(--text-3)' }}>
                    (OFP: {d.airDistanceNam.toLocaleString()} NAM)
                  </span>
                </p>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
