import type { AppLang, BilingualText } from '../types/ofp';

export function tr(lang: AppLang, de: string, en: string): string {
  return lang === 'de' ? de : en;
}

export const FLIGHT_RULES_MAP: Record<string, BilingualText> = {
  I: { de: 'IFR — Instrumentenflugregeln', en: 'IFR — Instrument Flight Rules' },
  V: { de: 'VFR — Sichtflugregeln', en: 'VFR — Visual Flight Rules' },
  Y: { de: 'IFR zuerst, dann Wechsel auf VFR', en: 'IFR first, then changing to VFR' },
  Z: { de: 'VFR zuerst, dann Wechsel auf IFR', en: 'VFR first, then changing to IFR' },
};

export const FLIGHT_TYPE_MAP: Record<string, BilingualText> = {
  S: { de: 'Linienverkehr (Scheduled Air Service)', en: 'Scheduled Air Service' },
  N: { de: 'Bedarfs- / Charterverkehr (Non-Scheduled)', en: 'Non-Scheduled / Charter Air Transport' },
  G: { de: 'Allgemeine Luftfahrt (General Aviation)', en: 'General Aviation' },
  M: { de: 'Militärflug', en: 'Military' },
  X: { de: 'Sonstiger Flug (z. B. Ferry / Test)', en: 'Other (e.g. Ferry / Test)' },
};

export const WAKE_CATEGORY_MAP: Record<string, BilingualText> = {
  L: { de: 'Light (MTOW ≤ 7.000 kg)', en: 'Light (MTOW ≤ 7,000 kg)' },
  M: { de: 'Medium (7.000 kg < MTOW < 136.000 kg)', en: 'Medium (7,000 kg < MTOW < 136,000 kg)' },
  H: { de: 'Heavy (MTOW ≥ 136.000 kg)', en: 'Heavy (MTOW ≥ 136,000 kg)' },
  J: { de: 'Super (A380 / AN-225)', en: 'Super (A380 / AN-225)' },
};

