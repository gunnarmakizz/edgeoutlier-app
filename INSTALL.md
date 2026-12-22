# EdgeOutlier v1.0.0 — Android Install & Share Guide

## Files Ready to Share
- **Signed Release APK**: `EdgeOutlier-release-v1.0.0.apk` (`193 KB`)
- **Package ID**: `com.edgeoutlier.app` · `versionName 1.0.0` (`versionCode 1`)
- **Compatibility**: Android 7.0+ (`minSdk 24`) through Android 15 (`targetSdk 35`)
- **SHA-256 Checksum**:
  ```text
  76f26e5ecda75f3e552a588a3842ff71748d8053b61edbba8461845902d82c72
  ```
- **Release Cert Fingerprint (SHA-256)**:
  ```text
  B0:81:72:F2:50:F5:02:02:96:CA:A9:E7:7C:59:6B:D4:C8:9A:B6:EF:50:AB:57:78:07:CB:05:48:33:80:1F:B9
  ```

## How to Install on Android (Sideload)
1. Download `EdgeOutlier-release-v1.0.0.apk` to your phone (or send it via Drive, email, Messages, or a GitHub Release link).
2. Tap the downloaded APK in your **Files** app or browser downloads.
3. If prompted, tap **Settings** → enable **Allow from this source** for that app, then go back and tap **Install**.
4. If Google Play Protect shows an "Unrecognized app" prompt (normal for directly shared APKs not on the Play Store), tap **More details** → **Install anyway**.
5. Open **EdgeOutlier** — the UI and Tailwind styles are bundled offline inside the APK (`assets/index.html` + `assets/tailwindcss.min.js`). Only tapping external cited source links opens your browser.

## Upgrading From an Earlier Build
- If you previously installed `EdgeOutlier-debug.apk`, **uninstall it once** before installing `EdgeOutlier-release-v1.0.0.apk` because Android requires the same signing key to upgrade in place.
- All future release builds generated with `build_release_apk.sh` reuse `release.keystore`, so future updates will install directly over `v1.0.0` and keep saved **My Teams** and **Tracked Bets**.

## Important Note
- Real 2026 NFL game logs and cited matchup context are included; NBA/NHL logs, odds, and live clocks are sample values modeled in-browser. Do not bet real money off sample lines.
