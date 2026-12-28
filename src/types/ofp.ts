export type AppLang = 'de' | 'en';
export type AppMode = 'decode' | 'flight';
export type UiScaleMode = 'auto' | '0.85' | '0.95' | '1' | '1.1' | '1.25' | '1.4';
export type OfpNavTab = 'flight' | 'weights' | 'navlog' | 'fpl' | 'winds';
export type WeightUnit = 'kgs' | 'lbs';

export interface BilingualText {
  de: string;
  en: string;
}

export interface OfpSettings {
  theme: 'dark' | 'light';
  lang: AppLang;
  mode: AppMode;
  simbriefUsername: string;
  uiScale: UiScaleMode;
}

export interface OfpAirport {
  icao: string;
  iata: string;
  name: string;
  elevationFt: number;
  plannedRunway: string;
  metarRaw: string;
  transAltFt: number;
  transLevel: string;
}

export interface OfpDistances {
  greatCircleNm: number;
  flightPlanNm: number;
  airDistanceNam: number;
  routeOverheadNm: number;
  routeOverheadPct: number;
  avgWindCompKt: number; // negative = headwind (M), positive = tailwind (P)
  avgTasKt: number;
  avgGsKt: number;
}

export interface OfpWeights {
  unit: WeightUnit;
  cateringCode: string;
  paxCount: number;
  paxWeightEach: number;
  bagCount: number;
  bagWeightTotal: number;
  cargoWeight: number;
  pttl: number; // Planned Total Load (Payload)
  dom: number; // Dry Operating Mass (OEW)
  zfmMax: number;
  zfmPln: number;
  tomMax: number;
  tomPln: number;
  lamMax: number;
  lamPln: number;
  underloadKg: number;
  underloadLimiter: 'Z' | 'T' | 'L';
  zfmMargin: number;
  tomMargin: number;
  lamMargin: number;
}

export interface OfpFuelLine {
  key: string;
  code: string;
  amount: number | null;
  enduranceMin: number | null;
  highlight?: 'accent' | 'ok' | 'warn' | 'danger';
  note?: string;
}

export interface OfpFuel {
  unit: WeightUnit;
  tripFuel: number;
  tripMin: number;
  contingencyFuel: number;
  contingencyMin: number;
  alternateFuel: number;
  alternateMin: number;
  finalReserveFuel: number;
  finalReserveMin: number;
  additionalFuel: number;
  additionalMin: number;
  plannedTakeoffFuel: number;
  plannedTakeoffMin: number;
  extraFuel: number;
  extraMin: number;
  taxiFuel: number;
  taxiMin: number;
  blockFuel: number;
  blockMin: number;
  maxTankCapacity: number;
  avgFuelFlowPerHr: number;
  tankeringRecommended: boolean;
  tankeringNote: string;
  // Sensitivity (Chapter 06)
  zfmIncr1000KgBurn: number;
  zfmDecr1000KgBurn: number;
  fl2000BelowBurn: number;
  fl2000BelowEetMin: number;
}

export interface OfpAlternate {
  icao: string;
  iata: string;
  name: string;
  runway: string;
  distanceNm: number;
  windCompKt: number;
  flightLevel: number;
  timeMin: number;
  fuelBurn: number;
  finalReserve: number;
  routeString: string;
  metarRaw: string;
}

export interface OfpTimes {
  stdUtc: string; // HHMM
  staUtc: string;
  schedBlockMin: number;
  etdUtc: string;
  etaUtc: string;
  estBlockMin: number;
  estTofUtc: string;
  estLdgUtc: string;
  estAirMin: number;
  taxiOutMin: number;
  taxiInMin: number;
  delayVsSchedMin: number;
}

export interface OfpRouteToken {
  raw: string;
  kind: 'speed_level' | 'sid' | 'dct' | 'airway' | 'waypoint' | 'star';
}

