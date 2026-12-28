export interface Device {
  userAgent: string;
  /** Some iPads say that they are Macs. Only their touch screens give them away. */
  touchPoints: number;
}

export interface InstallSteps {
  title: string;
  steps: readonly string[];
  /** Lists made here don't follow to the Home Screen icon, which keeps its own. */
  isSeparate: boolean;
}

/** The Apple device this is, if it is one that can be on silent and asks before it shares movement. */
export function appleDevice({ userAgent, touchPoints }: Device): 'iPhone' | 'iPad' | null {
  if (/iPad/.test(userAgent) || (/Macintosh/.test(userAgent) && touchPoints > 1)) return 'iPad';
  return /iPhone|iPod/.test(userAgent) ? 'iPhone' : null;
}

export const thisDevice = (): Device => ({ userAgent: navigator.userAgent, touchPoints: navigator.maxTouchPoints });

/** How to keep Pickle handy on this device, in this browser's own words. */
export function installSteps(device: Device): InstallSteps {
  const has = (pattern: RegExp) => pattern.test(device.userAgent);
  const apple = appleDevice(device);
  const onScreen = (steps: readonly string[], isSeparate = false) => ({ title: 'Put Pickle on your Home Screen', steps, isSeparate });

  if (apple) {
    const add = ['Scroll down and tap Add to Home Screen, then Add.', `Open Pickle from its new icon on your ${apple}.`];
    if (has(/CriOS|EdgiOS|FxiOS/)) return onScreen([has(/CriOS/) ? 'Tap Share, at the right of the address bar.' : 'Open the browser’s menu and tap Share.', ...add], true);
    return onScreen(['Tap Share, the square with an arrow. If you can’t see it, tap the three dots first.', ...add], true);
  }
  if (has(/Android/)) {
    if (has(/SamsungBrowser/)) return onScreen(['Tap the menu, the three lines at the bottom.', 'Tap Add page to, then Home screen.']);
    return onScreen(['Tap the menu, the three dots.', 'Tap Add to Home screen or Install, then follow the steps.']);
  }
  const key = has(/Macintosh/) ? '⌘ D' : 'Ctrl + D';
  if (has(/Firefox/)) return { title: 'Bookmark Pickle', steps: [`Press ${key}, then Save.`], isSeparate: false };
  if (has(/Macintosh/) && !has(/Chrome|Edg/)) {
    return { title: 'Put Pickle in your Dock', steps: ['In the File menu, choose Add to Dock, then Add.', `Or press ${key} to bookmark it.`], isSeparate: true };
  }
  return { title: 'Install or bookmark Pickle', steps: ['Click the install icon at the right of the address bar, then Install.', `Or press ${key} to bookmark it.`], isSeparate: false };
}
