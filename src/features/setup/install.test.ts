import { expect, it } from 'vitest';
import { installSteps } from './install';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)';
const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';
const first = (userAgent: string, touchPoints = 0) => installSteps({ userAgent, touchPoints }).steps[0];

it('gives the steps for the device and browser in use', () => {
  expect(first(`${IPHONE} Version/18.5 Mobile/15E148 Safari/604.1`, 5)).toContain('square with an arrow');
  expect(first(`${IPHONE} CriOS/140.0 Mobile/15E148 Safari/604.1`, 5)).toContain('address bar');
  expect(first('Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36', 5)).toContain('three dots');
  expect(first('Mozilla/5.0 (Linux; Android 15) SamsungBrowser/28.0 Chrome/130.0 Mobile Safari/537.36', 5)).toContain('three lines');
  expect(first(`${MAC} Version/18.5 Safari/605.1.15`)).toContain('Add to Dock');
  expect(first(WINDOWS)).toContain('install icon');
  expect(first('Mozilla/5.0 (Windows NT 10.0; rv:140.0) Gecko/20100101 Firefox/140.0')).toBe('Press Ctrl + D, then Save.');
});

it('knows an iPad that says it is a Mac', () => {
  expect(installSteps({ userAgent: `${MAC} Version/18.5 Safari/605.1.15`, touchPoints: 5 }).steps.at(-1)).toContain('iPad');
});