export const EQUIPMENT_CODE_MAP: Record<string, BilingualText> = {
  S: {
    de: 'Standardausrüstung (VHF RTF, VOR, ILS)',
    en: 'Standard COM/NAV/Approach equipment (VHF RTF, VOR, ILS)',
  },
  N: { de: 'Keine COM/NAV-Ausrüstung vorhanden', en: 'No COM/NAV/approach equipment carried' },
  A: { de: 'GBAS Landesystem', en: 'GBAS Landing System (GLS)' },
  B: { de: 'LPV (APV mit SBAS)', en: 'LPV (APV with SBAS)' },
  C: { de: 'LORAN C', en: 'LORAN C' },
  D: { de: 'DME (Entfernungsmessgerät)', en: 'DME (Distance Measuring Equipment)' },
  E1: { de: 'FMC WPR ACARS', en: 'FMC WPR ACARS' },
  E2: { de: 'D-FIS ACARS', en: 'D-FIS ACARS' },
  E3: { de: 'PDC ACARS (Pre-Departure Clearance)', en: 'PDC ACARS (Pre-Departure Clearance)' },
  F: { de: 'ADF (Automatic Direction Finder)', en: 'ADF (Automatic Direction Finder)' },
  G: { de: 'GNSS (GPS / Satellitennavigation)', en: 'GNSS (Global Navigation Satellite System)' },
  H: { de: 'HF RTF (Kurzwellenfunk / Ozeanisch)', en: 'HF RTF (High Frequency Radio)' },
  I: { de: 'Inertial Navigation (IRS / INS)', en: 'Inertial Navigation (IRS / INS)' },
  J1: { de: 'CPDLC ATN VDL Mode 2', en: 'CPDLC ATN VDL Mode 2' },
  J2: { de: 'CPDLC FANS 1/A HFDL', en: 'CPDLC FANS 1/A HFDL' },
  J3: { de: 'CPDLC FANS 1/A VDL Mode A', en: 'CPDLC FANS 1/A VDL Mode A' },
  J4: { de: 'CPDLC FANS 1/A VDL Mode 2', en: 'CPDLC FANS 1/A VDL Mode 2' },
  J5: { de: 'CPDLC FANS 1/A SATCOM (INMARSAT)', en: 'CPDLC FANS 1/A SATCOM (INMARSAT)' },
  J6: { de: 'CPDLC FANS 1/A SATCOM (MTSAT)', en: 'CPDLC FANS 1/A SATCOM (MTSAT)' },
  J7: { de: 'CPDLC FANS 1/A SATCOM (Iridium)', en: 'CPDLC FANS 1/A SATCOM (Iridium)' },
  K: { de: 'MLS (Mikrowellen-Landesystem)', en: 'MLS (Microwave Landing System)' },
  L: { de: 'ILS (Instrumentenlandesystem)', en: 'ILS (Instrument Landing System)' },
  M1: { de: 'ATC SATVOICE (INMARSAT)', en: 'ATC SATVOICE (INMARSAT)' },
  M2: { de: 'ATC SATVOICE (MTSAT)', en: 'ATC SATVOICE (MTSAT)' },
  M3: { de: 'ATC SATVOICE (Iridium)', en: 'ATC SATVOICE (Iridium)' },
  O: { de: 'VOR (Drehfunkfeuer)', en: 'VOR (VHF Omnidirectional Range)' },
  P1: { de: 'CPDLC RCP 400', en: 'CPDLC RCP 400' },
  P2: { de: 'CPDLC RCP 240 (PBCS)', en: 'CPDLC RCP 240 (PBCS)' },
  P3: { de: 'SATVOICE RCP 400', en: 'SATVOICE RCP 400' },
  R: { de: 'PBN zugelassen (Details in Feld 18 PBN/)', en: 'PBN Approved (see Field 18 PBN/)' },
  T: { de: 'TACAN', en: 'TACAN' },
  U: { de: 'UHF RTF', en: 'UHF RTF' },
  V: { de: 'VHF RTF (Sprechfunk)', en: 'VHF RTF' },
  W: { de: 'RVSM zugelassen (FL290–FL410 mit 1.000 ft Staffelung)', en: 'RVSM Approved (1,000 ft vertical sep FL290–FL410)' },
  X: { de: 'MNPS / NAT HLA (Nordatlantik-Luftraum)', en: 'MNPS / NAT HLA Approved' },
  Y: { de: 'VHF mit 8,33 kHz Kanalabstand (Europa-Pflicht)', en: 'VHF with 8.33 kHz channel spacing capability' },
  Z: { de: 'Weitere Ausrüstung in Feld 18 (COM/NAV/DAT)', en: 'Other equipment carried (see Field 18 COM/NAV/DAT)' },
};

export const SURVEILLANCE_CODE_MAP: Record<string, BilingualText> = {
  N: { de: 'Keine Überwachungsausrüstung', en: 'Nil / No surveillance equipment' },
  A: { de: 'Transponder Mode A (4-stelliger Squawk)', en: 'Transponder Mode A (4-digit code only)' },
  C: { de: 'Transponder Mode A & C (mit Höhenübermittlung)', en: 'Transponder Mode A & C (altitude reporting)' },
  E: { de: 'Mode S (Kennung, Höhe & Extended Squitter)', en: 'Mode S (Aircraft ID, pressure alt & extended squitter)' },
  H: { de: 'Mode S (Kennung, Höhe & Enhanced Surveillance)', en: 'Mode S (Aircraft ID, pressure alt & enhanced surveillance)' },
  I: { de: 'Mode S (Kennung, ohne Höhenübermittlung)', en: 'Mode S (Aircraft ID, no pressure altitude)' },
  L: {
    de: 'Mode S (Kennung, Höhe, Extended Squitter & Enhanced Surveillance)',
    en: 'Mode S (Aircraft ID, pressure alt, extended squitter & enhanced surveillance)',
  },
  P: { de: 'Mode S (Höhe, ohne Kennung)', en: 'Mode S (Pressure altitude, no aircraft ID)' },
  S: { de: 'Mode S (Kennung & Höhenübermittlung)', en: 'Mode S (Aircraft ID & pressure altitude)' },
  X: { de: 'Mode S (ohne Kennung & ohne Höhe)', en: 'Mode S (no ID, no pressure altitude)' },
  B1: { de: 'ADS-B Out (1090 MHz Extended Squitter)', en: 'ADS-B Out capability on 1090 MHz' },
  B2: { de: 'ADS-B Out & In (1090 MHz)', en: 'ADS-B Out and In capability on 1090 MHz' },
  U1: { de: 'ADS-B Out (UAT)', en: 'ADS-B Out via UAT' },
  U2: { de: 'ADS-B Out & In (UAT)', en: 'ADS-B Out and In via UAT' },
  V1: { de: 'ADS-B Out (VDL Mode 4)', en: 'ADS-B Out via VDL Mode 4' },
  V2: { de: 'ADS-B Out & In (VDL Mode 4)', en: 'ADS-B Out and In via VDL Mode 4' },
  D1: { de: 'ADS-C mit FANS 1/A (ozeanisches Tracking)', en: 'ADS-C with FANS 1/A capabilities' },
  G1: { de: 'ADS-C mit ATN', en: 'ADS-C with ATN capabilities' },
};

