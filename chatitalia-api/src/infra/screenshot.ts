import { existsSync } from 'node:fs';
import puppeteer from 'puppeteer-core';
import { whatsSchedule as scheduleConfig } from '../config';

export async function captureElement(url: string, selector: string): Promise<Buffer> {
  if (!existsSync(scheduleConfig.chromePath)) {
    throw new Error(`Chromium não encontrado em ${scheduleConfig.chromePath} (defina CHROME_PATH)`);
  }

  const browser = await puppeteer.launch({
    executablePath: scheduleConfig.chromePath,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 540, height: 960, deviceScaleFactor: 2 });
    await page.goto(url, { waitUntil: 'networkidle0', timeout: 30000 });

    const element = await page.waitForSelector(selector, { timeout: 20000 });
    if (!element) throw new Error(`elemento ${selector} não apareceu em ${url}`);
    await page.evaluate(() => (globalThis as any).document.fonts.ready);

    return Buffer.from(await element.screenshot({ type: 'png' }));
  } finally {
    await browser.close();
  }
}
