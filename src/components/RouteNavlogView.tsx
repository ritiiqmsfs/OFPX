import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  Compass,
  Copy,
  Gauge,
  Navigation,
  Route,
  Thermometer,
} from 'lucide-react';
import type {
  AppLang,
  AppMode,
  DecodedOfp,
  OfpRouteToken,
  WaypointCheckEntry,
} from '../types/ofp';
import {
  addMinutesToUtc,
  decodeFirCode,
  diffUtcMinutes,
  formatHhmm,
  tr,
} from '../data/aviationDecoders';
import { copyTextToClipboard } from '../engine/ofpApi';

interface RouteNavlogViewProps {
  ofp: DecodedOfp;
  lang: AppLang;
  mode: AppMode;
  atotUtc: string;
  onChangeAtotUtc: (val: string) => void;
  checks: Record<string, WaypointCheckEntry>;
  onUpdateCheck: (key: string, patch: Partial<WaypointCheckEntry>) => void;
}

type NavColTopic = 'mora' | 'avtt' | 'wind' | 'spd' | 'tmp' | 'tp' | 'fuel';

function explainRouteToken(token: OfpRouteToken, lang: AppLang): { title: string; body: string } {
  switch (token.kind) {
    case 'speed_level': {
      const m = token.raw.match(/^([NMK])(\d{4})F(\d{3})$/);
      if (m) {
        const unit = m[1] === 'N' ? 'kt TAS' : m[1] === 'M' ? 'Mach' : 'km/h';
        const spd = m[1] === 'M' ? `0.${m[2].slice(1)}` : `${Number(m[2])} ${unit}`;
        const fl = `FL${m[3]}`;
        return {
          title: `${token.raw} — ${tr(lang, 'Initial Speed & Cruise Level', 'Initial Speed & Cruise Level')}`,
          body: tr(
            lang,
            `N = Knoten (True Airspeed), ${spd}, Ziel-Reiseflughöhe ${fl}. Wird im ATC-Flugplan exakt so übermittelt.`,
            `N = Knots (True Airspeed), ${spd}, initial cruising level ${fl}. Filed identically in the ICAO ATC Flight Plan.`
          ),
        };
      }
      return {
        title: `${token.raw} — Speed / Level`,
        body: tr(
          lang,
          'Geplante Reisegeschwindigkeit und erste Reiseflughöhe.',
          'Planned cruise speed and initial flight level.'
        ),
      };
    }
    case 'sid':
      return {
        title: `${token.raw} — SID (Standard Instrument Departure)`,
        body: tr(
          lang,
          'Standard-Abflugroute vom Startflughafen auf die erste Luftstraße bzw. den ersten Enroute-Wegpunkt.',
          'Standard Instrument Departure connecting the departure runway to the enroute airway structure.'
        ),
      };
    case 'star':
      return {
        title: `${token.raw} — STAR (Standard Terminal Arrival Route)`,
        body: tr(
          lang,
          'Standard-Anflugroute vom letzten Enroute-Wegpunkt in Richtung Endanflug / Initial Approach Fix (IAF).',
          'Standard Terminal Arrival Route guiding the aircraft from the enroute phase toward the Initial Approach Fix (IAF).'
        ),
      };
    case 'dct':
      return {
        title: 'DCT — Direct Routing (Free Route Airspace)',
        body: tr(
          lang,
          'Direkte Verbindung ohne feste Luftstraße — Standard im modernen europäischen Free Route Airspace (FRA), spart Strecke und Kerosin.',
          'Direct leg without a published airway — standard across modern European Free Route Airspace (FRA) to save track miles and fuel.'
        ),
      };
    case 'airway':
      return {
        title: `${token.raw} — ${tr(lang, 'Luftstraße (Airway)', 'Published Airway')}`,
        body: tr(
          lang,
          token.raw.startsWith('U')
            ? 'Upper Airway („U“ = oberer Luftraum, i. d. R. über FL245) — verbindet feste Wegpunkte wie eine Autobahn am Himmel.'
            : 'Veröffentlichte Luftstraße (Airway) zwischen zwei Wegpunkten im Flugplan.',
          token.raw.startsWith('U')
            ? 'Upper Airway (“U” = upper airspace, typically above FL245) — published sky highway connecting waypoints.'
            : 'Published ATS airway segment connecting two waypoints.'
        ),
      };
    default:
      return {
        title: `${token.raw} — ${tr(lang, 'Wegpunkt (Waypoint / Fix)', 'Waypoint / Navigation Fix')}`,
        body: tr(
          lang,
          '5-stelliger RNAV-Fix oder 2–3-stellige Funknavigationshilfe (VOR/NDB) entlang der Route.',
          '5-letter RNAV waypoint or 2–3 letter radio navaid (VOR/NDB) along the planned route.'
        ),
      };
  }
}

