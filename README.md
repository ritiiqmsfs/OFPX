<p align="center">
  <img src="assets/ofpx-logo.png" alt="OFPX Logo" width="160" />
</p>

<h1 align="center">OFPX</h1>

<p align="center">
  <strong>Interactive SimBrief OFP Decoder &amp; Enroute Companion for MSFS 2024 &amp; X-Plane</strong><br />
  Sister app to <a href="https://github.com/ritiiqmsfs/BriefingX">BriefingX</a> — built in the exact same aerospace EFB design system.
</p>

---

## Features

- **01 · Flight & Dist**: Decodes IATA Flight Number vs. ICAO Callsign vs. Registration/SELCAL, Landing Elevation & Take-off Alternate rules, Cost Index / Perf Factor / Wind Component, and compares Great Circle (`G/C`), Flight Plan (`F/P`), and Air Distance (`NAM`) with live verification math.
- **02 · Weights & Fuel**: Full `ZFM`/`TOM`/`LAM` mass limits table, **Lowest-of-Three Underload (`UNDL`)**, complete Fuel Ladder (`TRIP` → `FINAL RES` Min/Mayday rule → `PLNTOF` → `BLOCK / MTCAP`), interactive **Fuel Sensitivity Simulator** (`ZFW ±3000 kg`, `FL −2000/−4000 ft`), **Tankering Calculator**, Alternate Info, and `OFB/TOF/LDG/ONB` time log.
- **03 · Route & Navlog**: Clickable Route String Token Decoder, automatic **Initial Approach Fix (IAF)** detection for MCDU/FMC transition entry, interactive 2-line Navlog with FIR boundary badges, column decoder (`MORA`, `AVTT`, `W/V`, `TMP` ISA-Dev vs. OAT, `TP`), **Live Enroute Progress & Fuel-Leak Monitor** (`ATOT → ETO/ATO/FOB`), and interactive **ISA & Tropopause Calculator**.
- **04 · ATC FPL**: Full raw `(FPL-...)` telegram with 1-click copy, AFTN address decoder, ICAO Fields 7–16 (`10a` Equipment & `10b` Surveillance chips), and Field 18 (`PBN/`, `DOF/`, `REG/`, `EET/` FIR crossing timeline).
- **05 · Winds & X-Ray**: Upper Winds Matrix (`CLIMB` / Cruise Fixes / `DESCENT`, jetstream highlighting `≥ 70 kt`, 1-click Copy Cruise Winds) and the searchable **Original OFP X-Ray View**.
- **DE / EN & Decode / Flight Modes**: Instant bilingual explanations (German & English) while keeping authentic ICAO aviation codes intact, plus compact Flight mode, Dark & Bright themes, true-centered operator airline logo, and native Display Auto-Scaler.
- **Silent Auto-Updates**: Automatic background update check & install via GitHub Releases.

## Security & Architecture

- Electron hardened with `sandbox: true`, `contextIsolation: true`, `nodeIntegration: false`, strict Content Security Policy (CSP), and IPC sender verification.
- Zero external tracking or telemetry; SimBrief fetches happen directly via the built-in hardened proxy.
- Verified with `oxlint` (0 errors/warnings), TypeScript strict checks, and `npm audit --omit=dev` (0 vulnerabilities).

## Download

Grab the latest Windows installer (`OFPX-Setup-x.x.x-x64.exe`) from [**GitHub Releases**](https://github.com/ritiiqmsfs/OFPX/releases/latest).
