const fs = require('fs');
const path = require('path');

function log(message, logFile) {
  const line = `[${new Date().toISOString()}] ${message}\n`;
  if (logFile) {
    fs.mkdirSync(path.dirname(logFile), { recursive: true });
    fs.appendFileSync(logFile, line, 'utf8');
  }
}

module.exports = { log };