export interface OfpNavFix {
  index: number;
  ident: string;
  name: string;
  airway: string;
  firBoundary?: string; // e.g. GMMM, LPPC, LECM, LFFF
  phase: 'CLB' | 'CRZ' | 'DSC';
  isToc?: boolean;
  isTod?: boolean;
  isDestination?: boolean;
  isIafCandidate?: boolean;
  moraFt: number; // e.g. 3300 -> displayed as 33
  avgTrueTrack: number | null;
  windDirDeg: number;
  windSpdKt: number;
  spdDisplay: string; // e.g. "300" or "788" (Mach .788)
  isMach: boolean;
  gsKt: number | null;
  tasKt: number | null;
  flDisplay: string; // "CLB" | "340" | "DSC"
  altitudeFt: number;
  tempDisplay: string; // "P11" | "-51" | "M06"
  tempIsIsaDev: boolean;
  oatC: number;
  isaDevC: number;
  tropopauseFl: number | null;
  remDistNm: number;
  legDistNm: number;
  legMin: number;
  accMin: number;
  remFuelTon: number;
  fuelUsedTon: number;
}

export interface OfpWindLevelRow {
  fl: number;
  windDir: number;
  windSpd: number;
  oatC: number;
}

export interface OfpWindColumn {
  ident: string;
  stage: 'CLIMB' | 'CRUISE' | 'DESCENT';
  levels: OfpWindLevelRow[];
}

export interface OfpAtcFpl {
  rawBlock: string;
  priority: string; // FF
  aftnAddresses: string[];
  originator: string; // e.g. EDDTSBAB
  callsign: string;
  flightRules: string; // I
  flightType: string; // S
  aircraftIcao: string;
  wakeCategory: string; // M / H / L / J
  equipmentCodes: string; // SDE3FGHIRWY
  surveillanceCodes: string; // LB1
  depIcao: string;
  eobtUtc: string; // 1300
  speedLevel: string; // N0458F340
  routeString: string;
  destIcao: string;
  eetHhmm: string; // 0442
  altnIcaos: string[];
  field18Raw: string;
  pbnCodes: string[];
  dof: string;
  reg: string;
  eetEntries: { fir: string; hhmm: string }[];
  opr: string;
  rvr: string;
  rmk: string;
}

export interface DecodedOfp {
  id: string;
  source: 'simbrief' | 'sample' | 'json';
  simbriefUser?: string;
  ofpRevision: string; // e.g. OFP 1/0/1-21 DEC
  preparedBy: string;
  generatedAtUtc: string;
  flightDateLabel: string;
  // Identities (Chapter 01)
  iataFlightNumber: string; // DE3455
  icaoCallsign: string; // CFG78K
  airlineIcao: string; // CFG
  airlineIata: string; // DE
  registration: string; // D-AICA
  aircraftIcao: string; // A320
  aircraftName: string; // Airbus A320-214
  selcal: string; // AB-DF
  routeName: string; // DEFRTE
  airac: string;
  // Performance & Speed (Chapter 02)
  costIndex: string;
  speedProfile: string; // ECON / MAXSPD / MAXRNG
  perfFactorPct: number; // 0.0
  initFl: number; // 340
  initOatC: number; // -50
  takeoffAlternate: string; // empty or ICAO
  // Core structured modules
  origin: OfpAirport;
  destination: OfpAirport;
  distances: OfpDistances;
  weights: OfpWeights;
  fuel: OfpFuel;
  alternates: OfpAlternate[];
  times: OfpTimes;
  routeTokens: OfpRouteToken[];
  routeStringFull: string;
  sidIdent: string;
  starIdent: string;
  iafCandidate: {
    ident: string;
    starIdent: string;
    runway: string;
  } | null;
  navlog: OfpNavFix[];
  windMatrix: OfpWindColumn[];
  atcFpl: OfpAtcFpl;
  rawPlanText: string;
}

export interface WaypointCheckEntry {
  atoUtc: string;
  actualFobTon: string;
}

export interface UpdaterState {
  status:
    | 'idle'
    | 'dev-mode'
    | 'checking'
    | 'available'
    | 'downloading'
    | 'downloaded'
    | 'not-available'
    | 'error';
  currentVersion: string;
  availableVersion: string | null;
  progressPercent: number;
  restartCountdownSec?: number | null;
  message: string;
}
