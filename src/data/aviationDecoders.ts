export const FLIGHT_RULES_MAP: Record<string, string> = {
  I: 'IFR — Instrument Flight Rules',
  V: 'VFR — Visual Flight Rules',
  Y: 'IFR first, then changing to VFR',
  Z: 'VFR first, then changing to IFR',
};

export const FLIGHT_TYPE_MAP: Record<string, string> = {
  S: 'Scheduled Air Service',
  N: 'Non-Scheduled / Charter Air Transport',
  G: 'General Aviation',
  M: 'Military',
  X: 'Other (e.g. Ferry / Test)',
};

export const WAKE_CATEGORY_MAP: Record<string, string> = {
  L: 'Light (MTOW ≤ 7,000 kg)',
  M: 'Medium (7,000 kg < MTOW < 136,000 kg)',
  H: 'Heavy (MTOW ≥ 136,000 kg)',
  J: 'Super (A380 / AN-225)',
};

export const EQUIPMENT_CODE_MAP: Record<string, string> = {
  S: 'Standard COM/NAV/Approach equipment (VHF RTF, VOR, ILS)',
  N: 'No COM/NAV/approach equipment carried',
  A: 'GBAS Landing System (GLS)',
  B: 'LPV (APV with SBAS)',
  C: 'LORAN C',
  D: 'DME (Distance Measuring Equipment)',
  E1: 'FMC WPR ACARS',
  E2: 'D-FIS ACARS',
  E3: 'PDC ACARS (Pre-Departure Clearance)',
  F: 'ADF (Automatic Direction Finder)',
  G: 'GNSS (Global Navigation Satellite System)',
  H: 'HF RTF (High Frequency Radio)',
  I: 'Inertial Navigation (IRS / INS)',
  J1: 'CPDLC ATN VDL Mode 2',
  J2: 'CPDLC FANS 1/A HFDL',
  J3: 'CPDLC FANS 1/A VDL Mode A',
  J4: 'CPDLC FANS 1/A VDL Mode 2',
  J5: 'CPDLC FANS 1/A SATCOM (INMARSAT)',
  J6: 'CPDLC FANS 1/A SATCOM (MTSAT)',
  J7: 'CPDLC FANS 1/A SATCOM (Iridium)',
  K: 'MLS (Microwave Landing System)',
  L: 'ILS (Instrument Landing System)',
  M1: 'ATC SATVOICE (INMARSAT)',
  M2: 'ATC SATVOICE (MTSAT)',
  M3: 'ATC SATVOICE (Iridium)',
  O: 'VOR (VHF Omnidirectional Range)',
  P1: 'CPDLC RCP 400',
  P2: 'CPDLC RCP 240 (PBCS)',
  P3: 'SATVOICE RCP 400',
  R: 'PBN Approved (see Field 18 PBN/)',
  T: 'TACAN',
  U: 'UHF RTF',
  V: 'VHF RTF',
  W: 'RVSM Approved (1,000 ft vertical sep FL290–FL410)',
  X: 'MNPS / NAT HLA Approved',
  Y: 'VHF with 8.33 kHz channel spacing capability',
  Z: 'Other equipment carried (see Field 18 COM/NAV/DAT)',
};

export const SURVEILLANCE_CODE_MAP: Record<string, string> = {
  N: 'Nil / No surveillance equipment',
  A: 'Transponder Mode A (4-digit code only)',
  C: 'Transponder Mode A & C (altitude reporting)',
  E: 'Mode S (Aircraft ID, pressure alt & extended squitter)',
  H: 'Mode S (Aircraft ID, pressure alt & enhanced surveillance)',
  I: 'Mode S (Aircraft ID, no pressure altitude)',
  L: 'Mode S (Aircraft ID, pressure alt, extended squitter & enhanced surveillance)',
  P: 'Mode S (Pressure altitude, no aircraft ID)',
  S: 'Mode S (Aircraft ID & pressure altitude)',
  X: 'Mode S (no ID, no pressure altitude)',
  B1: 'ADS-B Out capability on 1090 MHz',
  B2: 'ADS-B Out and In capability on 1090 MHz',
  U1: 'ADS-B Out via UAT',
  U2: 'ADS-B Out and In via UAT',
  V1: 'ADS-B Out via VDL Mode 4',
  V2: 'ADS-B Out and In via VDL Mode 4',
  D1: 'ADS-C with FANS 1/A capabilities',
  G1: 'ADS-C with ATN capabilities',
};

