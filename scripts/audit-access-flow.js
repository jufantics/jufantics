const { chromium } = require('playwright');

const base = process.env.JUFANTICS_BASE_URL || 'http://127.0.0.1:8765';

(async () => {
  const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.JUFANTICS_CHROME || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  });
  const context = await browser.newContext({ viewport: { width: 1365, height: 900 }, serviceWorkers: 'block' });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  await page.route('**/auth-supabase.js*', route => route.fulfill({
    contentType: 'application/javascript; charset=utf-8',
    body: `window.JufanticsRemoteAuth={configured:true,snapshot:()=>null,ready:async()=>null,sendMagicLink:async email=>{window.__magicEmail=email}};`
  }));
  const result = {};

  await page.goto(`${base}/mundo-cuentos/index.html#biblioteca`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof window.openOwnedStory === 'function');
  await page.evaluate(() => window.openOwnedStory('cueva-de-cristal'));
  result.dialogOpen = await page.locator('#launchAccess').evaluate(dialog => dialog.open);
  result.loginLink = await page.locator('#launchAccess a[href="cuenta.html"]').textContent();
  result.recoveryLink = await page.locator('#launchAccess a[href="cuenta.html?accion=recuperar"]').textContent();
  result.emailHiddenByDefault = !(await page.locator('.launch-email-option').evaluate(details => details.open));

  await page.locator('#launchAccess a[href="cuenta.html"]').click();
  await page.waitForLoadState('domcontentloaded');
  await page.locator('#magicLinkForm').waitFor({ state: 'visible' });
  result.emailOnlyFormVisible = await page.locator('#magicLinkForm').isVisible();
  result.magicEmailVisible = await page.locator('#magicEmail').isVisible();
  result.freeMonthCopyVisible = (await page.locator('.account-panel').textContent()).includes('mes gratuito');
  result.passwordFallbackPresent = await page.locator('#remoteLoginForm').count() === 1;
  result.recoveryButtonPresent = await page.locator('#showRecovery').count() === 1;
  await page.locator('#magicEmail').fill('prueba@example.com');
  await page.locator('#magicLinkForm button[type="submit"]').click();
  await page.waitForFunction(() => window.__magicEmail === 'prueba@example.com');
  result.magicLinkSubmitted = (await page.locator('#magicLinkStatus').textContent()).includes('Revisa tu correo');

  await page.goto(`${base}/mundo-cuentos/cuenta.html?accion=recuperar`, { waitUntil: 'domcontentloaded' });
  await page.locator('#remoteRecoveryForm').waitFor({ state: 'visible' });
  result.directRecoveryVisible = await page.locator('#remoteRecoveryForm').isVisible();

  if (['127.0.0.1', 'localhost'].includes(new URL(base).hostname)) {
    const reviewContext = await browser.newContext({ serviceWorkers: 'block' });
    const reviewPage = await reviewContext.newPage();
    await reviewPage.goto(`${base}/mundo-cuentos/cuenta.html`, { waitUntil: 'domcontentloaded' });
    await reviewPage.locator('#testAccountForm').waitFor({ state: 'visible' });
    await reviewPage.locator('#accountAdult').fill('Auditoría JUFANTICS');
    await reviewPage.locator('#accountEmail').fill('auditoria@jufantics.local');
    await reviewPage.locator('#accountReader').fill('Lector');
    await reviewPage.locator('#accountPin').fill('2026');
    await reviewPage.locator('#accountCode').fill('JUFANTICS-PRUEBA-100');
    await reviewPage.locator('#accountConfirm').check();
    await reviewPage.locator('#testAccountForm button[type="submit"]').click();
    await reviewPage.locator('.account-status').waitFor({ state: 'visible' });
    result.localReviewAccountActive = (await reviewPage.locator('.account-status').textContent()).includes('Cuenta activa');
    await reviewPage.goto(`${base}/mundo-cuentos/index.html#biblioteca`, { waitUntil: 'domcontentloaded' });
    await reviewPage.waitForFunction(() => document.querySelectorAll('[data-owned-story]').length === 15);
    await reviewPage.evaluate(() => openOwnedStory('cueva-de-cristal'));
    await reviewPage.waitForURL('**/lector-cuento.html?cuento=cueva-de-cristal');
    result.localPremiumStoryOpened = true;
    await reviewContext.close();
  }

  console.log(JSON.stringify(result, null, 2));
  if (Object.values(result).some(value => value === false || value == null || value === '')) process.exitCode = 1;
  await browser.close();
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