export function RouteNavlogView({
  ofp,
  lang,
  mode,
  atotUtc,
  onChangeAtotUtc,
  checks,
  onUpdateCheck,
}: RouteNavlogViewProps) {
  const isDecode = mode === 'decode';
  const [selectedTokenIdx, setSelectedTokenIdx] = useState<number>(0);
  const [copiedRoute, setCopiedRoute] = useState(false);
  const [phaseFilter, setPhaseFilter] = useState<'ALL' | 'CLB' | 'CRZ' | 'DSC'>('ALL');
  const [colTopic, setColTopic] = useState<NavColTopic>('tmp');

  // Interactive ISA Calculator state (initialized to flight's Cruise FL)
  const [isaFl, setIsaFl] = useState<number>(ofp.initFl || 340);
  const [isaOat, setIsaOat] = useState<number>(ofp.initOatC || -50);

  const isaStdTemp = Math.round(15 - 2 * (isaFl / 10));
  const isaDeviation = isaOat - isaStdTemp;
  const typicalTp = useMemo(() => {
    const firstTp = ofp.navlog.find((n) => n.tropopauseFl !== null)?.tropopauseFl;
    return firstTp ?? 380;
  }, [ofp.navlog]);

  const activeToken = ofp.routeTokens[selectedTokenIdx] || ofp.routeTokens[0];
  const tokenExplanation = activeToken ? explainRouteToken(activeToken, lang) : null;

  const filteredNavlog = useMemo(() => {
    if (phaseFilter === 'ALL') return ofp.navlog;
    return ofp.navlog.filter((fix) => fix.phase === phaseFilter);
  }, [ofp.navlog, phaseFilter]);

  const effectiveAtot = atotUtc.replace(/\D/g, '').length === 4 ? atotUtc : ofp.times.estTofUtc;

  const handleCopyRoute = async () => {
    const ok = await copyTextToClipboard(ofp.routeStringFull);
    if (ok) {
      setCopiedRoute(true);
      setTimeout(() => setCopiedRoute(false), 1800);
    }
  };

  const colLegend: Record<NavColTopic, { label: string; title: string; text: string }> = {
    mora: {
      label: 'MORA',
      title: 'MORA — Minimum Off-Route Altitude',
      text: tr(
        lang,
        'Geringste sichere Höhe (in 100 ft, z. B. 33 = 3.300 ft) innerhalb von 10 NM links/rechts der Strecke mit mindestens 1.000 ft (im Gebirge 2.000 ft) Hindernisfreiheit. Kritisch bei Druckabfall oder Triebwerksausfall (Driftdown)!',
        'Minimum safe obstacle-clearance altitude (in hundreds of feet, e.g. 33 = 3,300 ft) within 10 NM either side of track (1,000 ft clearance, 2,000 ft in mountainous terrain). Essential during decompression or engine-out driftdown.'
      ),
    },
    avtt: {
      label: 'AVTT',
      title: 'AVTT — Average True Track',
      text: tr(
        lang,
        'Durchschnittlicher rechtweisender Kurs (bezogen auf geografisch Nord) auf diesem Abschnitt. Achtung: Im Cockpit fliegst du Magnetkurse (Magnetic Track), die je nach Ortsmissweisung (Variation) leicht abweichen.',
        'Average True Track (referenced to True North) across the leg. Note: flight deck displays normally show Magnetic Track, offset by local magnetic variation.'
      ),
    },
    wind: {
      label: 'W/V',
      title: 'W/V — Wind Direction / Velocity',
      text: tr(
        lang,
        'Vorhergesagter Höhenwind am Wegpunkt (Richtung aus der der Wind weht / Geschwindigkeit in Knoten, z. B. 320/068). Im FMC/MCDU als Cruise Winds eingeben für exakte ETA & Fuel-Vorhersage!',
        'Forecast upper-air wind at the fix (true direction FROM / speed in knots, e.g. 320/068). Enter into FMC/MCDU Cruise Winds for accurate fuel and ETA predictions.'
      ),
    },
    spd: {
      label: 'SPD / GS / TAS',
      title: 'SPD (IAS/Mach) · GS · TAS',
      text: tr(
        lang,
        'Im Steig-/Sinkflug steht SPD als Knoten (z. B. 300 kt), im Reiseflug als Machzahl (z. B. 788 = M0.788). TAS = wahre Eigengeschwindigkeit in der Luft, GS = Geschwindigkeit über Grund (TAS ± Windkomponente).',
        'During climb/descent SPD is knots (e.g. 300 kt); in cruise it switches to Mach (e.g. 788 = M0.788). TAS = True Airspeed through air; GS = Groundspeed (TAS ± wind component).'
      ),
    },
    tmp: {
      label: 'TMP (ISA vs OAT)',
      title: tr(lang, 'TMP — Warum Steigflug P/M zeigt, Reiseflug aber −51 °C', 'TMP — Why Climb shows P/M while Cruise shows −51 °C'),
      text: tr(
        lang,
        'Klassische OFP-Falle! In Climb & Descent steht die ISA-Abweichung (P11 = +11 °C wärmer als ISA, M06 = −6 °C kälter als ISA). Sobald du im Cruise bist (FL340), zeigt TMP die echte Außentemperatur OAT (z. B. −51 °C). Faustformel für ISA: 15 − 2 × (FL / 10).',
        'Classic OFP gotcha! During Climb & Descent, TMP shows ISA Deviation (P11 = ISA +11 °C, M06 = ISA −6 °C). Once established in Cruise, TMP switches to actual OAT (e.g. −51 °C). ISA rule of thumb: 15 − 2 × (FL / 10).'
      ),
    },
    tp: {
      label: 'TP (TROPOPAUSE)',
      title: tr(lang, 'TP — Tropopausenhöhe (Wettergrenze)', 'TP — Tropopause Flight Level'),
      text: tr(
        lang,
        'Grenze zwischen Troposphäre (Wetter, Gewitter, Konvektion) und Stratosphäre (ruhige, klare Luft). Fliegst du unterhalb der TP (z. B. FL340 bei TP 380), ist noch mit Wetter/Wolken zu rechnen; nahe der TP droht oft Clear Air Turbulence (CAT).',
        'Boundary between the troposphere (weather, thunderstorms) and stratosphere (smooth air). Cruising below TP means weather can still reach your level; cruising right near TP often brings Clear Air Turbulence (CAT).'
      ),
    },
    fuel: {
      label: 'RF / FU & ETO / ATO',
      title: tr(lang, 'Enroute Fuel-Check & Tank-Leck-Erkennung', 'Enroute Fuel Check & Leak Detection'),
      text: tr(
        lang,
        'RF = Remaining Fuel (Resttreibstoff in Tonnen), FU = Fuel Used (Verbrauch seit Start). Trage unterwegs am Wegpunkt deine echte Zeit (ATO) und FOB (t) ein: OFPX berechnet sofort die Abweichung. Wenn FOB dauerhaft stärker fällt als geplant (≥ 0,4 t), prüfe Wind, Höhe, Anti-Ice oder ein mögliches Tank-Leck!',
        'RF = Remaining Fuel (tonnes), FU = Fuel Used since takeoff. Log your Actual Time Over (ATO) and live FOB (t) at each fix: OFPX flags schedule drift and excess fuel burn (≥ 0.4 t) immediately.'
      ),
    },
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Chapter 04: Interactive Route String & Golden IAF Card */}
      <section className="panel">
        <div className="panel-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Route size={15} color="var(--accent)" />
            <span className="panel-bar-title">
              04 · {tr(lang, 'Routen-Decoder & MCDU-Anflugtipp (IAF)', 'Route String Decoder & MCDU Approach Tip (IAF)')}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="tag tag-muted">{ofp.routeTokens.length} TOKENS</span>
            <button type="button" className="btn btn-sm" onClick={handleCopyRoute}>
              {copiedRoute ? <Check size={13} color="var(--ok)" /> : <Copy size={13} />}
              {copiedRoute ? tr(lang, 'Kopiert', 'Copied') : tr(lang, 'Route kopieren', 'Copy Route')}
            </button>
          </div>
        </div>

        <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Clickable Token Strip */}
          <div className="route-token-strip">
            {ofp.routeTokens.map((tok, idx) => (
              <button
                key={`${tok.raw}-${idx}`}
                type="button"
                className={`route-token kind-${tok.kind} ${idx === selectedTokenIdx ? 'is-active' : ''}`}
                onClick={() => setSelectedTokenIdx(idx)}
              >
                <span className="route-token-kind">{tok.kind === 'speed_level' ? 'SPD/FL' : tok.kind.toUpperCase()}</span>
                <span className="route-token-raw mono">{tok.raw}</span>
              </button>
            ))}
          </div>

          {tokenExplanation && (
            <div className="explain-box">
              <Compass size={16} color="var(--accent)" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>{tokenExplanation.title}</strong>
                <p>{tokenExplanation.body}</p>
              </div>
            </div>
          )}

          {/* Golden IAF / MCDU Tip (Page 18 of FSC PDF) */}
          {ofp.iafCandidate && (
            <div className="iaf-callout">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Navigation size={15} color="var(--ok)" />
                  <strong style={{ color: 'var(--text)' }}>
                    {tr(lang, 'Goldener FMC/MCDU-Praxistipp · Erkannter IAF (Initial Approach Fix)', 'Golden FMC/MCDU Tip · Detected IAF (Initial Approach Fix)')}
                  </strong>
                </div>
                <span className="tag tag-ok mono">
                  ILS {ofp.iafCandidate.runway} · {ofp.iafCandidate.starIdent} · VIA {ofp.iafCandidate.ident}
                </span>
              </div>
              <p style={{ margin: '6px 0 0', fontSize: 'var(--fs-sm)', color: 'var(--text-2)' }}>
                {tr(
                  lang,
                  `Der letzte Wegpunkt vor ${ofp.destination.icao} im Navlog ist ${ofp.iafCandidate.ident}. Genau dieser Punkt ist dein Initial Approach Fix (VIA / Transition) in der MCDU/FMC — so vermeidest du Discontinuities zwischen der STAR (${ofp.iafCandidate.starIdent}) und dem Endanflug auf Bahn ${ofp.iafCandidate.runway}.`,
                  `The final fix before ${ofp.destination.icao} in the navlog is ${ofp.iafCandidate.ident}. Select it as your VIA / Transition in the MCDU/FMC to connect the STAR (${ofp.iafCandidate.starIdent}) cleanly to Runway ${ofp.iafCandidate.runway} without route discontinuities.`
                )}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Chapters 08–10: Interactive Navlog + Enroute Progress & Fuel Monitor */}
      <section className="panel">
        <div className="panel-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Gauge size={15} color="var(--accent)" />
            <span className="panel-bar-title">
              08–10 · {tr(lang, 'Interaktives Navlog, FIR-Grenzen & Enroute Fuel-Monitor', 'Interactive Navlog, FIR Crossings & Enroute Fuel Monitor')}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            {/* Phase Filter */}
            <div className="segmented-pill">
              {(['ALL', 'CLB', 'CRZ', 'DSC'] as const).map((ph) => (
                <button
                  key={ph}
                  type="button"
                  className={`seg-btn ${phaseFilter === ph ? 'active' : ''}`}
                  onClick={() => setPhaseFilter(ph)}
                >
                  {ph === 'ALL'
                    ? tr(lang, `Alle (${ofp.navlog.length})`, `All (${ofp.navlog.length})`)
                    : ph}
                </button>
              ))}
            </div>

            {/* Live ATOT Input */}
            <div className="atot-chip">
              <span className="k-label">ATOT (UTC)</span>
              <input
                type="text"
                className="mini-time-input mono"
                maxLength={4}
                placeholder={ofp.times.estTofUtc}
                value={atotUtc}
                onChange={(e) => onChangeAtotUtc(e.target.value.replace(/\D/g, ''))}
                aria-label="Actual Take-Off Time UTC"
              />
              <span className="mono" style={{ fontSize: 11, color: 'var(--text-3)' }}>
                Z → ETO
              </span>
            </div>
          </div>
        </div>

        {/* Clickable Column Decoder Bar (in Decode mode) */}
        {isDecode && (
          <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--line)', background: 'var(--bg-inset)', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <span className="k-label" style={{ marginRight: 6 }}>
                {tr(lang, 'SPALTEN-DECODER:', 'COLUMN DECODER:')}
              </span>
              {(Object.keys(colLegend) as NavColTopic[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  className={`pill-btn ${colTopic === k ? 'active' : ''}`}
                  onClick={() => setColTopic(k)}
                >
                  {colLegend[k].label}
                </button>
              ))}
            </div>
            <div className="explain-box" style={{ padding: '10px 12px' }}>
              <BookOpen size={15} color="var(--accent)" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>{colLegend[colTopic].title}</strong>
                <p>{colLegend[colTopic].text}</p>
              </div>
            </div>
          </div>
        )}

        {/* Interactive 2-Line Navlog Table */}
        <div className="ofp-table-wrap">
          <table className="ofp-table navlog-table">
            <thead>
              <tr>
                <th>WAYPOINT / AWY / FIR</th>
                <th className="num">MORA</th>
                <th className="num">AVTT</th>
                <th className="num">W/V</th>
                <th className="num">SPD · GS/TAS</th>
                <th className="num">FL · TMP · TP</th>
                <th className="num">DIST (REM/LEG)</th>
                <th className="num">TIME (ETO / ATO)</th>
                <th className="num">FUEL (RF / FU / FOB)</th>
              </tr>
            </thead>
            <tbody>
              {filteredNavlog.map((fix) => {
                const rowKey = `${fix.index}-${fix.ident}`;
                const chk = checks[rowKey] || { atoUtc: '', actualFobTon: '' };
                const eto = addMinutesToUtc(effectiveAtot, fix.accMin);
                const timeDelta = chk.atoUtc.length === 4 ? diffUtcMinutes(chk.atoUtc, eto) : null;
                const parsedFob = chk.actualFobTon.trim() !== '' ? Number(chk.actualFobTon.replace(',', '.')) : null;
                const fuelDelta =
                  parsedFob !== null && Number.isFinite(parsedFob)
                    ? Number((parsedFob - fix.remFuelTon).toFixed(1))
                    : null;
                const fuelLeakWarn = fuelDelta !== null && fuelDelta <= -0.4;

                return (
                  <tr
                    key={rowKey}
                    className={[
                      fix.isToc || fix.isTod ? 'is-milestone' : '',
                      fix.isIafCandidate ? 'is-iaf' : '',
                      fuelLeakWarn ? 'is-critical' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <strong className="mono">{fix.ident}</strong>
                        <span className={`phase-badge phase-${fix.phase.toLowerCase()}`}>{fix.phase}</span>
                        {fix.isToc && <span className="tag tag-accent">T/C</span>}
                        {fix.isTod && <span className="tag tag-accent">T/D</span>}
                        {fix.isIafCandidate && <span className="tag tag-ok">IAF</span>}
                      </div>
                      <div className="k-note mono" style={{ fontSize: 11 }}>
                        {fix.airway}
                        {fix.firBoundary && (
                          <span
                            className="fir-chip"
                            title={decodeFirCode(fix.firBoundary, lang)}
                          >
                            FIR {fix.firBoundary} · {decodeFirCode(fix.firBoundary, lang).split(' ')[0]}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="num mono">
                      <div>{String(Math.round(fix.moraFt / 100)).padStart(2, '0')}</div>
                      <div className="k-note" style={{ fontSize: 10.5 }}>
                        {fix.moraFt.toLocaleString()} ft
                      </div>
                    </td>

                    <td className="num mono">
                      {fix.avgTrueTrack !== null ? `${String(fix.avgTrueTrack).padStart(3, '0')}°` : '—'}
                    </td>

                    <td className="num mono">
                      <span style={{ color: fix.windSpdKt >= 70 ? 'var(--warn)' : undefined }}>
                        {String(fix.windDirDeg).padStart(3, '0')}/{String(fix.windSpdKt).padStart(3, '0')}
                      </span>
                    </td>

                    <td className="num mono">
                      <div>{fix.isMach ? `M.${fix.spdDisplay}` : `${fix.spdDisplay} kt`}</div>
                      <div className="k-note" style={{ fontSize: 11 }}>
                        {fix.gsKt ?? '—'}/{fix.tasKt ?? '—'}
                      </div>
                    </td>

                    <td className="num mono">
                      <div>
                        <strong>{fix.flDisplay === 'CLB' || fix.flDisplay === 'DSC' ? fix.flDisplay : `FL${fix.flDisplay}`}</strong>{' '}
                        <span
                          className={fix.tempIsIsaDev ? 'temp-isa-badge' : 'temp-oat-badge'}
                          title={
                            fix.tempIsIsaDev
                              ? tr(lang, 'ISA-Abweichung', 'ISA Deviation')
                              : tr(lang, 'Echte Außentemperatur (OAT)', 'Actual OAT')
                          }
                        >
                          {fix.tempDisplay}
                        </span>
                      </div>
                      <div className="k-note" style={{ fontSize: 10.5 }}>
                        {fix.tropopauseFl ? `TP ${fix.tropopauseFl}` : fix.tempIsIsaDev ? 'ISA DEV' : 'OAT °C'}
                      </div>
                    </td>

                    <td className="num mono">
                      <div>{fix.remDistNm.toLocaleString()} NM</div>
                      <div className="k-note" style={{ fontSize: 11 }}>
                        +{fix.legDistNm} NM
                      </div>
                    </td>

                    <td className="num mono">
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 5 }}>
                        <span>{eto}Z</span>
                        <input
                          type="text"
                          className="mini-time-input mono"
                          maxLength={4}
                          placeholder="ATO"
                          value={chk.atoUtc}
                          onChange={(e) =>
                            onUpdateCheck(rowKey, { atoUtc: e.target.value.replace(/\D/g, '') })
                          }
                          aria-label={`ATO at ${fix.ident}`}
                        />
                      </div>
                      <div className="k-note" style={{ fontSize: 10.5 }}>
                        {formatHhmm(fix.accMin)} (+{fix.legMin}m)
                        {timeDelta !== null && (
                          <span
                            style={{
                              marginLeft: 6,
                              fontWeight: 700,
                              color:
                                Math.abs(timeDelta) <= 2
                                  ? 'var(--ok)'
                                  : timeDelta > 2
                                  ? 'var(--warn)'
                                  : 'var(--accent)',
                            }}
                          >
                            {timeDelta >= 0 ? `+${timeDelta}m` : `${timeDelta}m`}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="num mono">
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 5 }}>
                        <span>
                          <strong>{fix.remFuelTon.toFixed(1)}</strong> / {fix.fuelUsedTon.toFixed(1)}t
                        </span>
                        <input
                          type="text"
                          className="mini-time-input mono"
                          maxLength={5}
                          placeholder="FOB"
                          value={chk.actualFobTon}
                          onChange={(e) =>
                            onUpdateCheck(rowKey, {
                              actualFobTon: e.target.value.replace(/[^0-9.,]/g, ''),
                            })
                          }
                          aria-label={`Actual FOB at ${fix.ident}`}
                        />
                      </div>
                      {fuelDelta !== null && (
                        <div
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            color: fuelLeakWarn
                              ? 'var(--danger)'
                              : fuelDelta < -0.1
                              ? 'var(--warn)'
                              : 'var(--ok)',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          {fuelLeakWarn && <AlertTriangle size={11} />}
                          {fuelDelta >= 0 ? `+${fuelDelta.toFixed(1)} t` : `${fuelDelta.toFixed(1)} t`}
                          {fuelLeakWarn && tr(lang, ' · HOHER VERBRAUCH!', ' · HIGH BURN!')}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Interactive ISA & Tropopause Calculator (Chapter 09) */}
      <section className="panel">
        <div className="panel-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Thermometer size={15} color="var(--accent)" />
            <span className="panel-bar-title">
              09 · {tr(lang, 'Interaktiver ISA- & Tropopausen-Rechner', 'Interactive ISA & Tropopause Calculator')}
            </span>
          </div>
          <span className="tag tag-muted mono">ISA = 15 − 2 × (FL ÷ 10)</span>
        </div>

        <div className="split-2" style={{ padding: 16, alignItems: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="field">
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span className="field-label">{tr(lang, 'Flugfläche (FL)', 'Flight Level (FL)')}</span>
                <span className="mono" style={{ fontWeight: 700, color: 'var(--accent)' }}>
                  FL{isaFl} ({(isaFl * 100).toLocaleString()} ft)
                </span>
              </div>
              <input
                type="range"
                min={100}
                max={430}
                step={10}
                value={isaFl}
                onChange={(e) => setIsaFl(Number(e.target.value))}
                className="ofp-range"
              />
            </div>

            <div className="field">
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span className="field-label">{tr(lang, 'Gemessene OAT (°C)', 'Actual OAT (°C)')}</span>
                <span className="mono" style={{ fontWeight: 700 }}>
                  {isaOat} °C
                </span>
              </div>
              <input
                type="range"
                min={-70}
                max={15}
                step={1}
                value={isaOat}
                onChange={(e) => setIsaOat(Number(e.target.value))}
                className="ofp-range"
              />
            </div>
          </div>

          <div className="split-3" style={{ gap: 10 }}>
            <div className="mini-stat-box">
              <span className="k-label">ISA STANDARD</span>
              <span className="k-value mono">{isaStdTemp} °C</span>
              <span className="k-note">15 − 2 × {isaFl / 10}</span>
            </div>
            <div className="mini-stat-box">
              <span className="k-label">ISA DEVIATION</span>
              <span
                className="k-value mono"
                style={{
                  color:
                    isaDeviation > 8
                      ? 'var(--warn)'
                      : isaDeviation < -8
                      ? 'var(--accent)'
                      : 'var(--ok)',
                }}
              >
                {isaDeviation >= 0 ? `ISA +${isaDeviation}` : `ISA ${isaDeviation}`} °C
              </span>
              <span className="k-note">
                {isaDeviation >= 0
                  ? tr(lang, `OFP-Code: P${String(isaDeviation).padStart(2, '0')}`, `OFP code: P${String(isaDeviation).padStart(2, '0')}`)
                  : tr(lang, `OFP-Code: M${String(Math.abs(isaDeviation)).padStart(2, '0')}`, `OFP code: M${String(Math.abs(isaDeviation)).padStart(2, '0')}`)}
              </span>
            </div>
            <div className="mini-stat-box">
              <span className="k-label">VS. TROPOPAUSE</span>
              <span className="k-value mono">TP FL{typicalTp}</span>
              <span className="k-note">
                {isaFl < typicalTp - 20
                  ? tr(lang, 'Troposphäre (Wetter)', 'Troposphere (wx)')
                  : Math.abs(isaFl - typicalTp) <= 20
                  ? tr(lang, 'Nahe TP (CAT-Zone)', 'Near TP (CAT zone)')
                  : tr(lang, 'Stratosphäre (ruhig)', 'Stratosphere (smooth)')}
              </span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