export const PBN_CODE_MAP: Record<string, string> = {
  A1: 'RNAV 10 (RNP 10) — Oceanic / Remote',
  B1: 'RNAV 5 — All permitted sensors (Enroute)',
  B2: 'RNAV 5 — GNSS',
  B3: 'RNAV 5 — DME/DME',
  B4: 'RNAV 5 — VOR/DME',
  B5: 'RNAV 5 — INS or IRS',
  B6: 'RNAV 5 — LORAN C',
  C1: 'RNAV 2 — All permitted sensors',
  C2: 'RNAV 2 — GNSS',
  C3: 'RNAV 2 — DME/DME',
  C4: 'RNAV 2 — DME/DME/IRU',
  D1: 'RNAV 1 — All permitted sensors (SID / STAR)',
  D2: 'RNAV 1 — GNSS',
  D3: 'RNAV 1 — DME/DME',
  D4: 'RNAV 1 — DME/DME/IRU',
  L1: 'RNP 4 — Oceanic / 30 NM separation',
  O1: 'Basic RNP 1 — All permitted sensors',
  O2: 'Basic RNP 1 — GNSS',
  O3: 'Basic RNP 1 — DME/DME',
  O4: 'Basic RNP 1 — DME/DME/IRU',
  S1: 'RNP APCH — Standard RNAV/RNP Approaches',
  S2: 'RNP APCH with Baro-VNAV (LNAV/VNAV)',
  T1: 'RNP AR APCH with RF (Radius-to-Fix curved legs)',
  T2: 'RNP AR APCH without RF',
};

// FIR / AFTN prefix lookup (4-letter ICAO FIR prefix -> Region/Country ATC)
export const FIR_DIRECTORY: Record<string, string> = {
  GCCC: 'Canarias FIR / ATC (Spain)',
  GMMM: 'Casablanca FIR / Morocco ATC',
  LPPC: 'Lisboa FIR / Portugal ATC',
  LPPO: 'Santa Maria Oceanic FIR (Azores)',
  LECM: 'Madrid FIR / Spain ATC',
  LECB: 'Barcelona FIR / Spain ATC',
  LFFF: 'Paris FIR / France ATC',
  LFBB: 'Bordeaux FIR / France ATC',
  LFEE: 'Reims FIR / France ATC',
  LFMM: 'Marseille FIR / France ATC',
  LFRR: 'Brest FIR / France ATC',
  EBUR: 'Brussels FIR / Belgium & Luxembourg ATC',
  EHAA: 'Amsterdam FIR / Netherlands ATC',
  EDWW: 'Bremen FIR / Germany North ATC',
  EDGG: 'Langen FIR / Germany Central ATC',
  EDMM: 'Munich FIR / Germany South ATC',
  EDVV: 'Hannover UIR / Germany Upper Airspace ATC',
  EDUU: 'Rhein UIR / Germany South Upper Airspace',
  EDYY: 'Maastricht UAC (EUROCONTROL Upper Area)',
  LSAS: 'Switzerland FIR / Skyguide ATC',
  LOVV: 'Vienna FIR / Austria ATC (Austro Control)',
  LIMM: 'Milano FIR / Italy North ATC',
  LIRR: 'Roma FIR / Italy Central ATC',
  LIBB: 'Brindisi FIR / Italy South ATC',
  EGTT: 'London FIR / UK ATC',
  EGPX: 'Scottish FIR / UK North ATC',
  EGGX: 'Shanwick Oceanic FIR (North Atlantic East)',
  EISN: 'Shannon FIR / Ireland ATC',
  EKDK: 'Copenhagen FIR / Denmark ATC',
  ESAA: 'Sweden FIR / LFV ATC',
  ENOR: 'Polaris FIR / Norway ATC',
  EFIN: 'Helsinki FIR / Finland ATC',
  EPWW: 'Warsaw FIR / Poland ATC',
  LKAA: 'Prague FIR / Czechia ATC',
  LHCC: 'Budapest FIR / Hungary ATC',
  LGGG: 'Athens FIR / Greece ATC',
  LTAA: 'Ankara FIR / Turkey ATC',
  LTBB: 'Istanbul FIR / Turkey ATC',
  BIRD: 'Reykjavik Oceanic FIR (Iceland)',
  CZQX: 'Gander Oceanic FIR (North Atlantic West)',
  KZNY: 'New York ARTCC / Oceanic (USA)',
  KZBW: 'Boston ARTCC (USA)',
  KZDC: 'Washington ARTCC (USA)',
  KZMA: 'Miami ARTCC (USA)',
  KZLA: 'Los Angeles ARTCC (USA)',
  KZOA: 'Oakland ARTCC / Oceanic (USA)',
  OMAE: 'Emirates FIR / UAE ATC',
  OTDF: 'Doha FIR / Qatar ATC',
  HECC: 'Cairo FIR / Egypt ATC',
  DTTC: 'Tunis FIR / Tunisia ATC',
  DAAA: 'Algiers FIR / Algeria ATC',
  EUCH: 'EUROCONTROL IFPS Brussels (Flight Plan Processing)',
  EUCB: 'EUROCONTROL IFPS Brétigny (Backup Processing)',
};

