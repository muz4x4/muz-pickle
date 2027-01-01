/** Small choices that belong to this device, not to the lists. They are never in a backup. */
export interface DeviceSettings {
  isMuted: boolean;
  /** Whether the welcome screen has been answered, and the setup steps finished. */
  setup: 'not-started' | 'started' | 'finished';
  hasSeenTerms: boolean;
  /** Set while a backup is being handed over, so an interrupted one can be finished. */
  isBackingUp: boolean;
  /** Shaking was turned on. iPhones forget that each time the app is opened, so it is asked for again. */
  wantsShaking: boolean;
  /** Told about silent mode, by the setup guide or the first show. */
  knowsSilentMode: boolean;
  /** One shake plays the whole show, where there could be one for every round. */
  shakesOnce: boolean;
}

const KEY = 'muz-pickle-settings';
const FIRST: DeviceSettings = { isMuted: false, setup: 'not-started', hasSeenTerms: false, isBackingUp: false, wantsShaking: false, knowsSilentMode: false, shakesOnce: false };

/** Losing one of these choices does no harm, so a browser that refuses them is not a fault. */
export function readSettings(): DeviceSettings {
  try {
    return { ...FIRST, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<DeviceSettings>) };
  } catch {
    return FIRST;
  }
}

export function writeSettings(settings: DeviceSettings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // See readSettings.
  }
}
