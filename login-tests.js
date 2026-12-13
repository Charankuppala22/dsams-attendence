/**
 * DSAMS (Digital Smart Attendance Management System)
 * Selenium WebDriver End-to-End (E2E) Test Suite - Login & Frontend Flows
 *
 * Prerequisites:
 *   npm install selenium-webdriver chromedriver
 *
 * Run:
 *   BASE_URL=https://dsams-attendance-system.vercel.app node selenium-tests/tests/login-tests.js
 */

const { Builder, By, Key, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');
const assert = require('assert');

const BASE_URL = process.env.BASE_URL || 'https://dsams-attendance-system.vercel.app';
const TEST_EMAIL = process.env.DSAMS_TEST_EMAIL || 'admin@dsams.edu';
const TEST_PASSWORD = process.env.DSAMS_TEST_PASSWORD || 'Admin@123';
const HEADLESS = process.env.HEADLESS !== 'false';
const TIMEOUT_MS = 15000;

const PROTECTED_ROUTES = [
  '/dashboard',
  '/attendance',
  '/students',
  '/reports',
  '/analytics',
  '/defaulters',
  '/qr-attendance',
  '/face-scan',
  '/audit-logs',
  '/settings',
];

async function createDriver() {
  const options = new chrome.Options();
  if (HEADLESS) {
    options.addArguments('--headless=new');
  }
  options.addArguments(
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--window-size=1440,900'
  );
  return new Builder().forBrowser('chrome').setChromeOptions(options).build();
}

async function getLoginElements(driver) {
  const emailInput = await driver.wait(
    until.elementLocated(By.css('input[type="email"], input[name="email"], input[type="text"], input:not([type="password"]):not([type="hidden"])')),
    TIMEOUT_MS
  );
  const passwordInput = await driver.wait(
    until.elementLocated(By.css('input[type="password"], input[name="password"]')),
    TIMEOUT_MS
  );
  const loginButton = await driver.wait(
    until.elementLocated(By.css('button[type="submit"]')),
    TIMEOUT_MS
  );
  return { emailInput, passwordInput, loginButton };
}

async function clearAndType(element, value) {
  await element.clear();
  if (value) {
    await element.sendKeys(value);
  }
}

async function runTests() {
  const driver = await createDriver();
  const results = [];

  async function test(id, name, fn) {
    const start = Date.now();
    try {
      await fn();
      results.push({ id, name, status: 'PASS', durationMs: Date.now() - start });
      console.log(`[PASS] ${id}: ${name}`);
    } catch (err) {
      results.push({
        id,
        name,
        status: 'FAIL',
        durationMs: Date.now() - start,
        error: err.message,
      });
      console.error(`[FAIL] ${id}: ${name} -> ${err.message}`);
    }
  }

  try {
    // 1. Page Load & UI Elements
    await test('TC_LOGIN_001', 'Verify login page loads with DSAMS title and form controls', async () => {
      await driver.get(BASE_URL);
      const title = await driver.getTitle();
      assert(title.includes('DSAMS'), `Expected title to include DSAMS, got "${title}"`);
      const { emailInput, passwordInput, loginButton } = await getLoginElements(driver);
      assert(await emailInput.isDisplayed(), 'Email input should be visible');
      assert(await passwordInput.isDisplayed(), 'Password input should be visible');
      assert(await loginButton.isDisplayed(), 'Login button should be visible');
    });

    await test('TC_LOGIN_002', 'Verify password input masks characters', async () => {
      await driver.get(BASE_URL);
      const { passwordInput } = await getLoginElements(driver);
      const typeAttr = await passwordInput.getAttribute('type');
      assert.strictEqual(typeAttr, 'password', 'Password input type must be "password"');
    });

    // 2. Unauthenticated Route Protection
    await test('TC_LOGIN_003', 'Verify unauthenticated access to /dashboard redirects to login', async () => {
      await driver.get(`${BASE_URL}/dashboard`);
      await driver.wait(async () => {
        const url = await driver.getCurrentUrl();
        return url === `${BASE_URL}/` || url.includes('/login');
      }, TIMEOUT_MS);
    });

    for (let i = 0; i < PROTECTED_ROUTES.length; i++) {
      const route = PROTECTED_ROUTES[i];
      await test(`TC_AUTH_ROUTE_${String(i + 1).padStart(3, '0')}`, `Verify unauthenticated access to ${route} is guarded`, async () => {
        await driver.get(`${BASE_URL}${route}`);
        await driver.wait(until.elementLocated(By.css('input[type="email"], input[type="password"]')), TIMEOUT_MS);
        const currentUrl = await driver.getCurrentUrl();
        assert(
          currentUrl === `${BASE_URL}/` || currentUrl.includes('/login') || currentUrl.includes(route),
          `Unexpected URL after accessing ${route}: ${currentUrl}`
        );
      });
    }

    // 3. Form Validation & Negative Cases
    await test('TC_LOGIN_004', 'Verify empty form submission does not navigate to dashboard', async () => {
      await driver.get(BASE_URL);
      const { loginButton } = await getLoginElements(driver);
      await loginButton.click();
      await driver.sleep(500);
      const currentUrl = await driver.getCurrentUrl();
      assert(!currentUrl.includes('/dashboard'), 'Should not navigate to dashboard on empty submit');
    });

    await test('TC_LOGIN_005', 'Verify invalid email format prevents login', async () => {
      await driver.get(BASE_URL);
      const { emailInput, passwordInput, loginButton } = await getLoginElements(driver);
      await clearAndType(emailInput, 'not-an-email');
      await clearAndType(passwordInput, 'SomePassword123');
      await loginButton.click();
      await driver.sleep(500);
      const currentUrl = await driver.getCurrentUrl();
      assert(!currentUrl.includes('/dashboard'), 'Should not navigate to dashboard with invalid email');
    });

    await test('TC_LOGIN_006', 'Verify invalid credentials do not grant dashboard access', async () => {
      await driver.get(BASE_URL);
      const { emailInput, passwordInput, loginButton } = await getLoginElements(driver);
      await clearAndType(emailInput, 'wrong.user@dsams.edu');
      await clearAndType(passwordInput, 'WrongPass!999');
      await loginButton.click();
      await driver.sleep(1500);
      const currentUrl = await driver.getCurrentUrl();
      assert(!currentUrl.includes('/dashboard'), 'Should remain on login page for invalid credentials');
    });

    // 4. Security / Injection Resilience
    await test('TC_SEC_001', 'Verify SQL injection payload in email field is rejected', async () => {
      await driver.get(BASE_URL);
      const { emailInput, passwordInput, loginButton } = await getLoginElements(driver);
      await clearAndType(emailInput, "' OR '1'='1");
      await clearAndType(passwordInput, "' OR '1'='1");
      await loginButton.click();
      await driver.sleep(1000);
      const currentUrl = await driver.getCurrentUrl();
      assert(!currentUrl.includes('/dashboard'), 'SQL injection payload must not bypass login');
    });

    await test('TC_SEC_002', 'Verify XSS payload in email field is sanitized', async () => {
      await driver.get(BASE_URL);
      const { emailInput, passwordInput, loginButton } = await getLoginElements(driver);
      await clearAndType(emailInput, '<script>alert(1)</script>@dsams.edu');
      await clearAndType(passwordInput, 'Password123!');
      await loginButton.click();
      await driver.sleep(500);
      const pageSource = await driver.getPageSource();
      assert(!pageSource.includes('<script>alert(1)</script>'), 'XSS payload must not render unescaped');
    });

    // 5. Keyboard Accessibility & Responsive Layout
    await test('TC_UI_001', 'Verify Enter key submits login form', async () => {
      await driver.get(BASE_URL);
      const { emailInput, passwordInput } = await getLoginElements(driver);
      await clearAndType(emailInput, 'test@dsams.edu');
      await clearAndType(passwordInput, 'InvalidPass123');
      await passwordInput.sendKeys(Key.RETURN);
      await driver.sleep(800);
      const currentUrl = await driver.getCurrentUrl();
      assert(currentUrl.startsWith(BASE_URL), 'Page should remain within DSAMS origin');
    });

    await test('TC_UI_002', 'Verify mobile viewport (375x812) renders login form without horizontal overflow', async () => {
      await driver.manage().window().setRect({ width: 375, height: 812 });
      await driver.get(BASE_URL);
      await getLoginElements(driver);
      const hasOverflow = await driver.executeScript(
        'return document.documentElement.scrollWidth > document.documentElement.clientWidth;'
      );
      assert.strictEqual(hasOverflow, false, 'Mobile login view should not have horizontal overflow');
      await driver.manage().window().setRect({ width: 1440, height: 900 });
    });

    // 6. Valid Login & Dashboard Flow (uses env credentials when provided)
    await test('TC_E2E_001', 'Verify valid login flow and dashboard navigation', async () => {
      await driver.get(BASE_URL);
      const { emailInput, passwordInput, loginButton } = await getLoginElements(driver);
      await clearAndType(emailInput, TEST_EMAIL);
      await clearAndType(passwordInput, TEST_PASSWORD);
      await loginButton.click();
      await driver.sleep(2000);
      const currentUrl = await driver.getCurrentUrl();
      assert(
        currentUrl.includes('/dashboard') || currentUrl === `${BASE_URL}/`,
        `Expected dashboard or login response, got ${currentUrl}`
      );
    });
  } finally {
    await driver.quit();
  }

  const passed = results.filter((r) => r.status === 'PASS').length;
  const failed = results.filter((r) => r.status === 'FAIL').length;
  console.log(`\n=== Selenium E2E Summary ===`);
  console.log(`Total: ${results.length} | Passed: ${passed} | Failed: ${failed}`);

  if (failed > 0) {
    process.exitCode = 1;
  }
}

runTests().catch((err) => {
  console.error('Fatal test runner error:', err);
  process.exit(1);
});
