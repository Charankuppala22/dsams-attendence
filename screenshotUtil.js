const fs = require('fs');
const path = require('path');

async function captureScreenshot(driver, testId, outDir) {
  fs.mkdirSync(outDir, { recursive: true });
  const filePath = path.join(outDir, `${testId}.png`);
  if (driver && typeof driver.saveScreenshot === 'function') {
    await driver.saveScreenshot(filePath);
  }
  return filePath;
}

module.exports = { captureScreenshot };
