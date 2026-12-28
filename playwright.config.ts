import { defineConfig, devices } from '@playwright/test';

/** Runs the built app, as people get it, in the engines of Chrome and of Safari. */
export default defineConfig({
  testDir: 'tests',
  forbidOnly: true,
  fullyParallel: true,
  // GitHub's computers have no graphics chip. Two browsers drawing 3D at once froze one of them.
  workers: process.env.CI ? 1 : 2,
  use: { baseURL: 'http://localhost:4173/muz-pickle/' },
  webServer: { command: 'npm run preview -- --port 4173 --strictPort', url: 'http://localhost:4173/muz-pickle/', reuseExistingServer: true },
  projects: [
    {
      name: 'chrome-phone',
      // Fewer dots to draw, for the same reason.
      use: { ...devices['Pixel 7'], deviceScaleFactor: 1, launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } },
    },
    { name: 'safari-ipad', use: devices['iPad Mini'], testIgnore: ['**/offline.spec.ts', '**/update.spec.ts'] },
  ],
});
