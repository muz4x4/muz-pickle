import { defineConfig, devices } from '@playwright/test';

/** Runs the built app, as people get it, in the engines of Chrome and of Safari. */
export default defineConfig({
  testDir: 'tests',
  forbidOnly: true,
  fullyParallel: true,
  use: { baseURL: 'http://localhost:4173/muz-pickle/' },
  webServer: { command: 'npm run preview -- --port 4173 --strictPort', url: 'http://localhost:4173/muz-pickle/', reuseExistingServer: true },
  projects: [
    {
      name: 'chrome-phone',
      use: { ...devices['Pixel 7'], launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } },
    },
    { name: 'safari-ipad', use: devices['iPad Mini'], testIgnore: ['**/offline.spec.ts', '**/update.spec.ts'] },
  ],
});
