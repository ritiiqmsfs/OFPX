import { useState } from 'react';
import { AlertTriangle, BookOpen, Clock, Fuel, Scale, SlidersHorizontal } from 'lucide-react';
import type { AppLang, AppMode, DecodedOfp } from '../types/ofp';
import { formatHhmm, tr } from '../data/aviationDecoders';

interface WeightsFuelViewProps {
  ofp: DecodedOfp;
  lang: AppLang;
  mode: AppMode;
}

export function WeightsFuelView({ ofp, lang, mode }: WeightsFuelViewProps) {
  const isDecode = mode === 'decode';
  const w = ofp.weights;
  const f = ofp.fuel;
  const u = w.unit.toUpperCase();

  // Interactive Fuel Sensitivity simulator (Chapter 06)
  const [zfmDeltaKg, setZfmDeltaKg] = useState(0);
  const [flDropSteps, setFlDropSteps] = useState(0); // 0 = planned, 1 = -2000ft, 2 = -4000ft

  // Interactive Tankering calculator (Chapter 05)
  const [returnMinBlock, setReturnMinBlock] = useState(Math.round(f.blockFuel * 0.8));

  // Optional Actual Times logger (Chapter 07)
  const [actOfb, setActOfb] = useState('');
  const [actTof, setActTof] = useState('');
  const [actLdg, setActLdg] = useState('');
  const [actOnb, setActOnb] = useState('');

  // Computed Fuel Sensitivity delta
  const zfmFuelDelta =
    zfmDeltaKg >= 0
      ? Math.round((zfmDeltaKg / 1000) * f.zfmIncr1000KgBurn)
      : Math.round((Math.abs(zfmDeltaKg) / 1000) * f.zfmDecr1000KgBurn);
  const flFuelDelta = flDropSteps * f.fl2000BelowBurn;
  const totalSensFuelDelta = zfmFuelDelta + flFuelDelta;
  const simTripFuel = Math.max(0, f.tripFuel + totalSensFuelDelta);
  const simEetMin =
    flDropSteps === 0
      ? f.tripMin
      : Math.max(15, f.tripMin - flDropSteps * Math.max(1, f.tripMin - f.fl2000BelowEetMin));

  // Tankering calculation: Min Block Fuel for return leg + Trip Fuel of outbound leg
  const tankeringTargetBlock = returnMinBlock + f.tripFuel;
  const tankeringExtraNeeded = Math.max(0, tankeringTargetBlock - f.blockFuel);
  const tankeringExceedsCap = tankeringTargetBlock > f.maxTankCapacity;
  const tankeringExceedsMlw = w.lamPln + tankeringExtraNeeded > w.lamMax;
  const maxSafeTankeringExtra = Math.max(
    0,
    Math.min(f.maxTankCapacity - f.blockFuel, w.lamMargin, w.tomMargin)
  );

  const limiterLabel =
    w.underloadLimiter === 'T'
      ? tr(lang, 'TOM-limitiert (Maximale Startmasse)', 'TOM-limited (Max Take-off Mass)')
      : w.underloadLimiter === 'Z'
      ? tr(lang, 'ZFM-limitiert (Zero Fuel Mass)', 'ZFM-limited (Max Zero Fuel Mass)')
      : tr(lang, 'LAM-limitiert (Maximale Landemasse)', 'LAM-limited (Max Landing Mass)');

  const limiterAdvice =
    w.underloadLimiter === 'T'
      ? tr(
          lang,
          `Bei knapper TOM-Reserve (${w.underloadKg.toLocaleString()} ${u}) vor dem Start besonders prüfen, ob der reale Wind der ATIS / Performance-Rechnung entspricht. +1 kg mehr über MTOW ist unzulässig.`,
          `With tight TOM margin (${w.underloadKg.toLocaleString()} ${u}), verify live wind matches ATIS/performance before takeoff. Exceeding MTOW by even 1 ${u} is illegal.`
        )
      : w.underloadLimiter === 'L'
      ? tr(
          lang,
          `Bei knapper Landemassen-Reserve (${w.underloadKg.toLocaleString()} ${u}) unterwegs ggf. Shortcuts ablehnen oder 1–2 FL tiefer fliegen, um nicht über MLW zu landen (Overweight Landings nur bei Non-Normals!).`,
          `With tight Landing Mass margin (${w.underloadKg.toLocaleString()} ${u}), consider declining shortcuts or flying 1–2 FL lower to burn fuel so you do not arrive above MLW.`
        )
      : tr(
          lang,
          `Strukturelles ZFM-Limit bestimmt den Underload (${w.underloadKg.toLocaleString()} ${u}). Je leerer die Flächentanks, desto größer die Flügelbiegemomente — keine weitere Nutzlast über MZFW laden.`,
          `Structural ZFM sets the underload (${w.underloadKg.toLocaleString()} ${u}). Lighter wing tanks reduce wing-bending relief — no further payload above MZFW.`
        );

  const sumEndurMin = f.tripMin + f.contingencyMin + f.alternateMin + f.finalReserveMin + f.additionalMin;
  const roundingDiff = f.plannedTakeoffMin - sumEndurMin;
  const tankPct = Math.min(100, Math.round((f.blockFuel / Math.max(1, f.maxTankCapacity)) * 100));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Chapter 03: Loading, Mass Limits & Lowest of Three Underload */}
      <section className="panel">
        <div className="panel-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Scale size={15} color="var(--accent)" />
            <span className="panel-bar-title">
              03 · {tr(lang, 'Beladung, Massengrenzen & „Lowest of Three“-Underload', 'Loading, Mass Limits & “Lowest of Three” Underload')}
            </span>
          </div>
          <span className={`tag ${w.underloadKg < 1000 ? 'tag-warn' : 'tag-ok'}`}>
            UNDL {w.underloadKg.toLocaleString()}
            {w.underloadLimiter}
          </span>
        </div>

        <div className="split-4" style={{ border: 'none', borderRadius: 0 }}>
          <div className="grid-cell">
            <span className="k-label">CODES / PAX</span>
            <span className="k-value mono">
              {w.cateringCode} · {w.paxCount} PAX
            </span>
            <span className="k-note">
              {tr(lang, 'Catering-Code & gebuchte Passagiere', 'Catering code & booked passengers')}
            </span>
          </div>
          <div className="grid-cell">
            <span className="k-label">CARGO (SIMBRIEF: BAGS)</span>
            <span className="k-value mono">
              {w.cargoWeight.toLocaleString()} {u}
            </span>
            <span className="k-note">
              {tr(
                lang,
                `SimBrief zeigt hier Gepäck (${w.bagCount} Stk.)`,
                `SimBrief lists passenger baggage here (${w.bagCount} pcs)`
              )}
            </span>
          </div>
          <div className="grid-cell">
            <span className="k-label">PTTL (PAYLOAD)</span>
            <span className="k-value mono">
              {w.pttl.toLocaleString()} {u}
            </span>
            <span className="k-note">
              {tr(lang, 'Planned Total Load (PAX + Gepäck + Fracht)', 'Planned Total Load (PAX + bags + freight)')}
            </span>
          </div>
          <div className="grid-cell">
            <span className="k-label">DOM (DRY OPERATING MASS)</span>
            <span className="k-value mono">
              {w.dom.toLocaleString()} {u}
            </span>
            <span className="k-note">
              {tr(lang, 'Flugzeug + Crew + Catering + Wasser (ohne Fuel)', 'Airframe + crew + catering + water (no fuel)')}
            </span>
          </div>
        </div>

        <div className="split-2" style={{ padding: 16, borderTop: '1px solid var(--line)', alignItems: 'start' }}>
          {/* Mass Limit Table (MAL / PLN / Margin) */}
          <div className="ofp-table-wrap">
            <table className="ofp-table">
              <thead>
                <tr>
                  <th>{tr(lang, 'Masse', 'Mass')} ({u})</th>
                  <th className="num">MAL (Max)</th>
                  <th className="num">PLN (Plan)</th>
                  <th className="num">{tr(lang, 'Reserve', 'Margin')}</th>
                </tr>
              </thead>
              <tbody>
                <tr className={w.underloadLimiter === 'Z' ? 'is-limiting' : ''}>
                  <td>
                    <strong>ZFM</strong> <span className="k-note">Zero Fuel Mass</span>
                  </td>
                  <td className="num mono">{w.zfmMax.toLocaleString()}</td>
                  <td className="num mono">{w.zfmPln.toLocaleString()}</td>
                  <td className="num mono" style={{ color: w.zfmMargin < 0 ? 'var(--danger)' : w.underloadLimiter === 'Z' ? 'var(--warn)' : 'var(--ok)' }}>
                    {w.zfmMargin >= 0 ? '+' : ''}
                    {w.zfmMargin.toLocaleString()} {w.underloadLimiter === 'Z' ? '◀ Z' : ''}
                  </td>
                </tr>
                <tr className={w.underloadLimiter === 'T' ? 'is-limiting' : ''}>
                  <td>
                    <strong>TOM</strong> <span className="k-note">Take-off Mass</span>
                  </td>
                  <td className="num mono">{w.tomMax.toLocaleString()}</td>
                  <td className="num mono">{w.tomPln.toLocaleString()}</td>
                  <td className="num mono" style={{ color: w.tomMargin < 0 ? 'var(--danger)' : w.underloadLimiter === 'T' ? 'var(--warn)' : 'var(--ok)' }}>
                    {w.tomMargin >= 0 ? '+' : ''}
                    {w.tomMargin.toLocaleString()} {w.underloadLimiter === 'T' ? '◀ T' : ''}
                  </td>
                </tr>
                <tr className={w.underloadLimiter === 'L' ? 'is-limiting' : ''}>
                  <td>
                    <strong>LAM</strong> <span className="k-note">Landing Mass</span>
                  </td>
                  <td className="num mono">{w.lamMax.toLocaleString()}</td>
                  <td className="num mono">{w.lamPln.toLocaleString()}</td>
                  <td className="num mono" style={{ color: w.lamMargin < 0 ? 'var(--danger)' : w.underloadLimiter === 'L' ? 'var(--warn)' : 'var(--ok)' }}>
                    {w.lamMargin >= 0 ? '+' : ''}
                    {w.lamMargin.toLocaleString()} {w.underloadLimiter === 'L' ? '◀ L' : ''}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Lowest-of-Three Underload Card */}
          <div className="explain-box" style={{ flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
              <span className="k-label">LOWEST OF THREE · UNDERLOAD</span>
              <span className={`tag ${w.underloadKg < 1000 ? 'tag-warn' : 'tag-ok'}`}>
                {w.underloadKg.toLocaleString()} {u} ({w.underloadLimiter})
              </span>
            </div>
            <div style={{ fontSize: 'var(--fs-md)', fontWeight: 700, color: 'var(--text)' }}>
              {limiterLabel}
            </div>
            <p style={{ margin: 0 }}>{limiterAdvice}</p>
            <div className="mono" style={{ fontSize: 'var(--fs-xs)', color: 'var(--text-3)' }}>
              Z = ZFM · T = Take-off Mass · L = Landing Mass · min({w.zfmMargin.toLocaleString()},{' '}
              {w.tomMargin.toLocaleString()}, {w.lamMargin.toLocaleString()}) ={' '}
              <strong>{w.underloadKg.toLocaleString()} {u}</strong>
            </div>
          </div>
        </div>
      </section>

      {/* Chapters 05 & 06: Fuel Ladder + Sensitivity & Tankering */}
      <div className="split-2" style={{ alignItems: 'start' }}>
        {/* 05 Fuel Ladder */}
        <section className="panel">
          <div className="panel-bar">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Fuel size={15} color="var(--accent)" />
              <span className="panel-bar-title">
                05 · {tr(lang, 'Kraftstoff-Aufschlüsselung', 'Fuel Ladder & Endurance')}
              </span>
            </div>
            <span className="tag tag-accent">
              BLOCK {f.blockFuel.toLocaleString()} {u}
            </span>
          </div>

          <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="ofp-table-wrap">
              <table className="ofp-table">
                <thead>
                  <tr>
                    <th>{tr(lang, 'Position', 'Item')}</th>
                    <th className="num">FUEL ({u})</th>
                    <th className="num">ENDUR</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <strong>TRIP FUEL</strong>
                      {isDecode && (
                        <div className="k-note">
                          {tr(lang, 'Start bis Landung am Ziel', 'Takeoff to touchdown at destination')}
                        </div>
                      )}
                    </td>
                    <td className="num mono">{f.tripFuel.toLocaleString()}</td>
                    <td className="num mono">{formatHhmm(f.tripMin)}</td>
                  </tr>
                  <tr>
                    <td>
                      <strong>CONT {f.contingencyMin} MIN</strong>
                      {isDecode && (
                        <div className="k-note">
                          {tr(lang, 'Reserve für unvorhergesehene Abweichungen', 'Contingency for unforeseen deviations')}
                        </div>
                      )}
                    </td>
                    <td className="num mono">{f.contingencyFuel.toLocaleString()}</td>
                    <td className="num mono">{formatHhmm(f.contingencyMin)}</td>
                  </tr>
                  <tr>
                    <td>
                      <strong>ALT / {ofp.alternates[0]?.icao || 'NONE'}</strong>
                      {isDecode && (
                        <div className="k-note">
                          {tr(lang, 'Go-Around bis Ausweichflugplatz', 'Missed approach to alternate airport')}
                        </div>
                      )}
                    </td>
                    <td className="num mono">{f.alternateFuel.toLocaleString()}</td>
                    <td className="num mono">{formatHhmm(f.alternateMin)}</td>
                  </tr>
                  <tr className="is-critical">
                    <td>
                      <strong>FINAL RES</strong>
                      {isDecode && (
                        <div className="k-note">
                          {tr(
                            lang,
                            'Eiserne 30-Min-Reserve! Gefährdet → „Minimum Fuel“, Anbruch → „Mayday Fuel“',
                            'Iron 30-min reserve! At risk → “Minimum Fuel”, below → “Mayday Fuel”'
                          )}
                        </div>
                      )}
                    </td>
                    <td className="num mono" style={{ color: 'var(--danger)' }}>
                      {f.finalReserveFuel.toLocaleString()}
                    </td>
                    <td className="num mono" style={{ color: 'var(--danger)' }}>
                      {formatHhmm(f.finalReserveMin)}
                    </td>
                  </tr>
                  {f.additionalFuel > 0 && (
                    <tr>
                      <td>
                        <strong>ADDFU</strong>
                        {isDecode && (
                          <div className="k-note">
                            {tr(lang, 'Additional Fuel (z. B. ohne Alternate / Maintenance)', 'Additional required fuel')}
                          </div>
                        )}
                      </td>
                      <td className="num mono">{f.additionalFuel.toLocaleString()}</td>
                      <td className="num mono">{formatHhmm(f.additionalMin)}</td>
                    </tr>
                  )}
                  <tr className="is-subtotal">
                    <td>
                      <strong>PLNTOF</strong>{' '}
                      <span className="k-note">Planned Take-off Fuel</span>
                    </td>
                    <td className="num mono">{f.plannedTakeoffFuel.toLocaleString()}</td>
                    <td className="num mono">{formatHhmm(f.plannedTakeoffMin)}</td>
                  </tr>
                  <tr>
                    <td>
                      <strong>EXTRA / POSS {w.underloadKg}{w.underloadLimiter}</strong>
                      {isDecode && (
                        <div className="k-note">
                          {tr(
                            lang,
                            'Freiwilliger Puffer (begrenzt durch Underload)',
                            'Discretionary buffer (capped by aircraft underload)'
                          )}
                        </div>
                      )}
                    </td>
                    <td className="num mono">{f.extraFuel.toLocaleString()}</td>
                    <td className="num mono">{formatHhmm(f.extraMin)}</td>
                  </tr>
                  <tr>
                    <td>
                      <strong>TAXI</strong>
                      {isDecode && (
                        <div className="k-note">
                          {tr(lang, 'Rollen am Boden bis zur Startbahn', 'Ground taxi burn to departure runway')}
                        </div>
                      )}
                    </td>
                    <td className="num mono">{f.taxiFuel.toLocaleString()}</td>
                    <td className="num mono">{formatHhmm(f.taxiMin)}</td>
                  </tr>
                  <tr className="is-total">
                    <td>
                      <strong>BLOCK FUEL</strong>{' '}
                      <span className="k-note">MTCAP {f.maxTankCapacity.toLocaleString()} {u}</span>
                    </td>
                    <td className="num mono" style={{ color: 'var(--accent)' }}>
                      {f.blockFuel.toLocaleString()}
                    </td>
                    <td className="num mono" style={{ color: 'var(--accent)' }}>
                      {formatHhmm(f.blockMin)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Tank Capacity Bar */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--fs-xs)', marginBottom: 5 }}>
                <span className="k-label">TANK FILL VS. MTCAP</span>
                <span className="mono">
                  {tankPct}% ({f.blockFuel.toLocaleString()} / {f.maxTankCapacity.toLocaleString()} {u})
                </span>
              </div>
              <div className="dist-bar-track">
                <div
                  className={`dist-bar-fill ${tankPct > 95 ? 'is-danger' : 'is-accent'}`}
                  style={{ width: `${tankPct}%` }}
                />
              </div>
            </div>

            {isDecode && roundingDiff !== 0 && (
              <div className="explain-box">
                <AlertTriangle size={15} color="var(--warn)" style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  {tr(
                    lang,
                    `Hinweis zur Endurance-Summe: Einzelzeiten ergeben ${formatHhmm(sumEndurMin)}, PLNTOF zeigt ${formatHhmm(f.plannedTakeoffMin)} (${roundingDiff > 0 ? '+' : ''}${roundingDiff} min Rundungsdifferenz aus internen Nachkommastellen — völlig normal im OFP!).`,
                    `Endurance rounding note: component times sum to ${formatHhmm(sumEndurMin)}, while PLNTOF shows ${formatHhmm(f.plannedTakeoffMin)} (${roundingDiff > 0 ? '+' : ''}${roundingDiff} min internal decimal rounding — completely normal in real OFPs).`
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 06 Fuel Sensitivity & Tankering Simulator */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <section className="panel">
            <div className="panel-bar">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <SlidersHorizontal size={15} color="var(--accent)" />
                <span className="panel-bar-title">
                  06 · {tr(lang, 'Fuel-Sensitivity Simulator („Was wäre wenn?“)', 'Fuel Sensitivity Simulator (“What-If”)')}
                </span>
              </div>
              <span className="tag tag-muted">
                ZFM ±1000: +{f.zfmIncr1000KgBurn} / {f.zfmDecr1000KgBurn}
              </span>
            </div>

            <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="field">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="field-label">
                    {tr(lang, 'ZFW-Änderung (z. B. Last-Minute PAX/Cargo)', 'ZFW Change (e.g. Last-Minute PAX/Cargo)')}
                  </span>
                  <span className="mono" style={{ fontWeight: 700, color: 'var(--accent)' }}>
                    {zfmDeltaKg >= 0 ? '+' : ''}
                    {zfmDeltaKg.toLocaleString()} {u} → {zfmFuelDelta >= 0 ? '+' : ''}
                    {zfmFuelDelta} {u}
                  </span>
                </div>
                <input
                  type="range"
                  min={-3000}
                  max={3000}
                  step={500}
                  value={zfmDeltaKg}
                  onChange={(e) => setZfmDeltaKg(Number(e.target.value))}
                  className="ofp-range"
                />
              </div>

              <div className="field">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="field-label">
                    {tr(lang, 'Niedrigere Reiseflughöhe (ATC Level Cap)', 'Lower Cruise Flight Level (ATC Level Cap)')}
                  </span>
                  <span className="mono" style={{ fontWeight: 700, color: flDropSteps > 0 ? 'var(--warn)' : 'var(--text-2)' }}>
                    FL{ofp.initFl - flDropSteps * 20} ({flFuelDelta > 0 ? `+${flFuelDelta} ${u}` : 'Planned'})
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                  {[0, 1, 2].map((step) => (
                    <button
                      key={step}
                      type="button"
                      className={`btn btn-sm ${flDropSteps === step ? 'btn-accent' : ''}`}
                      onClick={() => setFlDropSteps(step)}
                    >
                      {step === 0 ? `FL${ofp.initFl} (Plan)` : `−${step * 2000} ft (FL${ofp.initFl - step * 20})`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="split-2" style={{ gap: 10 }}>
                <div className="mini-stat-box">
                  <span className="k-label">{tr(lang, 'SIMULIERTER TRIP FUEL', 'SIMULATED TRIP FUEL')}</span>
                  <span
                    className="k-value mono"
                    style={{
                      color:
                        totalSensFuelDelta > 0
                          ? 'var(--warn)'
                          : totalSensFuelDelta < 0
                          ? 'var(--ok)'
                          : 'var(--text)',
                    }}
                  >
                    {simTripFuel.toLocaleString()} {u} ({totalSensFuelDelta >= 0 ? '+' : ''}
                    {totalSensFuelDelta})
                  </span>
                </div>
                <div className="mini-stat-box">
                  <span className="k-label">{tr(lang, 'SIMULIERTE FLUGZEIT (EET)', 'SIMULATED AIRTIME (EET)')}</span>
                  <span className="k-value mono">{formatHhmm(simEetMin)}</span>
                </div>
              </div>

              {isDecode && (
                <div className="explain-box">
                  <BookOpen size={15} color="var(--accent)" style={{ flexShrink: 0, marginTop: 2 }} />
                  <div>
                    {tr(
                      lang,
                      'Physik dahinter: Schwereres Flugzeug → mehr Auftrieb nötig → mehr Widerstand → mehr Schub → mehr Verbrauch. Tiefere Flughöhe (ohne Windwechsel) → etwas schneller (kürzere EET), aber spürbar höherer Verbrauch durch dichtere Luft.',
                      'Physics behind it: Heavier aircraft → more lift needed → more induced drag → more thrust → higher fuel burn. Flying lower (ignoring wind) is slightly faster (shorter EET) but burns more fuel in denser air.'
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Tankering Calculator */}
          <section className="panel">
            <div className="panel-bar">
              <span className="panel-bar-title">
                {tr(lang, 'Tankering-Prüfung (Sprit für Rückflug mittanken)', 'Tankering Check (Carry Return-Leg Fuel)')}
              </span>
              <span className={`tag ${tankeringExceedsCap || tankeringExceedsMlw ? 'tag-danger' : 'tag-ok'}`}>
                {tankeringExceedsCap
                  ? 'OVER MTCAP'
                  : tankeringExceedsMlw
                  ? 'OVER MLW'
                  : tr(lang, 'MÖGLICH', 'FEASIBLE')}
              </span>
            </div>
            <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="field">
                <label className="field-label" htmlFor="tankering-return-input">
                  {tr(
                    lang,
                    `Gewünschter Min. Block Fuel für den Rückflug (${u})`,
                    `Desired Min Block Fuel for Return Leg (${u})`
                  )}
                </label>
                <input
                  id="tankering-return-input"
                  type="number"
                  className="input mono"
                  value={returnMinBlock}
                  step={500}
                  min={0}
                  onChange={(e) => setReturnMinBlock(Math.max(0, Number(e.target.value) || 0))}
                />
              </div>
              <div className="mono" style={{ fontSize: 'var(--fs-sm)', color: 'var(--text-2)' }}>
                {tr(lang, 'Formel:', 'Formula:')} {returnMinBlock.toLocaleString()} + {f.tripFuel.toLocaleString()} (Trip) ={' '}
                <strong style={{ color: 'var(--text)' }}>
                  {tankeringTargetBlock.toLocaleString()} {u}
                </strong>{' '}
                · {tr(lang, 'Max. sicher tankbar (MLW/TOM/MTCAP):', 'Max safe extra (MLW/TOM/MTCAP):')}{' '}
                <strong style={{ color: 'var(--accent)' }}>+{maxSafeTankeringExtra.toLocaleString()} {u}</strong>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Chapter 07: Alternate Info & Block vs Airtime Schedule */}
      <section className="panel">
        <div className="panel-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Clock size={15} color="var(--accent)" />
            <span className="panel-bar-title">
              07 · {tr(lang, 'Ausweichflugplatz (Alternate Info) & Zeitplanung', 'Alternate Info & Block / Airtime Schedule')}
            </span>
          </div>
          {ofp.times.delayVsSchedMin !== 0 && (
            <span className={`tag ${ofp.times.delayVsSchedMin > 0 ? 'tag-warn' : 'tag-ok'}`}>
              {ofp.times.delayVsSchedMin > 0 ? `+${ofp.times.delayVsSchedMin}` : ofp.times.delayVsSchedMin} MIN VS SCHED
            </span>
          )}
        </div>

        <div className="split-2" style={{ padding: 16, alignItems: 'start' }}>
          {/* Alternate Table */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="ofp-table-wrap">
              <table className="ofp-table">
                <thead>
                  <tr>
                    <th>ALTN / RWY</th>
                    <th className="num">DIST</th>
                    <th className="num">COMP / LVL</th>
                    <th className="num">TIME</th>
                    <th className="num">FUEL</th>
                    <th className="num">F.RES</th>
                  </tr>
                </thead>
                <tbody>
                  {ofp.alternates.map((a) => (
                    <tr key={a.icao}>
                      <td>
                        <strong className="mono">
                          {a.icao}/{a.runway}
                        </strong>
                        <div className="k-note">{a.name}</div>
                      </td>
                      <td className="num mono">{a.distanceNm} NM</td>
                      <td className="num mono">
                        {a.windCompKt >= 0 ? `P${String(a.windCompKt).padStart(3, '0')}` : `M${String(Math.abs(a.windCompKt)).padStart(3, '0')}`}
                        /{a.flightLevel}
                      </td>
                      <td className="num mono">{formatHhmm(a.timeMin)}</td>
                      <td className="num mono">{a.fuelBurn.toLocaleString()}</td>
                      <td className="num mono">{a.finalReserve.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {ofp.alternates[0] && (
              <div className="mono-box">
                <span className="k-label" style={{ display: 'block', marginBottom: 4 }}>
                  ALTERNATE ROUTING ({ofp.destination.icao} → {ofp.alternates[0].icao})
                </span>
                {ofp.alternates[0].routeString}
              </div>
            )}
          </div>

          {/* Schedule & Actual Times Logger */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="ofp-table-wrap">
              <table className="ofp-table">
                <thead>
                  <tr>
                    <th>{tr(lang, 'Station', 'Station')}</th>
                    <th className="num">STD / STA</th>
                    <th className="num">ETD / ETA</th>
                    <th className="num">EST TOF/LDG</th>
                    <th className="num">OFB / ONB</th>
                    <th className="num">TOF / LDG</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="mono">
                      <strong>{ofp.origin.icao}</strong>/{ofp.origin.iata}
                    </td>
                    <td className="num mono">{ofp.times.stdUtc}Z</td>
                    <td className="num mono">{ofp.times.etdUtc}Z</td>
                    <td className="num mono">{ofp.times.estTofUtc}Z</td>
                    <td className="num">
                      <input
                        className="mini-time-input mono"
                        placeholder="----"
                        maxLength={4}
                        value={actOfb}
                        onChange={(e) => setActOfb(e.target.value.replace(/\D/g, ''))}
                      />
                    </td>
                    <td className="num">
                      <input
                        className="mini-time-input mono"
                        placeholder="----"
                        maxLength={4}
                        value={actTof}
                        onChange={(e) => setActTof(e.target.value.replace(/\D/g, ''))}
                      />
                    </td>
                  </tr>
                  <tr>
                    <td className="mono">
                      <strong>{ofp.destination.icao}</strong>/{ofp.destination.iata}
                    </td>
                    <td className="num mono">{ofp.times.staUtc}Z</td>
                    <td className="num mono">{ofp.times.etaUtc}Z</td>
                    <td className="num mono">{ofp.times.estLdgUtc}Z</td>
                    <td className="num">
                      <input
                        className="mini-time-input mono"
                        placeholder="----"
                        maxLength={4}
                        value={actOnb}
                        onChange={(e) => setActOnb(e.target.value.replace(/\D/g, ''))}
                      />
                    </td>
                    <td className="num">
                      <input
                        className="mini-time-input mono"
                        placeholder="----"
                        maxLength={4}
                        value={actLdg}
                        onChange={(e) => setActLdg(e.target.value.replace(/\D/g, ''))}
                      />
                    </td>
                  </tr>
                  <tr className="is-subtotal">
                    <td>
                      <strong>HRS</strong>
                    </td>
                    <td className="num mono">{formatHhmm(ofp.times.schedBlockMin)}</td>
                    <td className="num mono">{formatHhmm(ofp.times.estBlockMin)}</td>
                    <td className="num mono">{formatHhmm(ofp.times.estAirMin)}</td>
                    <td className="num mono" colSpan={2} style={{ color: 'var(--text-3)' }}>
                      Taxi Out {ofp.times.taxiOutMin}m · In {ofp.times.taxiInMin}m
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            {isDecode && (
              <div className="explain-box">
                <BookOpen size={15} color="var(--accent)" style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  {tr(
                    lang,
                    'Blockzeit (OFB → ONB) ist operationell relevant und kommt ins Flugbuch. Airtime (TOF → LDG) zählt für Wartungsintervalle. STD/STA sind die Ticketzeiten; ETD/ETA zeigen die reale Erwartung inkl. Gegenwind und Taxi-Puffern.',
                    'Block Time (OFB → ONB) is operationally relevant and logged in your pilot logbook. Airtime (TOF → LDG) is mainly tracked for aircraft maintenance intervals.'
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