export function decodeAftnAddress(addr: string): string {
  const clean = addr.trim().toUpperCase();
  if (clean === 'EDDTSBAB') {
    return 'Former airberlin AFTN originator address (Berlin-Tegel Dispatch)';
  }
  if (clean.length < 4) return 'AFTN Address';
  const fir4 = clean.slice(0, 4);
  const suffix = clean.slice(4);
  const known = FIR_DIRECTORY[fir4];
  const roleSuffix =
    suffix === 'ZQZX'
      ? 'Area Control Center (ACC)'
      : suffix === 'ZMFP'
      ? 'Flight Plan Processing (IFPS)'
      : suffix === 'ZTZX'
      ? 'Aerodrome Control Tower (TWR)'
      : suffix === 'ZPZX'
      ? 'Aeronautical Info / Reporting Office'
      : suffix
      ? `AFTN (${suffix})`
      : '';

  if (known) {
    return roleSuffix ? `${known} · ${roleSuffix}` : known;
  }
  return `FIR / Station ${fir4}${roleSuffix ? ` · ${roleSuffix}` : ''}`;
}

export function decodeFirCode(fir: string): string {
  const clean = fir.replace(/^-/, '').trim().toUpperCase();
  return FIR_DIRECTORY[clean] || `${clean} FIR`;
}

export function parseEquipmentTokens(codeStr: string): string[] {
  const clean = (codeStr || '').trim().toUpperCase();
  const tokens: string[] = [];
  let i = 0;
  while (i < clean.length) {
    const pair = clean.slice(i, i + 2);
    if (EQUIPMENT_CODE_MAP[pair]) {
      tokens.push(pair);
      i += 2;
      continue;
    }
    const single = clean[i];
    if (single && /[A-Z]/.test(single)) {
      tokens.push(single);
    }
    i += 1;
  }
  return tokens;
}

export function parseSurveillanceTokens(codeStr: string): string[] {
  const clean = (codeStr || '').trim().toUpperCase();
  const tokens: string[] = [];
  let i = 0;
  while (i < clean.length) {
    const pair = clean.slice(i, i + 2);
    if (SURVEILLANCE_CODE_MAP[pair]) {
      tokens.push(pair);
      i += 2;
      continue;
    }
    const single = clean[i];
    if (single && /[A-Z]/.test(single)) {
      tokens.push(single);
    }
    i += 1;
  }
  return tokens;
}

export function parsePbnTokens(pbnStr: string): string[] {
  const clean = (pbnStr || '').replace(/^PBN\//i, '').trim().toUpperCase();
  const out: string[] = [];
  for (let i = 0; i + 1 < clean.length; i += 2) {
    out.push(clean.slice(i, i + 2));
  }
  return out;
}

export function formatHhmm(totalMin: number): string {
  const safe = Math.max(0, Math.round(totalMin));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatHhmmCompact(totalMin: number): string {
  const safe = Math.max(0, Math.round(totalMin));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return `${String(h).padStart(2, '0')}${String(m).padStart(2, '0')}`;
}

export function addMinutesToUtc(hhmm: string, deltaMin: number): string {
  const digits = hhmm.replace(/\D/g, '');
  if (digits.length < 4) return '----';
  const h = Number(digits.slice(0, 2));
  const m = Number(digits.slice(2, 4));
  if (!Number.isFinite(h) || !Number.isFinite(m)) return '----';
  const total = (((h * 60 + m + Math.round(deltaMin)) % 1440) + 1440) % 1440;
  const nh = Math.floor(total / 60);
  const nm = total % 60;
  return `${String(nh).padStart(2, '0')}${String(nm).padStart(2, '0')}`;
}

export function diffUtcMinutes(actualHhmm: string, expectedHhmm: string): number | null {
  const a = actualHhmm.replace(/\D/g, '');
  const e = expectedHhmm.replace(/\D/g, '');
  if (a.length < 4 || e.length < 4) return null;
  const aMin = Number(a.slice(0, 2)) * 60 + Number(a.slice(2, 4));
  const eMin = Number(e.slice(0, 2)) * 60 + Number(e.slice(2, 4));
  if (!Number.isFinite(aMin) || !Number.isFinite(eMin)) return null;
  let diff = aMin - eMin;
  if (diff > 720) diff -= 1440;
  if (diff < -720) diff += 1440;
  return diff;
}