export const PBN_CODE_MAP: Record<string, BilingualText> = {
  A1: { de: 'RNAV 10 (RNP 10) — Ozeanisch / Remote', en: 'RNAV 10 (RNP 10) — Oceanic / Remote' },
  B1: { de: 'RNAV 5 — Alle zugelassenen Sensoren (Enroute)', en: 'RNAV 5 — All permitted sensors (Enroute)' },
  B2: { de: 'RNAV 5 — GNSS', en: 'RNAV 5 — GNSS' },
  B3: { de: 'RNAV 5 — DME/DME', en: 'RNAV 5 — DME/DME' },
  B4: { de: 'RNAV 5 — VOR/DME', en: 'RNAV 5 — VOR/DME' },
  B5: { de: 'RNAV 5 — INS oder IRS', en: 'RNAV 5 — INS or IRS' },
  B6: { de: 'RNAV 5 — LORAN C', en: 'RNAV 5 — LORAN C' },
  C1: { de: 'RNAV 2 — Alle zugelassenen Sensoren', en: 'RNAV 2 — All permitted sensors' },
  C2: { de: 'RNAV 2 — GNSS', en: 'RNAV 2 — GNSS' },
  C3: { de: 'RNAV 2 — DME/DME', en: 'RNAV 2 — DME/DME' },
  C4: { de: 'RNAV 2 — DME/DME/IRU', en: 'RNAV 2 — DME/DME/IRU' },
  D1: { de: 'RNAV 1 — Alle zugelassenen Sensoren (SID / STAR)', en: 'RNAV 1 — All permitted sensors (SID / STAR)' },
  D2: { de: 'RNAV 1 — GNSS', en: 'RNAV 1 — GNSS' },
  D3: { de: 'RNAV 1 — DME/DME', en: 'RNAV 1 — DME/DME' },
  D4: { de: 'RNAV 1 — DME/DME/IRU', en: 'RNAV 1 — DME/DME/IRU' },
  L1: { de: 'RNP 4 — Ozeanisch / 30 NM Staffelung', en: 'RNP 4 — Oceanic / 30 NM separation' },
  O1: { de: 'Basic RNP 1 — Alle zugelassenen Sensoren', en: 'Basic RNP 1 — All permitted sensors' },
  O2: { de: 'Basic RNP 1 — GNSS', en: 'Basic RNP 1 — GNSS' },
  O3: { de: 'Basic RNP 1 — DME/DME', en: 'Basic RNP 1 — DME/DME' },
  O4: { de: 'Basic RNP 1 — DME/DME/IRU', en: 'Basic RNP 1 — DME/DME/IRU' },
  S1: { de: 'RNP APCH — Standard RNAV/RNP Anflüge', en: 'RNP APCH — Standard RNAV/RNP Approaches' },
  S2: { de: 'RNP APCH mit Baro-VNAV (LNAV/VNAV)', en: 'RNP APCH with Baro-VNAV (LNAV/VNAV)' },
  T1: { de: 'RNP AR APCH mit RF-Legs (gebogene Endanflüge)', en: 'RNP AR APCH with RF (Radius-to-Fix curved legs)' },
  T2: { de: 'RNP AR APCH ohne RF-Legs', en: 'RNP AR APCH without RF' },
};

