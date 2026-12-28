import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Compass,
  FileCode2,
  FileText,
  Moon,
  PlaneTakeoff,
  RefreshCw,
  Scale,
  Settings,
  Sun,
  Wind,
} from 'lucide-react';
import type {
  DecodedOfp,
  OfpNavTab,
  OfpSettings,
  UpdaterState,
  WaypointCheckEntry,
} from './types/ofp';
import { SAMPLE_PDF_OFP } from './data/sampleOfp';
import { tr } from './data/aviationDecoders';
import {
  applyUiScale,
  fetchSimbriefOfpRaw,
  getUpdaterState,
  subscribeUiScaleChanges,
  subscribeUpdaterEvents,
  triggerCheckForUpdates,
  triggerQuitAndInstall,
} from './engine/ofpApi';
import { parseSimbriefToDecodedOfp } from './engine/ofpParser';
import { AirlineLogo } from './components/AirlineLogo';
import { FlightDistView } from './components/FlightDistView';
import { WeightsFuelView } from './components/WeightsFuelView';
import { RouteNavlogView } from './components/RouteNavlogView';
import { AtcFplView } from './components/AtcFplView';
import { WindsXrayView } from './components/WindsXrayView';
import { OfpImportModal } from './components/OfpImportModal';
import { SettingsModal } from './components/SettingsModal';

const SETTINGS_KEY = 'ofpx_settings_v1';

const DEFAULT_SETTINGS: OfpSettings = {
  theme: 'dark',
  lang: 'de',
  mode: 'decode',
  simbriefUsername: '',
  uiScale: 'auto',
};

