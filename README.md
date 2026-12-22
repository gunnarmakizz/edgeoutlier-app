# EdgeOutlier

Sports prop outlier analytics, live sportsbook line comparison, pre-bet matchup audits, and local bet tracking — packaged as a lightweight, offline-first Android app with **automatic free cloud updates**.

## Direct APK Download (v1.3.0)
- **Download:** [EdgeOutlier-release-v1.3.0.apk](https://github.com/gunnarmakizz/edgeoutlier-app/raw/main/releases/EdgeOutlier-release-v1.3.0.apk) (`247 KB`, Android 7.0+ / API 24–35)
- **SHA-256:** `b44e5b18490b37904a7a17c65f6a818565d2d8195f65d3af0e168d35543602b4` ([checksum file](https://github.com/gunnarmakizz/edgeoutlier-app/raw/main/releases/EdgeOutlier-release-v1.3.0.apk.sha256))
- **Release Notes:** [v1.3.0 Release](https://github.com/gunnarmakizz/edgeoutlier-app/releases/tag/v1.3.0)

## Automatic Free Cloud Updates (Zero Servers!)
EdgeOutlier uses **GitHub Actions** ([`.github/workflows/update-live-data.yml`](./.github/workflows/update-live-data.yml)) + [`scripts/fetch-live-data.mjs`](./scripts/fetch-live-data.mjs) to refresh [`data/live-data.json`](./data/live-data.json) twice daily (**8 AM & 4 PM PT** — ~360/500 free monthly credits on [The Odds API](https://the-odds-api.com/)).

The Android app automatically reads `data/live-data.json` on launch — **no new APK needed for daily updates!**

## Docs & Store Readiness
- [Play Store Submission Checklist](./PLAY_STORE_CHECKLIST.md)
- [Install Guide](./INSTALL.md)
- [Privacy Policy](./PRIVACY_POLICY.md) · [Terms of Use](./TERMS.md)
- Help line: **1-800-GAMBLER** (NCPG — https://www.ncpgambling.org/).