// FIR / AFTN prefix lookup (4-letter ICAO FIR prefix -> Region/Country ATC)
export const FIR_DIRECTORY: Record<string, BilingualText> = {
  GCCC: { de: 'Kanarische Inseln FIR / ATC (Spanien)', en: 'Canarias FIR / ATC (Spain)' },
  GMMM: { de: 'Casablanca FIR / Marokko ATC', en: 'Casablanca FIR / Morocco ATC' },
  LPPC: { de: 'Lissabon FIR / Portugal ATC', en: 'Lisboa FIR / Portugal ATC' },
  LPPO: { de: 'Santa Maria Oceanic FIR (Azoren)', en: 'Santa Maria Oceanic FIR (Azores)' },
  LECM: { de: 'Madrid FIR / Spanien ATC', en: 'Madrid FIR / Spain ATC' },
  LECB: { de: 'Barcelona FIR / Spanien ATC', en: 'Barcelona FIR / Spain ATC' },
  LFFF: { de: 'Paris FIR / Frankreich ATC', en: 'Paris FIR / France ATC' },
  LFBB: { de: 'Bordeaux FIR / Frankreich ATC', en: 'Bordeaux FIR / France ATC' },
  LFEE: { de: 'Reims FIR / Frankreich ATC', en: 'Reims FIR / France ATC' },
  LFMM: { de: 'Marseille FIR / Frankreich ATC', en: 'Marseille FIR / France ATC' },
  LFRR: { de: 'Brest FIR / Frankreich ATC', en: 'Brest FIR / France ATC' },
  EBUR: { de: 'Brüssel FIR / Belgien & Luxemburg ATC', en: 'Brussels FIR / Belgium & Luxembourg ATC' },
  EHAA: { de: 'Amsterdam FIR / Niederlande ATC', en: 'Amsterdam FIR / Netherlands ATC' },
  EDWW: { de: 'Bremen FIR / Deutschland Nord ATC', en: 'Bremen FIR / Germany North ATC' },
  EDGG: { de: 'Langen FIR / Deutschland Mitte ATC', en: 'Langen FIR / Germany Central ATC' },
  EDMM: { de: 'München FIR / Deutschland Süd ATC', en: 'Munich FIR / Germany South ATC' },
  EDVV: { de: 'Hannover UIR / Deutschland ATC (oberer Luftraum)', en: 'Hannover UIR / Germany Upper Airspace ATC' },
  EDUU: { de: 'Rhein UIR / Deutschland Süd (oberer Luftraum)', en: 'Rhein UIR / Germany South Upper Airspace' },
  EDYY: { de: 'Maastricht UAC (EUROCONTROL Upper Area)', en: 'Maastricht UAC (EUROCONTROL Upper Area)' },
  LSAS: { de: 'Schweiz FIR / Skyguide ATC', en: 'Switzerland FIR / Skyguide ATC' },
  LOVV: { de: 'Wien FIR / Österreich ATC (Austro Control)', en: 'Vienna FIR / Austria ATC (Austro Control)' },
  LIMM: { de: 'Mailand FIR / Italien Nord ATC', en: 'Milano FIR / Italy North ATC' },
  LIRR: { de: 'Rom FIR / Italien Mitte ATC', en: 'Roma FIR / Italy Central ATC' },
  LIBB: { de: 'Brindisi FIR / Italien Süd ATC', en: 'Brindisi FIR / Italy South ATC' },
  EGTT: { de: 'London FIR / Großbritannien ATC', en: 'London FIR / UK ATC' },
  EGPX: { de: 'Scottish FIR / Schottland ATC', en: 'Scottish FIR / UK North ATC' },
  EGGX: { de: 'Shanwick Oceanic FIR (Nordatlantik Ost)', en: 'Shanwick Oceanic FIR (North Atlantic East)' },
  EISN: { de: 'Shannon FIR / Irland ATC', en: 'Shannon FIR / Ireland ATC' },
  EKDK: { de: 'Kopenhagen FIR / Dänemark ATC', en: 'Copenhagen FIR / Denmark ATC' },
  ESAA: { de: 'Schweden FIR / LFV ATC', en: 'Sweden FIR / LFV ATC' },
  ENOR: { de: 'Polaris FIR / Norwegen ATC', en: 'Polaris FIR / Norway ATC' },
  EFIN: { de: 'Helsinki FIR / Finnland ATC', en: 'Helsinki FIR / Finland ATC' },
  EPWW: { de: 'Warschau FIR / Polen ATC', en: 'Warsaw FIR / Poland ATC' },
  LKAA: { de: 'Prag FIR / Tschechien ATC', en: 'Prague FIR / Czechia ATC' },
  LHCC: { de: 'Budapest FIR / Ungarn ATC', en: 'Budapest FIR / Hungary ATC' },
  LGGG: { de: 'Athen FIR / Griechenland ATC', en: 'Athens FIR / Greece ATC' },
  LTAA: { de: 'Ankara FIR / Türkei ATC', en: 'Ankara FIR / Turkey ATC' },
  LTBB: { de: 'Istanbul FIR / Türkei ATC', en: 'Istanbul FIR / Turkey ATC' },
  BIRD: { de: 'Reykjavik Oceanic FIR (Island)', en: 'Reykjavik Oceanic FIR (Iceland)' },
  CZQX: { de: 'Gander Oceanic FIR (Nordatlantik West)', en: 'Gander Oceanic FIR (North Atlantic West)' },
  KZNY: { de: 'New York ARTCC / Oceanic (USA)', en: 'New York ARTCC / Oceanic (USA)' },
  KZBW: { de: 'Boston ARTCC (USA)', en: 'Boston ARTCC (USA)' },
  KZDC: { de: 'Washington ARTCC (USA)', en: 'Washington ARTCC (USA)' },
  KZMA: { de: 'Miami ARTCC (USA)', en: 'Miami ARTCC (USA)' },
  KZLA: { de: 'Los Angeles ARTCC (USA)', en: 'Los Angeles ARTCC (USA)' },
  KZOA: { de: 'Oakland ARTCC / Oceanic (USA)', en: 'Oakland ARTCC / Oceanic (USA)' },
  OMAE: { de: 'Emirates FIR / VAE ATC', en: 'Emirates FIR / UAE ATC' },
  OTDF: { de: 'Doha FIR / Katar ATC', en: 'Doha FIR / Qatar ATC' },
  HECC: { de: 'Kairo FIR / Ägypten ATC', en: 'Cairo FIR / Egypt ATC' },
  DTTC: { de: 'Tunis FIR / Tunesien ATC', en: 'Tunis FIR / Tunisia ATC' },
  DAAA: { de: 'Algier FIR / Algerien ATC', en: 'Algiers FIR / Algeria ATC' },
  EUCH: { de: 'EUROCONTROL IFPS Brüssel (Zentrale Flugplanannahme)', en: 'EUROCONTROL IFPS Brussels (Flight Plan Processing)' },
  EUCB: { de: 'EUROCONTROL IFPS Brétigny (Backup Flugplanannahme)', en: 'EUROCONTROL IFPS Brétigny (Backup Processing)' },
};

