import type {
  DecodedOfp,
  OfpAlternate,
  OfpAtcFpl,
  OfpNavFix,
  OfpRouteToken,
  OfpWindColumn,
  WeightUnit,
} from '../types/ofp';
import { formatHhmmCompact, parsePbnTokens } from '../data/aviationDecoders';

function asObj(v: unknown): Record<string, unknown> {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

function asArray(v: unknown): Record<string, unknown>[] {
  if (Array.isArray(v)) return v.map(asObj);
  if (v && typeof v === 'object') return [asObj(v)];
  return [];
}

function s(v: unknown, fallback = ''): string {
  if (v === null || v === undefined) return fallback;
  if (typeof v === 'object') return fallback;
  return String(v).trim() || fallback;
}

function n(v: unknown, fallback = 0): number {
  if (v === null || v === undefined || v === '') return fallback;
  const num = Number(v);
  return Number.isFinite(num) ? num : fallback;
}

function secToUtcHhmm(epochSec: number): string {
  if (!epochSec || epochSec < 1_000_000) return '----';
  const d = new Date(epochSec * 1000);
  return `${String(d.getUTCHours()).padStart(2, '0')}${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

function tokenizeRoute(
  routeStr: string,
  sidIdent: string,
  starIdent: string
): OfpRouteToken[] {
  const parts = routeStr.trim().split(/\s+/).filter(Boolean);
  const sidUp = sidIdent.toUpperCase();
  const starUp = starIdent.toUpperCase();

  return parts.map((raw, idx) => {
    const up = raw.toUpperCase();
    if (idx === 0 && /^[NMK]\d{3,4}[FSA]\d{3,4}$/.test(up)) {
      return { raw: up, kind: 'speed_level' };
    }
    if (up === 'DCT') return { raw: up, kind: 'dct' };
    if (sidUp && (up === sidUp || up.startsWith(`${sidUp}/`))) return { raw: up, kind: 'sid' };
    if (starUp && (up === starUp || up.startsWith(`${starUp}/`))) return { raw: up, kind: 'star' };
    // Classic airways: e.g. N873, M105, UN850, UL984, Y163, Q230, J60, V12, T150
    if (/^[A-Z]{1,2}\d{1,4}$/.test(up) && idx > 0 && idx < parts.length - 1) {
      return { raw: up, kind: 'airway' };
    }
    return { raw: up, kind: 'waypoint' };
  });
}

function parseAtcFpl(
  rawAtc: Record<string, unknown>,
  rawGeneral: Record<string, unknown>,
  rawOrigin: Record<string, unknown>,
  rawDest: Record<string, unknown>,
  rawAircraft: Record<string, unknown>,
  altnIcaos: string[],
  eetMin: number
): OfpAtcFpl {
  const rawBlock = s(rawAtc.flightplan_text);
  const callsign = s(rawAtc.callsign, `${s(rawGeneral.icao_airline)}${s(rawGeneral.flight_number)}`);
  const flightRules = s(rawAtc.flight_rules, 'I');
  const flightType = s(rawAtc.flight_type, 'S');
  const aircraftIcao = s(rawAircraft.icaocode, 'A320').toUpperCase();
  const wakeCategory = s(rawAircraft.cat, 'M').toUpperCase();

  const equipFull = s(rawAircraft.equip, 'SDE3FGHIRWY/LB1');
  const [equipmentCodes = 'SDE3FGHIRWY', surveillanceCodes = 'LB1'] = equipFull.split('/');

  const depIcao = s(rawOrigin.icao_code, '----').toUpperCase();
  const destIcao = s(rawDest.icao_code, '----').toUpperCase();
  const eobtUtc = s(rawAtc.initial_time) || secToUtcHhmm(n(rawAtc.eobt, 0));
  const speedLevel = `${s(rawAtc.initial_spd_unit, 'N')}${String(Math.round(n(rawAtc.initial_spd, 450))).padStart(4, '0')}${s(rawAtc.initial_alt_unit, 'F')}${String(Math.round(n(rawAtc.initial_alt, 340))).padStart(3, '0')}`;
  const routeString = s(rawAtc.route || rawGeneral.route);
  const eetHhmm = formatHhmmCompact(eetMin);
  const field18Raw = s(rawAtc.section18);

  // Extract AFTN addresses from flightplan_text header if present
  const aftnAddresses: string[] = [];
  let priority = 'FF';
  let originator = 'SIMBRIEF';
  if (rawBlock) {
    const lines = rawBlock.split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('(FPL-')) break;
      if (trimmed.startsWith('FF ') || trimmed.startsWith('GG ') || trimmed.startsWith('DD ')) {
        priority = trimmed.slice(0, 2);
        const tokens = trimmed.slice(3).trim().split(/\s+/);
        for (const tk of tokens) {
          if (/^[A-Z]{8}$/.test(tk)) aftnAddresses.push(tk);
        }
      } else if (/^[A-Z]{8}(\s+[A-Z]{8})*$/.test(trimmed)) {
        const tokens = trimmed.split(/\s+/);
        if (tokens.length === 1 && aftnAddresses.length > 0) {
          originator = tokens[0];
        } else {
          aftnAddresses.push(...tokens);
        }
      }
    }
  }

  // Extract Field 18 key/values
  const pbnMatch = field18Raw.match(/PBN\/([A-Z0-9]+)/i);
  const dofMatch = field18Raw.match(/DOF\/(\d{6})/i);
  const regMatch = field18Raw.match(/REG\/([A-Z0-9]+)/i);
  const oprMatch = field18Raw.match(/OPR\/([A-Z0-9]+)/i);
  const rvrMatch = field18Raw.match(/RVR\/(\d+)/i);
  const rmkMatch = field18Raw.match(/RMK\/(.+?)(?:\s+[A-Z]{3}\/|$)/i);
  const eetBlockMatch = field18Raw.match(/EET\/((?:[A-Z]{4}\d{4}\s*)+)/i);

  const eetEntries: { fir: string; hhmm: string }[] = [];
  if (eetBlockMatch) {
    const pairs = eetBlockMatch[1].trim().split(/\s+/);
    for (const pair of pairs) {
      const m = pair.match(/^([A-Z]{4})(\d{4})$/);
      if (m) eetEntries.push({ fir: m[1], hhmm: m[2] });
    }
  }

  // Populate default AFTN list from EET FIRs if SimBrief layout omitted AFTN header
  if (aftnAddresses.length === 0 && eetEntries.length > 0) {
    const seen = new Set<string>();
    for (const e of eetEntries) {
      const addr = `${e.fir}ZQZX`;
      if (!seen.has(addr)) {
        seen.add(addr);
        aftnAddresses.push(addr);
      }
    }
  }

  const reconstructedRaw =
    rawBlock ||
    `${priority} ${aftnAddresses.join(' ')}\n       ${originator}\n(FPL-${callsign}-${flightRules}${flightType}\n-${aircraftIcao}/${wakeCategory}-${equipmentCodes}/${surveillanceCodes}\n-${depIcao}${eobtUtc}\n-${speedLevel} ${routeString}\n-${destIcao}${eetHhmm} ${altnIcaos.join(' ')}\n-${field18Raw})`;

  return {
    rawBlock: reconstructedRaw,
    priority,
    aftnAddresses,
    originator,
    callsign,
    flightRules,
    flightType,
    aircraftIcao,
    wakeCategory,
    equipmentCodes,
    surveillanceCodes,
    depIcao,
    eobtUtc: eobtUtc || '----',
    speedLevel,
    routeString,
    destIcao,
    eetHhmm,
    altnIcaos,
    field18Raw,
    pbnCodes: pbnMatch ? parsePbnTokens(pbnMatch[1]) : [],
    dof: dofMatch ? dofMatch[1] : '',
    reg: regMatch ? regMatch[1] : s(rawAircraft.reg).replace(/-/g, ''),
    eetEntries,
    opr: oprMatch ? oprMatch[1] : s(rawGeneral.icao_airline),
    rvr: rvrMatch ? rvrMatch[1] : '',
    rmk: rmkMatch ? rmkMatch[1].trim() : '',
  };
}

function stripHtmlToPlainOfp(html: string): string {
  if (!html) return '';
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|tr|h[1-6]|pre)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function parseSimbriefToDecodedOfp(
  raw: Record<string, unknown>,
  source: 'simbrief' | 'json' = 'simbrief',
  simbriefUser?: string
): DecodedOfp {
  const params = asObj(raw.params);
  const general = asObj(raw.general);
  const aircraft = asObj(raw.aircraft);
  const originObj = asObj(raw.origin);
  const destObj = asObj(raw.destination);
  const altnRaw = asArray(raw.alternate);
  const weights = asObj(raw.weights);
  const fuel = asObj(raw.fuel);
  const times = asObj(raw.times);
  const atc = asObj(raw.atc);
  const navlogObj = asObj(raw.navlog);
  const fixesRaw = asArray(navlogObj.fix);
  const textObj = asObj(raw.text);
  const tkofAltnObj = asObj(raw.takeoff_alternate);

  const unitRaw = s(params.units, 'kgs').toLowerCase();
  const unit: WeightUnit = unitRaw.startsWith('lb') ? 'lbs' : 'kgs';

  const airlineIcao = s(general.icao_airline).toUpperCase();
  const airlineIata = s(general.iata_airline || airlineIcao.slice(0, 2)).toUpperCase();
  const flightNum = s(general.flight_number);
  const icaoCallsign = s(atc.callsign) || `${airlineIcao}${flightNum}` || 'FLIGHT';
  const iataFlightNumber = airlineIata && flightNum ? `${airlineIata}${flightNum}` : icaoCallsign;

  const initAltFt = Math.round(n(general.initial_altitude, 34000));
  const initFl = Math.round(initAltFt / 100);
  const avgWindCompKt = Math.round(n(general.avg_wind_comp, 0));
  const avgTempDevC = Math.round(n(general.avg_temp_dev, 0));
  const initOatC = Math.round(15 - 2 * (initFl / 10) + avgTempDevC);

  const gcDist = Math.round(n(general.gc_distance, 0));
  const fpDist = Math.round(n(general.route_distance, gcDist));
  const airDist = Math.round(n(general.air_distance, fpDist));
  const routeOverheadNm = Math.max(0, fpDist - gcDist);
  const routeOverheadPct = gcDist > 0 ? Math.round((routeOverheadNm / gcDist) * 1000) / 10 : 0;

  const avgTasKt = Math.round(n(general.cruise_tas, 450));
  const avgGsKt = Math.max(120, avgTasKt + avgWindCompKt);

  // Weights & Lowest-of-Three Underload
  const paxCount = Math.round(n(weights.pax_count, 0));
  const paxWeightEach = Math.round(n(weights.pax_weight, unit === 'kgs' ? 84 : 185));
  const bagCount = Math.round(n(weights.bag_count, paxCount));
  const bagWeightEach = n(weights.bag_weight, unit === 'kgs' ? 20 : 44);
  const bagWeightTotal = Math.round(bagCount * bagWeightEach);
  const cargoWeight = Math.round(n(weights.cargo, 0));
  const pttl = Math.round(n(weights.payload, paxCount * paxWeightEach + bagWeightTotal + cargoWeight));
  const dom = Math.round(n(weights.oew, 44000));
  const zfmMax = Math.round(n(weights.max_zfw, dom + pttl + 3000));
  const zfmPln = Math.round(n(weights.est_zfw, dom + pttl));
  const tomMax = Math.round(n(weights.max_tow, zfmMax + 14000));
  const tomPln = Math.round(n(weights.est_tow, zfmPln + n(fuel.plan_takeoff, 8000)));
  const lamMax = Math.round(n(weights.max_ldw, zfmMax + 5000));
  const lamPln = Math.round(n(weights.est_ldw, tomPln - n(fuel.enroute_burn, 4000)));

  const zfmMargin = zfmMax - zfmPln;
  const tomMargin = tomMax - tomPln;
  const lamMargin = lamMax - lamPln;
  const minMargin = Math.min(zfmMargin, tomMargin, lamMargin);
  const underloadLimiter: 'Z' | 'T' | 'L' =
    minMargin === zfmMargin ? 'Z' : minMargin === lamMargin ? 'L' : 'T';

  // Fuel & Endurance
  const tripFuel = Math.round(n(fuel.enroute_burn, 0));
  const tripMin = Math.round(n(times.est_time_enroute, 0) / 60);
  const contingencyFuel = Math.round(n(fuel.contingency, 0));
  const contingencyMin = Math.round(n(times.contfuel_time, 900) / 60);
  const alternateFuel = Math.round(n(fuel.alternate_burn, 0));
  const alternateMin = Math.round(n(times.altn_time, 0) / 60);
  const finalReserveFuel = Math.round(n(fuel.reserve, 0));
  const finalReserveMin = Math.round(n(times.reserve_time, 1800) / 60);
  const additionalFuel = Math.round(n(fuel.extra_required, 0));
  const additionalMin =
    n(fuel.avg_fuel_flow, 0) > 0 && additionalFuel > 0
      ? Math.round((additionalFuel / n(fuel.avg_fuel_flow, 2500)) * 60)
      : 0;
  const plannedTakeoffFuel = Math.round(
    n(fuel.min_takeoff, tripFuel + contingencyFuel + alternateFuel + finalReserveFuel + additionalFuel)
  );
  const plannedTakeoffMin = tripMin + contingencyMin + alternateMin + finalReserveMin + additionalMin;
  const extraFuel = Math.round(n(fuel.extra, 0));
  const extraMin = Math.round(n(times.extrafuel_time, 0) / 60);
  const taxiFuel = Math.round(n(fuel.taxi, 0));
  const taxiMin = Math.round(n(times.taxi_out, 900) / 60);
  const blockFuel = Math.round(n(fuel.plan_ramp, plannedTakeoffFuel + extraFuel + taxiFuel));
  const blockMin = plannedTakeoffMin + extraMin + taxiMin;
  const avgFuelFlowPerHr = Math.round(
    n(fuel.avg_fuel_flow, tripMin > 0 ? (tripFuel / tripMin) * 60 : 2500)
  );
  const maxTankCapacity = Math.round(n(aircraft.max_fuel, Math.max(blockFuel + 4000, 19000)));

  // Sensitivity heuristics if not explicitly parsed from plan text
  const zfmIncr1000KgBurn = Math.max(25, Math.round(tripFuel * 0.01));
  const zfmDecr1000KgBurn = -Math.max(25, Math.round(tripFuel * 0.0103));
  const fl2000BelowBurn = Math.max(40, Math.round(tripFuel * 0.018));
  const fl2000BelowEetMin = Math.max(15, tripMin - Math.max(1, Math.round(tripMin * 0.011)));

  // Alternates
  const alternates: OfpAlternate[] = altnRaw
    .filter((a) => s(a.icao_code))
    .map((a) => ({
      icao: s(a.icao_code).toUpperCase(),
      iata: s(a.iata_code).toUpperCase(),
      name: s(a.name, s(a.icao_code)),
      runway: s(a.plan_rwy, '--'),
      distanceNm: Math.round(n(a.distance, 0)),
      windCompKt: Math.round(n(a.avg_wind_comp, 0)),
      flightLevel: Math.round(n(a.cruise_altitude, 22000) / 100),
      timeMin: Math.round(n(a.ete, alternateMin * 60) / 60),
      fuelBurn: Math.round(n(a.burn, alternateFuel)),
      finalReserve: finalReserveFuel,
      routeString: s(a.route, 'DIRECT / VECTOR'),
      metarRaw: s(a.metar),
    }));

  // Times
  const schedOutSec = n(times.sched_out, 0);
  const schedInSec = n(times.sched_in, 0);
  const estOutSec = n(times.est_out, schedOutSec);
  const estInSec = n(times.est_in, schedInSec);
  const estOffSec = n(times.est_off, estOutSec + taxiMin * 60);
  const estOnSec = n(times.est_on, estOffSec + tripMin * 60);
  const schedBlockMin = Math.round(n(times.sched_block, (schedInSec - schedOutSec)) / 60);
  const estBlockMin = Math.round(n(times.est_block, (estInSec - estOutSec)) / 60);
  const taxiInMin = Math.round(n(times.taxi_in, 600) / 60);
  const delayVsSchedMin = schedInSec && estInSec ? Math.round((estInSec - schedInSec) / 60) : 0;

  // Navlog & IAF candidate detection
  const sidFix = fixesRaw.find((f) => s(f.is_sid_star) === '1' && s(f.stage).toUpperCase() === 'CLB');
  const starFix = [...fixesRaw]
    .reverse()
    .find((f) => s(f.is_sid_star) === '1' && s(f.stage).toUpperCase() === 'DSC');
  const sidIdent = s(sidFix?.via_airway || general.sid_ident, 'VECTORS');
  const starIdent = s(starFix?.via_airway || general.star_ident, 'ARRIVAL');

  const destIcao = s(destObj.icao_code, '----').toUpperCase();
  const destRwy = s(destObj.plan_rwy, '--');
  const originIcao = s(originObj.icao_code, '----').toUpperCase();
  const originRwy = s(originObj.plan_rwy, '--');

  const navlog: OfpNavFix[] = [];
  let prevFir = '';
  let cumulativeDist = 0;

  // Add Departure origin row
  navlog.push({
    index: 0,
    ident: `${originIcao}/${originRwy}`,
    name: `${s(originObj.name, originIcao)} RWY ${originRwy}`,
    airway: sidIdent,
    phase: 'CLB',
    moraFt: Math.round(n(fixesRaw[0]?.mora, 3000)),
    avgTrueTrack: null,
    windDirDeg: Math.round(n(fixesRaw[0]?.wind_dir, 0)),
    windSpdKt: Math.round(n(fixesRaw[0]?.wind_spd, 0)),
    spdDisplay: '---',
    isMach: false,
    gsKt: null,
    tasKt: null,
    flDisplay: 'CLB',
    altitudeFt: Math.round(n(originObj.elevation, 0)),
    tempDisplay: '---',
    tempIsIsaDev: true,
    oatC: 15,
    isaDevC: 0,
    tropopauseFl: null,
    remDistNm: fpDist,
    legDistNm: Math.round(n(fixesRaw[0]?.distance, 0)),
    legMin: 0,
    accMin: 0,
    remFuelTon: Math.round((plannedTakeoffFuel / 1000) * 10) / 10,
    fuelUsedTon: Math.round((taxiFuel / 1000) * 10) / 10,
  });

  fixesRaw.forEach((f, idx) => {
    const ident = s(f.ident, `WPT${idx + 1}`).toUpperCase();
    const stageRaw = s(f.stage, 'CRZ').toUpperCase();
    const phase: 'CLB' | 'CRZ' | 'DSC' =
      stageRaw === 'CLB' ? 'CLB' : stageRaw === 'DSC' ? 'DSC' : 'CRZ';
    const fir = s(f.fir).toUpperCase();
    const firBoundary = fir && prevFir && fir !== prevFir ? fir : undefined;
    if (fir) prevFir = fir;

    const legDist = Math.round(n(f.distance, 0));
    cumulativeDist += legDist;
    const remDist = Math.max(0, fpDist - cumulativeDist);
    const altFt = Math.round(n(f.altitude_feet, initAltFt));
    const flNum = Math.round(altFt / 100);
    const machVal = n(f.mach, 0);
    const iasKt = Math.round(n(f.ind_airspeed, 280));
    const tasKt = Math.round(n(f.true_airspeed, avgTasKt));
    const gsKt = Math.round(n(f.groundspeed, avgGsKt));
    const isCruise = phase === 'CRZ';
    const isMach = isCruise || ident === 'TOC' || machVal >= 0.65;
    const spdDisplay = isMach
      ? String(Math.round((machVal > 0 ? machVal : 0.78) * 1000)).padStart(3, '0')
      : String(iasKt);

    const oatC = Math.round(n(f.oat, 15 - 2 * (flNum / 10)));
    const isaDevC = Math.round(n(f.oat_isa_dev, oatC - (15 - 2 * (flNum / 10))));
    const tempIsIsaDev = !isCruise;
    const tempDisplay = tempIsIsaDev
      ? `${isaDevC >= 0 ? 'P' : 'M'}${String(Math.abs(isaDevC)).padStart(2, '0')}`
      : `${oatC >= 0 ? '+' : '-'}${String(Math.abs(oatC)).padStart(2, '0')}`;

    const remFuelKg = n(f.fuel_plan_onboard, 0);
    const usedFuelKg = Math.max(0, blockFuel - remFuelKg);
    const tropoFt = n(f.tropopause_feet, 0);

    navlog.push({
      index: idx + 1,
      ident,
      name: s(f.name, ident),
      airway: s(f.via_airway, 'DCT'),
      firBoundary,
      phase,
      isToc: ident === 'TOC',
      isTod: ident === 'TOD',
      isDestination: ident === destIcao || idx === fixesRaw.length - 1,
      moraFt: Math.round(n(f.mora, 3000)),
      avgTrueTrack: isCruise ? Math.round(n(f.track_true, 0)) : null,
      windDirDeg: Math.round(n(f.wind_dir, 0)),
      windSpdKt: Math.round(n(f.wind_spd, 0)),
      spdDisplay,
      isMach,
      gsKt: isCruise ? gsKt : null,
      tasKt: isCruise ? tasKt : null,
      flDisplay: isCruise ? String(flNum) : phase,
      altitudeFt: altFt,
      tempDisplay,
      tempIsIsaDev,
      oatC,
      isaDevC,
      tropopauseFl: isCruise && tropoFt > 0 ? Math.round(tropoFt / 100) : null,
      remDistNm: remDist,
      legDistNm: legDist,
      legMin: Math.round(n(f.time_leg, 0) / 60),
      accMin: Math.round(n(f.time_total, 0) / 60),
      remFuelTon: Math.round((remFuelKg / 1000) * 10) / 10,
      fuelUsedTon: Math.round((usedFuelKg / 1000) * 10) / 10,
    });
  });

  // Detect IAF candidate (last non-destination waypoint before arrival runway)
  let iafCandidate: DecodedOfp['iafCandidate'] = null;
  for (let i = navlog.length - 1; i >= 1; i--) {
    const row = navlog[i];
    if (!row.isDestination && row.ident !== destIcao && !row.ident.startsWith(`${destIcao}/`)) {
      row.isIafCandidate = true;
      iafCandidate = { ident: row.ident, starIdent, runway: destRwy };
      break;
    }
  }

  // Wind Information Matrix (pick key climb/cruise/descent waypoints with SimBrief wind_data)
  const windMatrix: OfpWindColumn[] = [];
  const cruiseFixes = fixesRaw.filter(
    (f) => s(f.stage).toUpperCase() === 'CRZ' || s(f.ident).toUpperCase() === 'TOC' || s(f.ident).toUpperCase() === 'TOD'
  );
  const step = Math.max(1, Math.floor(cruiseFixes.length / 8));
  const pickedFixes = cruiseFixes.filter((_, i) => i === 0 || i === cruiseFixes.length - 1 || i % step === 0).slice(0, 9);

  for (const fx of pickedFixes) {
    const wData = asObj(fx.wind_data);
    const levelsRaw = asArray(wData.level);
    const levels = levelsRaw
      .map((lv) => ({
        fl: Math.round(n(lv.altitude, 34000) / 100),
        windDir: Math.round(n(lv.wind_dir, 0)),
        windSpd: Math.round(n(lv.wind_spd, 0)),
        oatC: Math.round(n(lv.oat, -50)),
      }))
      .sort((a, b) => b.fl - a.fl)
      .slice(0, 5);

    if (levels.length > 0) {
      windMatrix.push({
        ident: s(fx.ident, 'WPT').toUpperCase(),
        stage: 'CRUISE',
        levels,
      });
    }
  }

  // Fallback wind matrix derived from navlog if wind_data.level wasn't embedded
  if (windMatrix.length === 0) {
    const sampleFixes = navlog.filter((fx) => fx.phase === 'CRZ').slice(0, 6);
    for (const fx of sampleFixes) {
      const baseFl = Math.round(fx.altitudeFt / 100) || initFl;
      windMatrix.push({
        ident: fx.ident,
        stage: 'CRUISE',
        levels: [baseFl + 40, baseFl + 20, baseFl, baseFl - 20, baseFl - 40].map((fl) => ({
          fl,
          windDir: fx.windDirDeg,
          windSpd: Math.max(5, fx.windSpdKt + Math.round((fl - baseFl) * 0.15)),
          oatC: Math.round(15 - 2 * (fl / 10) + fx.isaDevC),
        })),
      });
    }
  }

  const atcFpl = parseAtcFpl(
    atc,
    general,
    originObj,
    destObj,
    aircraft,
    alternates.map((a) => a.icao),
    tripMin
  );

  const routeStringFull = `${atcFpl.speedLevel} ${s(general.route)}`.trim();
  const routeTokens = tokenizeRoute(routeStringFull, sidIdent, starIdent);

  const timeGen = n(params.time_generated, Math.floor(Date.now() / 1000));
  const genDate = new Date(timeGen * 1000);
  const flightDateLabel = `${genDate
    .toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })
    .replace(/\s+/g, '.')
    .toUpperCase()} / ${secToUtcHhmm(estOutSec)}Z`;

  const rawPlanText =
    stripHtmlToPlainOfp(s(textObj.plan_html)) ||
    `[ OFP — ${iataFlightNumber} / ${icaoCallsign} ]\n${originIcao}/${originRwy} -> ${destIcao}/${destRwy} · ${s(aircraft.name)} (${s(aircraft.reg)})\nROUTE: ${routeStringFull}\nBLOCK FUEL: ${blockFuel} ${unit.toUpperCase()} · TRIP: ${tripFuel} · ALTN: ${alternateFuel} · FINRES: ${finalReserveFuel}\n\n${atcFpl.rawBlock}`;

  return {
    id: s(params.request_id, `ofp-${Date.now()}`),
    source,
    simbriefUser,
    ofpRevision: `OFP ${s(general.release, '1')}/0/1-${genDate
      .toLocaleDateString('en-GB', { day: '2-digit', month: 'short', timeZone: 'UTC' })
      .toUpperCase()}`,
    preparedBy: `SIMBRIEF DISPATCH · AIRAC ${s(params.airac, '2612')}`,
    generatedAtUtc: genDate.toISOString(),
    flightDateLabel,
    iataFlightNumber,
    icaoCallsign,
    airlineIcao,
    airlineIata,
    registration: s(aircraft.reg, 'N/A'),
    aircraftIcao: s(aircraft.icaocode, 'A320').toUpperCase(),
    aircraftName: s(aircraft.name, 'Commercial Airliner'),
    selcal: s(aircraft.selcal, '----'),
    routeName: s(general.route_ifps ? 'IFPS' : 'DEFRTE'),
    airac: s(params.airac, '2612'),
    costIndex: s(general.costindex, '35'),
    speedProfile: s(general.cruise_profile, 'ECON').toUpperCase(),
    perfFactorPct: n(aircraft.fuelfactor, 0) * 100,
    initFl,
    initOatC,
    takeoffAlternate: s(tkofAltnObj.icao_code).toUpperCase(),
    origin: {
      icao: originIcao,
      iata: s(originObj.iata_code).toUpperCase(),
      name: s(originObj.name, originIcao),
      elevationFt: Math.round(n(originObj.elevation, 0)),
      plannedRunway: originRwy,
      metarRaw: s(originObj.metar),
      transAltFt: Math.round(n(originObj.trans_alt, 5000)),
      transLevel: s(originObj.trans_level, 'FL060'),
    },
    destination: {
      icao: destIcao,
      iata: s(destObj.iata_code).toUpperCase(),
      name: s(destObj.name, destIcao),
      elevationFt: Math.round(n(destObj.elevation, 0)),
      plannedRunway: destRwy,
      metarRaw: s(destObj.metar),
      transAltFt: Math.round(n(destObj.trans_alt, 5000)),
      transLevel: s(destObj.trans_level, 'FL060'),
    },
    distances: {
      greatCircleNm: gcDist,
      flightPlanNm: fpDist,
      airDistanceNam: airDist,
      routeOverheadNm,
      routeOverheadPct,
      avgWindCompKt,
      avgTasKt,
      avgGsKt,
    },
    weights: {
      unit,
      cateringCode: 'STD',
      paxCount,
      paxWeightEach,
      bagCount,
      bagWeightTotal,
      cargoWeight,
      pttl,
      dom,
      zfmMax,
      zfmPln,
      tomMax,
      tomPln,
      lamMax,
      lamPln,
      underloadKg: minMargin,
      underloadLimiter,
      zfmMargin,
      tomMargin,
      lamMargin,
    },
    fuel: {
      unit,
      tripFuel,
      tripMin,
      contingencyFuel,
      contingencyMin,
      alternateFuel,
      alternateMin,
      finalReserveFuel,
      finalReserveMin,
      additionalFuel,
      additionalMin,
      plannedTakeoffFuel,
      plannedTakeoffMin,
      extraFuel,
      extraMin,
      taxiFuel,
      taxiMin,
      blockFuel,
      blockMin,
      maxTankCapacity,
      avgFuelFlowPerHr,
      tankeringRecommended: false,
      tankeringNote: 'NO TANKERING RECOMMENDED · DISPATCH DEFINED',
      zfmIncr1000KgBurn,
      zfmDecr1000KgBurn,
      fl2000BelowBurn,
      fl2000BelowEetMin,
    },
    alternates,
    times: {
      stdUtc: secToUtcHhmm(schedOutSec),
      staUtc: secToUtcHhmm(schedInSec),
      schedBlockMin,
      etdUtc: secToUtcHhmm(estOutSec),
      etaUtc: secToUtcHhmm(estInSec),
      estBlockMin,
      estTofUtc: secToUtcHhmm(estOffSec),
      estLdgUtc: secToUtcHhmm(estOnSec),
      estAirMin: tripMin,
      taxiOutMin: taxiMin,
      taxiInMin,
      delayVsSchedMin,
    },
    routeTokens,
    routeStringFull,
    sidIdent,
    starIdent,
    iafCandidate,
    navlog,
    windMatrix,
    atcFpl,
    rawPlanText,
  };
}
