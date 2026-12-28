/* global document */
/**
 * Photographie le livre fermé dans la scène elle-même : image d'ouverture affichée avant la 3D, et à sa place sans WebGL.
 * Usage : npm run build && npm start, puis node scripts/livre/portrait.mjs [http://127.0.0.1:8080]
 */
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';

const base = process.argv[2] ?? 'http://127.0.0.1:8080';
const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const prendre = async (nom, width, height, deviceScaleFactor) => {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor });
  await page.goto(base);
  await page.waitForSelector('.livre[data-scene="prete"]', { timeout: 60_000 });
  await page.addStyleTag({ content: '.livre{height:100vh!important}.livre-titre,.livre-voile,.site-header,.tab-bar,nav{display:none!important}' });
  await page.waitForTimeout(3000);
  const png = (await page.locator('.livre-scene').screenshot()).toString('base64');
  const webp = await page.evaluate(async (b) => {
    const i = new globalThis.Image(); i.src = `data:image/png;base64,${b}`; await i.decode();
    const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0);
    return c.toDataURL('image/webp', 0.82).split(',')[1];
  }, png);
  writeFileSync(new URL(`../../src/ui/livre/assets/${nom}.webp`, import.meta.url), Buffer.from(webp, 'base64'));
  await page.close();
};
await Promise.all([prendre('portrait', 1440, 810, 1.75), prendre('portrait-mobile', 412, 781, 2)]);
await browser.close();