export function decodeAftnAddress(addr: string, lang: AppLang): string {
  const clean = addr.trim().toUpperCase();
  if (clean === 'EDDTSBAB') {
    return tr(
      lang,
      'Ehem. AFTN-Absenderadresse der airberlin (Berlin-Tegel Dispatch)',
      'Former airberlin AFTN originator address (Berlin-Tegel Dispatch)'
    );
  }
  if (clean.length < 4) return tr(lang, 'AFTN-Adresse', 'AFTN Address');
  const fir4 = clean.slice(0, 4);
  const suffix = clean.slice(4);
  const known = FIR_DIRECTORY[fir4];
  const roleSuffix =
    suffix === 'ZQZX'
      ? tr(lang, 'Area Control Center (ACC)', 'Area Control Center (ACC)')
      : suffix === 'ZMFP'
      ? tr(lang, 'Flugplan-Verarbeitung (IFPS)', 'Flight Plan Processing (IFPS)')
      : suffix === 'ZTZX'
      ? tr(lang, 'Kontrollturm (TWR)', 'Aerodrome Control Tower (TWR)')
      : suffix === 'ZPZX'
      ? tr(lang, 'Flugberatung (AIS/ARO)', 'Aeronautical Info / Reporting Office')
      : suffix
      ? `AFTN (${suffix})`
      : '';

  if (known) {
    return roleSuffix ? `${known[lang]} · ${roleSuffix}` : known[lang];
  }
  return tr(
    lang,
    `FIR / Station ${fir4}${roleSuffix ? ` · ${roleSuffix}` : ''}`,
    `FIR / Station ${fir4}${roleSuffix ? ` · ${roleSuffix}` : ''}`
  );
}

export function decodeFirCode(fir: string, lang: AppLang): string {
  const clean = fir.replace(/^-/, '').trim().toUpperCase();
  const known = FIR_DIRECTORY[clean];
  return known ? known[lang] : `${clean} FIR`;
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
