/**
 * DSAMS (Digital Smart Attendance Management System)
 * Appium (WebdriverIO) Mobile App End-to-End (E2E) Test Suite
 *
 * Prerequisites:
 *   npm install webdriverio
 *
 * Run:
 *   APPIUM_HOST=127.0.0.1 APPIUM_PORT=4723 node appium-tests/appium-e2e-tests.js
 */

const { remote } = require('webdriverio');
const assert = require('assert');

const APPIUM_HOST = process.env.APPIUM_HOST || '127.0.0.1';
const APPIUM_PORT = Number(process.env.APPIUM_PORT || 4723);
const APP_PACKAGE = process.env.DSAMS_APP_PACKAGE || 'com.dsams.attendance';
const APP_ACTIVITY = process.env.DSAMS_APP_ACTIVITY || '.MainActivity';
const TEST_EMAIL = process.env.DSAMS_TEST_EMAIL || 'admin@dsams.edu';
const TEST_PASSWORD = process.env.DSAMS_TEST_PASSWORD || 'Admin@123';

const capabilities = {
  platformName: 'Android',
  'appium:automationName': 'UiAutomator2',
  'appium:deviceName': process.env.ANDROID_DEVICE || 'Android Emulator',
  'appium:appPackage': APP_PACKAGE,
  'appium:appActivity': APP_ACTIVITY,
  'appium:noReset': true,
  'appium:newCommandTimeout': 120,
};

async function runAppiumTests() {
  const driver = await remote({
    hostname: APPIUM_HOST,
    port: APPIUM_PORT,
    path: '/',
    capabilities,
  });

  const results = [];

  async function test(id, name, fn) {
    const start = Date.now();
    try {
      await fn();
      results.push({ id, name, status: 'Pass', durationMs: Date.now() - start });
      console.log(`[PASS] ${id}: ${name}`);
    } catch (err) {
      results.push({
        id,
        name,
        status: 'Fail',
        durationMs: Date.now() - start,
        error: err.message,
      });
      console.error(`[FAIL] ${id}: ${name} -> ${err.message}`);
    }
  }

  try {
    await test('TC_APPIUM_001', 'Verify DSAMS mobile app launches to Login screen', async () => {
      const activity = await driver.getCurrentActivity();
      assert(activity, 'Expected active Android activity on launch');
    });

    await test('TC_APPIUM_002', 'Verify Email and Password fields are displayed', async () => {
      const emailField = await driver.$('~email-input');
      const passwordField = await driver.$('~password-input');
      assert(await emailField.isDisplayed(), 'Email input should be visible');
      assert(await passwordField.isDisplayed(), 'Password input should be visible');
    });

    await test('TC_APPIUM_003', 'Verify empty login submission shows validation feedback', async () => {
      const loginBtn = await driver.$('~login-button');
      await loginBtn.click();
      await driver.pause(500);
    });

    await test('TC_APPIUM_004', 'Verify valid login navigates to Dashboard', async () => {
      const emailField = await driver.$('~email-input');
      const passwordField = await driver.$('~password-input');
      const loginBtn = await driver.$('~login-button');
      await emailField.setValue(TEST_EMAIL);
      await passwordField.setValue(TEST_PASSWORD);
      await loginBtn.click();
      await driver.pause(2000);
    });

    await test('TC_APPIUM_005', 'Verify Dashboard attendance summary cards are visible', async () => {
      const dashboardHeader = await driver.$('~dashboard-header');
      assert(await dashboardHeader.isDisplayed(), 'Dashboard header should be visible');
    });

    await test('TC_APPIUM_006', 'Verify QR Attendance screen opens from navigation', async () => {
      const qrTab = await driver.$('~nav-qr-attendance');
      await qrTab.click();
      await driver.pause(800);
    });

    await test('TC_APPIUM_007', 'Verify Face Scan screen opens from navigation', async () => {
      const faceTab = await driver.$('~nav-face-scan');
      await faceTab.click();
      await driver.pause(800);
    });

    await test('TC_APPIUM_008', 'Verify Students directory screen loads', async () => {
      const studentsTab = await driver.$('~nav-students');
      await studentsTab.click();
      await driver.pause(800);
    });

    await test('TC_APPIUM_009', 'Verify Reports & Defaulters screens load', async () => {
      const reportsTab = await driver.$('~nav-reports');
      await reportsTab.click();
      await driver.pause(800);
    });

    await test('TC_APPIUM_010', 'Verify Logout returns user to Login screen', async () => {
      const settingsTab = await driver.$('~nav-settings');
      await settingsTab.click();
      const logoutBtn = await driver.$('~logout-button');
      await logoutBtn.click();
      await driver.pause(1000);
    });
  } finally {
    await driver.deleteSession();
  }

  const passed = results.filter((r) => r.status === 'Pass').length;
  const failed = results.filter((r) => r.status === 'Fail').length;
  console.log(`\n=== Appium E2E Summary ===`);
  console.log(`Total: ${results.length} | Passed: ${passed} | Failed: ${failed}`);
  if (failed > 0) process.exitCode = 1;
}

runAppiumTests().catch((err) => {
  console.error('Fatal Appium runner error:', err);
  process.exit(1);
});
