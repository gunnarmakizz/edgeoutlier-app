# EdgeOutlier

Sports prop outlier analytics, live sportsbook line comparison, pre-bet matchup audits, and local bet tracking — packaged as a lightweight, offline-first Android app with **automatic free cloud updates**.

## Direct APK Download (v1.3.1 — Startup Crash Hotfix)
- **Download:** [EdgeOutlier-release-v1.3.1.apk](https://github.com/gunnarmakizz/edgeoutlier-app/raw/main/releases/EdgeOutlier-release-v1.3.1.apk) (`251 KB`, Android 7.0+ / API 24–35)
- **SHA-256:** `b84731d72dec146b550af063258932e7edac91fba4a89f0d1a6ec91681621f37` ([checksum file](https://github.com/gunnarmakizz/edgeoutlier-app/raw/main/releases/EdgeOutlier-release-v1.3.1.apk.sha256))
- **Release Notes:** [v1.3.1 Release](https://github.com/gunnarmakizz/edgeoutlier-app/releases/tag/v1.3.1)

## What Was Fixed in v1.3.1
- Fixed startup crash caused by calling `WindowInsetsController` before `setContentView(...)` and referencing API 33 `OnBackInvokedCallback` directly inside `MainActivity` on older Android versions.
- Added safe startup error fallback UI so the app explains any device WebView issue instead of closing immediately.

## Automatic Free Cloud Updates (Zero Servers!)
EdgeOutlier uses **GitHub Actions** ([`.github/workflows/update-live-data.yml`](./.github/workflows/update-live-data.yml)) + [`scripts/fetch-live-data.mjs`](./scripts/fetch-live-data.mjs) to refresh [`data/live-data.json`](./data/live-data.json) twice daily (**8 AM & 4 PM PT**).

## Docs & Store Readiness
- [Play Store Submission Checklist](./PLAY_STORE_CHECKLIST.md)
- [Install Guide](./INSTALL.md)
- [Privacy Policy](./PRIVACY_POLICY.md) · [Terms of Use](./TERMS.md)
- Help line: **1-800-GAMBLER** (NCPG — https://www.ncpgambling.org/).
