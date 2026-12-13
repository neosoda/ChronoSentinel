import { defineConfig, devices } from '@playwright/test';

/**
 * Tests de bout en bout sur le build de production (serveur Fastify + client).
 * Le mot de passe de test n'est utilisÃ© que pour ce serveur Ã©phÃ©mÃ¨re.
 */
const PORT = 8123;
// Navigateur prÃ©installÃ© d'un environnement dont la version diffÃ¨re de @playwright/test (facultatif).
const executablePath = process.env.PW_CHROMIUM_PATH || undefined;
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: `http://127.0.0.1:${PORT}`, screenshot: 'only-on-failure', trace: 'off' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, launchOptions: { executablePath, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } } },
    { name: 'mobile', use: { ...devices['Pixel 7'], launchOptions: { executablePath, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } } },
  ],
  webServer: {
    command: `node -e "require('node:fs').rmSync('var/e2e', { recursive: true, force: true })" && node dist/server/index.mjs`,
    url: `http://127.0.0.1:${PORT}/api/health`,
    reuseExistingServer: false,
    env: {
      PORT: String(PORT),
      DATA_DIR: 'var/e2e',
      COOKIE_SECURE: 'false',
      LOG: 'false',
      // Empreinte scrypt de Â« e2e-password-chronosentinel Â» (test uniquement).
      ADMIN_PASSWORD_HASH:
        'scrypt$P+q199OsSsy/dn1d3tTVSg==$TpeLOBVPpnFvBnFN8ga65Kr9i6WFNHo8Pw9CmqLPrvrg9Q+Vn5/6Yc3kExXwgVz/fYDScY4ONyTtPEft/jtClA==',
    },
  },
});

