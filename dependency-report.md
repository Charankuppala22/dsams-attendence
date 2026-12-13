# Dependency Security Report

## Summary
Scanned `package.json` for DSAMS (`dsams-attendance-system` v1.0.0).

| Package | Version | Risk / Status | Recommendation |
|---|---|---|---|
| `xlsx` | `^0.18.5` | Medium (Known Prototype Pollution / ReDoS advisories in 0.18.5) | Migrate to `exceljs` or patched SheetJS build |
| `next` | `^14.2.23` | Low (Check for latest 14.2.x security patches) | Keep updated to latest 14.2.x |
| `jspdf` | `^2.5.2` | Low | Keep updated |
| `html5-qrcode` | `^2.3.8` | Low | Keep updated |
| `recharts` | `^2.15.0` | Low | Keep updated |
| `lucide-react` | `^0.468.0` | Info | No known issues |
