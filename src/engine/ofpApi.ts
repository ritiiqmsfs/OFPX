import type { UiScaleMode, UpdaterState } from '../types/ofp';

interface OfpElectronBridge {
  isElectron: boolean;
  platform: string;
  fetchSimbrief: (params: { username?: string; userid?: string }) => Promise<Record<string, unknown>>;
  fetchWeatherAtis: (params: { icao: string; source?: string }) => Promise<{ metarRaw?: string }>;
  getUpdaterState: () => Promise<UpdaterState>;
  checkForUpdates: () => Promise<UpdaterState>;
  quitAndInstallUpdate: () => Promise<boolean>;
  copyToClipboard?: (text: string) => Promise<boolean>;
  setUiScale?: (mode: UiScaleMode) => Promise<{ mode: UiScaleMode; factor: number }>;
  onUiScaleChanged?: (
    callback: (payload: { mode: UiScaleMode; factor: number }) => void
  ) => () => void;
  onUpdaterEvent: (callback: (state: UpdaterState) => void) => () => void;
}

declare global {
  interface Window {
    ofpX?: OfpElectronBridge;
  }
}

export function isElectronEnv(): boolean {
  return Boolean(window.ofpX?.isElectron);
}

export async function fetchSimbriefOfpRaw(
  usernameOrId: string
): Promise<Record<string, unknown>> {
  const trimmed = usernameOrId.trim();
  if (!trimmed) throw new Error('Please enter a SimBrief Username or numeric Pilot ID.');
  const payload = /^\d+$/.test(trimmed) ? { userid: trimmed } : { username: trimmed };

  if (window.ofpX?.fetchSimbrief) {
    return window.ofpX.fetchSimbrief(payload);
  }

  const res = await fetch('/api/simbrief', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `SimBrief request failed (${res.status})`);
  }
  return data as Record<string, unknown>;
}

export async function applyUiScale(
  mode: UiScaleMode
): Promise<{ mode: UiScaleMode; factor: number } | null> {
  if (!window.ofpX?.setUiScale) return null;
  try {
    return await window.ofpX.setUiScale(mode);
  } catch {
    return null;
  }
}

export function subscribeUiScaleChanges(
  callback: (payload: { mode: UiScaleMode; factor: number }) => void
): () => void {
  if (!window.ofpX?.onUiScaleChanged) return () => {};
  return window.ofpX.onUiScaleChanged(callback);
}

export async function getUpdaterState(): Promise<UpdaterState | null> {
  if (!window.ofpX?.getUpdaterState) return null;
  return window.ofpX.getUpdaterState();
}

export async function triggerCheckForUpdates(): Promise<UpdaterState | null> {
  if (!window.ofpX?.checkForUpdates) return null;
  return window.ofpX.checkForUpdates();
}

export async function triggerQuitAndInstall(): Promise<boolean> {
  if (!window.ofpX?.quitAndInstallUpdate) return false;
  return window.ofpX.quitAndInstallUpdate();
}

export function subscribeUpdaterEvents(callback: (state: UpdaterState) => void): () => void {
  if (!window.ofpX?.onUpdaterEvent) return () => {};
  return window.ofpX.onUpdaterEvent(callback);
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  if (window.ofpX?.copyToClipboard) {
    try {
      const ok = await window.ofpX.copyToClipboard(text);
      if (ok) return true;
    } catch {
      // Fall through
    }
  }
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through
    }
  }
  if (typeof document !== 'undefined') {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
  return false;
}
