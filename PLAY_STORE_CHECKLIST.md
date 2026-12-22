# Google Play Store Submission Checklist — EdgeOutlier (`v1.1.0`)

Use the exact copy-paste values below when submitting **EdgeOutlier** (`com.edgeoutlier.app`) in [Google Play Console](https://play.google.com/console).

---

## 1. Store Listing Copy

- **App name (≤30 chars):** `EdgeOutlier`
- **Short description (≤80 chars):**  
  `Sports prop outlier analytics, book line comparison & local bet tracker.`
- **Full description:**
  ```
  EdgeOutlier is a lightweight, offline-first sports prop analytics and personal bet-tracking app built for adults 21+.

  KEY FEATURES
  • Prop Outlier Breakdown: Spot historical trends, arena/matchup context, and opponent defense splits before making a read.
  • Multi-Book Line Comparison: Compare lines, implied probabilities, EV, and Kelly sizing across major sportsbooks.
  • Pre-Bet Audit & Game Slates: Grouped NFL, NBA, and NHL slates highlighting standout angles and cautionary flags.
  • Local Bet Slip & Ledger: Track potential payouts, win/loss results, and stake totals right on your device.
  • Full Data Control: Export/import JSON backups, export your ledger to CSV, switch System/Light/Dark themes, and share via the native Android Share Sheet.

  INFORMATIONAL USE ONLY
  EdgeOutlier does not accept real-money wagers, process deposits or payouts, or provide financial or gambling advice. Certain NFL game logs reflect historical results while sample odds, projections, and clocks are modeled for illustration. Always verify lines with a licensed sportsbook.

  Responsible Gaming: If you or someone you know has a gambling problem, call or text 1-800-GAMBLER or visit https://www.ncpgambling.org/.
  ```
- **App category:** `Sports`
- **Tags:** `Sports`, `Statistics`, `Analytics`
- **Contact / Support URL:** `https://github.com/gunnarmakizz/edgeoutlier-app/issues`
- **Privacy Policy URL:** `https://github.com/gunnarmakizz/edgeoutlier-app/blob/main/PRIVACY_POLICY.md`
- **Terms of Use URL:** `https://github.com/gunnarmakizz/edgeoutlier-app/blob/main/TERMS.md`

---

## 2. Ready Graphics (Already Generated & Uploaded)

| Asset | Spec | Location |
|---|---|---|
| App icon | `512 × 512` PNG | `play-store/icon-512.png` |
| Feature graphic | `1024 × 500` PNG | `play-store/feature-graphic-1024x500.png` |
| Launcher icons | `mdpi`–`xxxhdpi` PNG + adaptive XML | `edgeoutlier-android/app/src/main/res/mipmap-*` |
| Phone screenshots | **Required (min 2, 16:9 or 9:16)** | Capture from the installed APK (Home slate, Game detail/audit, Settings/Ledger) |

---

## 3. App Content Declarations

### App Access
- Select: **"All functionality is available without special access"** (no login or account required; reviewer taps **"I am 21+ & Agree"** on the first-launch gate).

### Ads
- Select: **"No, my app does not contain ads"**.

### Target Audience & Content
- Select **18 and over** (and note 21+ in store copy & in-app gate).
- Do **NOT** check any under-18 age group.

### Content Rating (IARC Questionnaire)
- Category: **Utility, Productivity, Communication, or Other** (or **Reference, News, or Educational** — sports analytics).
- Violence, sexuality, profanity, controlled substances: **No**.
- Simulated gambling / real-money gambling: **Does NOT allow real-money wagering or deposits**; informational odds/analytics display only.
- User interaction / location sharing / digital purchases: **No**.

### Data Safety Form
- Does your app collect or share any of the required user data types? → **No**
- Rationale: All favorites, theme preferences, age confirmation, bet slip items, and tracked ledger entries stay **locally on the device** (`localStorage`). Nothing is transmitted to a developer server.
- *Note:* If you later connect a live sports/odds backend with accounts or analytics, update both `PRIVACY_POLICY.md` and this Data Safety form before releasing that update.

### Government / Financial / Health / News Apps
- **No** to all.

### Real-Money Gambling / Contests Policy
- EdgeOutlier is **informational analytics only** (no wagers, deposits, payouts, or sportsbook affiliate deep-links). Be explicit in review notes: *"No real-money gambling is conducted in this app. Users track theoretical/personal bets locally for record-keeping."*

---

## 4. App Bundle (`.aab`) & Signing Key

Google Play requires an **Android App Bundle (`.aab`)** for new apps (not an `.apk`).

- Your **release keystore** is saved **locally on your devbox** at:  
  `/home/antigravity/edgeoutlier-android/release.keystore`  
  *(Alias: `edgeoutlier` — keep this file backed up privately; NEVER commit it to GitHub!)*
- To build a Play-ready `.aab`, open `edgeoutlier-android/` in **Android Studio** (or run Gradle with the Android Gradle Plugin configured) and choose **Build → Generate Signed Bundle / APK → Android App Bundle**, selecting `release.keystore` and `versionCode 2` / `versionName 1.1.0`.
- Opt in to **Play App Signing** when prompted by Play Console.

---

## 5. Closed Testing Requirement (Personal Developer Accounts)

For personal Google Play developer accounts created after Nov 2023, Google requires:
1. Create a **Closed testing** track and upload your signed `.aab`.
2. Add an email list or Google Group with **at least 12 real testers**.
3. Share the opt-in link so **at least 12 testers remain opted in for 14 consecutive days**.
4. Gather feedback, fix any issues, and then click **Apply for Production** in Play Console.