function loadSavedSettings(): OfpSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<OfpSettings>;
    return {
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      lang: parsed.lang === 'en' ? 'en' : 'de',
      mode: parsed.mode === 'flight' ? 'flight' : 'decode',
      simbriefUsername: typeof parsed.simbriefUsername === 'string' ? parsed.simbriefUsername : '',
      uiScale: parsed.uiScale || 'auto',
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export default function App() {
  const [settings, setSettings] = useState<OfpSettings>(loadSavedSettings);
  const [ofp, setOfp] = useState<DecodedOfp>(SAMPLE_PDF_OFP);
  const [activeTab, setActiveTab] = useState<OfpNavTab>('flight');
  const [importOpen, setImportOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [liveScaleFactor, setLiveScaleFactor] = useState(1);
  const [updater, setUpdater] = useState<UpdaterState | null>(null);

  // Enroute live tracking state (preserved across tab switches)
  const [atotUtc, setAtotUtc] = useState<string>(SAMPLE_PDF_OFP.times.estTofUtc);
  const [waypointChecks, setWaypointChecks] = useState<Record<string, WaypointCheckEntry>>({});

  const updateSettings = useCallback((patch: Partial<OfpSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  // Apply theme attribute to root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
  }, [settings.theme]);

  // Apply native Electron Display Auto-Scaler
  useEffect(() => {
    let active = true;
    applyUiScale(settings.uiScale).then((res) => {
      if (active && res && Number.isFinite(res.factor)) {
        setLiveScaleFactor(res.factor);
      }
    });
    const unsub = subscribeUiScaleChanges((payload) => {
      if (active && Number.isFinite(payload.factor)) {
        setLiveScaleFactor(payload.factor);
      }
    });
    return () => {
      active = false;
      unsub();
    };
  }, [settings.uiScale]);

  // Subscribe to Electron Auto-Updater
  useEffect(() => {
    let active = true;
    getUpdaterState().then((s) => {
      if (active && s) setUpdater(s);
    });
    const unsub = subscribeUpdaterEvents((s) => {
      if (active) setUpdater(s);
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const handleLoadedOfp = useCallback(
    (nextOfp: DecodedOfp, savedUsername?: string) => {
      setOfp(nextOfp);
      setAtotUtc(nextOfp.times.estTofUtc);
      setWaypointChecks({});
      setFetchError(null);
      if (savedUsername !== undefined) {
        updateSettings({ simbriefUsername: savedUsername });
      }
    },
    [updateSettings]
  );

  // Auto-fetch saved SimBrief user on initial mount
  useEffect(() => {
    const savedUser = settings.simbriefUsername.trim();
    if (!savedUser) return;
    let cancelled = false;
    setRefreshing(true);
    fetchSimbriefOfpRaw(savedUser)
      .then((raw) => {
        if (cancelled) return;
        const parsed = parseSimbriefToDecodedOfp(raw, 'simbrief', savedUser);
        handleLoadedOfp(parsed);
      })
      .catch((err) => {
        if (!cancelled) {
          setFetchError(err instanceof Error ? err.message : String(err));
        }
      })
      .finally(() => {
        if (!cancelled) setRefreshing(false);
      });
    return () => {
      cancelled = true;
    };
    // Run only once on startup for saved SimBrief user
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRefreshSimbrief = async () => {
    const savedUser = settings.simbriefUsername.trim();
    if (!savedUser) {
      setImportOpen(true);
      return;
    }
    setRefreshing(true);
    setFetchError(null);
    try {
      const raw = await fetchSimbriefOfpRaw(savedUser);
      const parsed = parseSimbriefToDecodedOfp(raw, 'simbrief', savedUser);
      handleLoadedOfp(parsed);
    } catch (err) {
      setFetchError(err instanceof Error ? err.message : String(err));
    } finally {
      setRefreshing(false);
    }
  };

  const handleUpdateCheck = useCallback((key: string, patch: Partial<WaypointCheckEntry>) => {
    setWaypointChecks((prev) => ({
      ...prev,
      [key]: {
        atoUtc: prev[key]?.atoUtc || '',
        actualFobTon: prev[key]?.actualFobTon || '',
        ...patch,
      },
    }));
  }, []);

  const lang = settings.lang;
  const navTabs: { id: OfpNavTab; step: string; label: string; icon: React.ReactNode }[] = [
    {
      id: 'flight',
      step: '01',
      label: tr(lang, 'Flight & Dist', 'Flight & Dist'),
      icon: <PlaneTakeoff size={14} />,
    },
    {
      id: 'weights',
      step: '02',
      label: tr(lang, 'Weights & Fuel', 'Weights & Fuel'),
      icon: <Scale size={14} />,
    },
    {
      id: 'navlog',
      step: '03',
      label: tr(lang, 'Route & Navlog', 'Route & Navlog'),
      icon: <Compass size={14} />,
    },
    {
      id: 'fpl',
      step: '04',
      label: 'ATC FPL',
      icon: <FileCode2 size={14} />,
    },
    {
      id: 'winds',
      step: '05',
      label: tr(lang, 'Winds & X-Ray', 'Winds & X-Ray'),
      icon: <Wind size={14} />,
    },
  ];

  const openModalExclusive = (target: 'import' | 'settings') => {
    setImportOpen(target === 'import');
    setSettingsOpen(target === 'settings');
  };

  const hasUpdateDot =
    updater?.status === 'available' ||
    updater?.status === 'downloading' ||
    updater?.status === 'downloaded';

  return (
    <div className="bx-shell">
      {/* 2-Row Aerospace EFB Header (Exact BriefingX v2.0.1 Structure) */}
      <header className="bx-header-shell">
        <div className="bx-topbar">
          {/* Left: Brand Icon + Flight Selector + Decode/Flight Mode Toggle */}
          <div className="topbar-left">
            <button
              type="button"
              className="topbar-brand-btn"
              onClick={() => setActiveTab('flight')}
              title="OFPX — Interactive SimBrief OFP Decoder"
            >
              <img src="/icon.png" alt="OFPX" width={34} height={34} style={{ display: 'block' }} />
            </button>

            <button
              type="button"
              className="flight-trigger"
              onClick={() => openModalExclusive('import')}
              title={tr(lang, 'SimBrief OFP wechseln / laden', 'Switch or fetch SimBrief OFP')}
            >
              <FileText size={14} color="var(--accent)" />
              <strong className="mono">{ofp.icaoCallsign}</strong>
              <span style={{ color: 'var(--text-3)' }}>·</span>
              <span className="mono">
                {ofp.origin.icao} → {ofp.destination.icao}
              </span>
              <span className="topbar-trigger-aircraft mono" style={{ color: 'var(--text-3)' }}>
                {ofp.aircraftIcao}
              </span>
            </button>

            <div className="topbar-phase-tabs" role="tablist" aria-label="View Mode">
              <button
                type="button"
                role="tab"
                aria-selected={settings.mode === 'decode'}
                className={`phase-tab ${settings.mode === 'decode' ? 'active' : ''}`}
                onClick={() => updateSettings({ mode: 'decode' })}
              >
                <BookOpen size={13} />
                Decode
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={settings.mode === 'flight'}
                className={`phase-tab ${settings.mode === 'flight' ? 'active' : ''}`}
                onClick={() => updateSettings({ mode: 'flight' })}
              >
                Flight
              </button>
            </div>
          </div>

          {/* Center: True 50%-Centered Operator Airline Logo */}
          <div className="topbar-center">
            <AirlineLogo
              key={`${ofp.airlineIcao}-${ofp.icaoCallsign}-${settings.theme}`}
              airlineIcao={ofp.airlineIcao}
              callsign={ofp.icaoCallsign}
              theme={settings.theme}
            />
          </div>

          {/* Right: DE/EN Toggle + Refresh OFP + Theme + Settings */}
          <div className="topbar-right">
            <div className="segmented-pill" aria-label="Language">
              <button
                type="button"
                className={`seg-btn ${settings.lang === 'de' ? 'active' : ''}`}
                onClick={() => updateSettings({ lang: 'de' })}
              >
                DE
              </button>
              <button
                type="button"
                className={`seg-btn ${settings.lang === 'en' ? 'active' : ''}`}
                onClick={() => updateSettings({ lang: 'en' })}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              className="btn btn-sm"
              onClick={handleRefreshSimbrief}
              disabled={refreshing}
              title={tr(lang, 'SimBrief OFP aktualisieren', 'Refresh SimBrief OFP')}
            >
              <RefreshCw size={13} className={refreshing ? 'spin' : ''} />
              <span className="hide-compact">
                {settings.simbriefUsername ? 'SimBrief' : tr(lang, 'OFP laden', 'Load OFP')}
              </span>
            </button>

            <button
              type="button"
              className="topbar-icon-btn"
              onClick={() =>
                updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
              }
              title={settings.theme === 'dark' ? 'Bright Day Mode' : 'Dark Cockpit Mode'}
              aria-label="Toggle theme"
            >
              {settings.theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>

            <button
              type="button"
              className="topbar-icon-btn"
              onClick={() => openModalExclusive('settings')}
              title={tr(lang, 'Einstellungen', 'Settings')}
              aria-label="Settings"
            >
              <Settings size={15} />
              {hasUpdateDot && <span className="topbar-update-dot" />}
            </button>
          </div>
        </div>

        {/* Row 2: Centered 01–05 Sequential OFP Decoder Tabs */}
        <nav className="bx-subnav" aria-label="OFP Sections">
          <div className="bx-subnav-inner">
            {navTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`subnav-tab ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                <span className="subnav-step-num">{tab.step}</span>
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </nav>
      </header>

      {/* Main Content Workspace */}
      <main className="bx-workspace">
        <div className="bx-content">
          {updater?.status === 'downloaded' && (
            <div className="notice notice-ok">
              <div>
                <strong>OFPX v{updater.availableVersion}</strong> — {updater.message}
              </div>
              <button
                type="button"
                className="btn btn-sm btn-accent"
                onClick={() => triggerQuitAndInstall()}
              >
                {tr(lang, 'Jetzt neu starten', 'Restart Now')}
              </button>
            </div>
          )}

          {fetchError && (
            <div className="notice notice-warn">
              <div>
                <strong>{tr(lang, 'SimBrief-Abruf fehlgeschlagen:', 'SimBrief fetch failed:')}</strong>{' '}
                {fetchError}
              </div>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => setFetchError(null)}
              >
                OK
              </button>
            </div>
          )}

          {activeTab === 'flight' && (
            <FlightDistView ofp={ofp} lang={lang} mode={settings.mode} />
          )}
          {activeTab === 'weights' && (
            <WeightsFuelView ofp={ofp} lang={lang} mode={settings.mode} />
          )}
          {activeTab === 'navlog' && (
            <RouteNavlogView
              ofp={ofp}
              lang={lang}
              mode={settings.mode}
              atotUtc={atotUtc}
              onChangeAtotUtc={setAtotUtc}
              checks={waypointChecks}
              onUpdateCheck={handleUpdateCheck}
            />
          )}
          {activeTab === 'fpl' && (
            <AtcFplView ofp={ofp} lang={lang} mode={settings.mode} />
          )}
          {activeTab === 'winds' && (
            <WindsXrayView
              ofp={ofp}
              lang={lang}
              mode={settings.mode}
              onJumpTab={setActiveTab}
            />
          )}
        </div>
      </main>

      <OfpImportModal
        open={importOpen}
        lang={lang}
        initialUsername={settings.simbriefUsername}
        onClose={() => setImportOpen(false)}
        onLoadedOfp={handleLoadedOfp}
      />

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        liveScaleFactor={liveScaleFactor}
        updater={updater}
        onClose={() => setSettingsOpen(false)}
        onUpdateSettings={updateSettings}
        onCheckUpdates={() => triggerCheckForUpdates()}
      />
    </div>
  );
}
