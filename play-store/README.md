# Play Store publishing kit — Bloodline Pathology

Everything needed to publish the Android app is in this folder, except the
passwords (kept in the gitignored `keys/keystore.properties`).

## Deliverables

| File | Purpose | Status |
|---|---|---|
| `app-release.aab` | Upload to Google Play Console | Built by `./gradlew bundleRelease` |
| `app-release.apk` | Direct install / device testing | Built by `./gradlew assembleRelease` |
| `app.apk` | Convenience copy with the requested filename | Same APK |
| `bloodline-upload-key.jks` | Android signing keystore (same file as `keys/bloodline-release.jks`) | Ready |
| `app-icon-512.png` | Play Store app icon, 512 × 512 | Ready |
| `feature-graphic-1024x500.png` | Play Store feature graphic, 1024 × 500 | Ready |
| `screenshots/01-home.png` … `05-register.png` | Phone screenshots, 1080 × 1920 | Ready |
| `assetlinks.json` | Digital Asset Links (App Links + Play signing) | Ready (update after Play signing) |
| `store-listing.md` | App title, descriptions, screenshot captions, data-safety notes | Ready |
| `assets/*.html` | Source files for the icon and feature graphic | Ready |

## Signing keystore — READ THIS FIRST

- Keystore: `keys/bloodline-release.jks` (copy: `play-store/bloodline-upload-key.jks`)
- Alias: `bloodline`
- Password: stored only in `keys/keystore.properties` (gitignored)
- SHA-256 (upload key):
  `B5:B4:48:75:73:E8:0B:E5:CC:99:83:05:AD:C7:42:1E:2A:20:BE:62:4D:7F:36:D5:CA:F2:E7:BC:B8:FA:93:DC`

**Back up the `.jks` file and its password in at least two safe places.** If you
lose the upload key, you cannot upload updates unless you use Play App Signing
key reset (which has its own process and delay). Never commit the `.jks` or
`keystore.properties` to git — both are already ignored.

### Play App Signing (important for App Links)

New Play apps use **Play App Signing**. Google re-signs your AAB with an app
signing key that is different from the upload key above. `assetlinks.json`
should contain the **app signing certificate SHA-256 from Play Console** as well
as the upload key, so that `blood-line.in` links open inside the app.

The app itself always opens the website — asset links only decide whether a
link tapped in another app (for example, a WhatsApp message) opens in this app
instead of the browser. After the first upload:

1. Play Console → your app → **Test and release → Setup → App signing** (or
   **App integrity**).
2. Copy the **SHA-256 certificate fingerprint** of the app signing key.
3. Add it to the `sha256_cert_fingerprints` array in:
   - `src/lib/server/assetlinks.ts` (served by the app), and
   - `play-store/assetlinks.json` / `static/.well-known/assetlinks.json`.
4. Deploy the website again.
5. Verify with Google:
   `https://digitalassetlinks.googleapis.com/v1/statements:list?source.web.site=https://blood-line.in&relation=delegate_permission/common.handle_all_urls`

Keeping both fingerprints (upload key + Play signing key) in the array is fine
and useful for testing locally built APKs.

## Website URL

The live website is `https://blood-line.in`. The Android project defaults to
this URL, so a normal build needs no extra flags:

```bash
cd android
./gradlew bundleRelease assembleRelease
```

If the site moves to another domain, rebuild with:

```bash
./gradlew bundleRelease assembleRelease -PappUrl=https://new-domain.com
```

The build derives the App Link host from the same `-PappUrl` value. Do not use
`http://`; the app and App Links require HTTPS. The website must have a valid
certificate.

The app is a native WebView shell with its own splash screen, status bar,
back navigation and offline screen. It shows the live website full-screen —
there is never an address bar, tab strip or browser menu. It does not contain a
bundled copy of the website, so every website update is visible in the app
immediately. If the domain is unreachable, the app shows its own branded
"offline" screen with a Try again button.

## Deploying website updates

The app only reflects what is live on `https://blood-line.in`. The website
currently runs on the VPS at `157.173.117.119` (Docker). After pushing to
`main`, deploy on the server:

```bash
ssh <user>@157.173.117.119
cd <project-directory>
git pull --ff-only
docker compose up -d --build
```

Then verify from any machine:

```bash
curl -i https://blood-line.in/.well-known/assetlinks.json   # 200 application/json
curl -i https://blood-line.in/privacy                        # 200
curl -i https://blood-line.in/account-deletion               # 200
```

The privacy, account deletion and asset links routes are already in this
repository; they simply need to be deployed. Play review requires the privacy
policy URL to be publicly reachable.

## Rebuilding the app

Requirements: JDK 17+ (JDK 21 is installed here), Android SDK platform 35 and
build-tools 35+, and network access for the first Gradle download.

```bash
cd android
export ANDROID_HOME=/usr/lib/android-sdk
export ANDROID_SDK_ROOT=/usr/lib/android-sdk
./gradlew bundleRelease assembleRelease
```

Outputs:

```text
android/app/build/outputs/bundle/release/app-release.aab
android/app/build/outputs/apk/release/app-release.apk
```

Copy them into this folder:

```bash
cp android/app/build/outputs/bundle/release/app-release.aab play-store/
cp android/app/build/outputs/apk/release/app-release.apk play-store/
cp android/app/build/outputs/apk/release/app-release.apk play-store/app.apk
```

Verify the signature and package:

```bash
$ANDROID_HOME/build-tools/35.0.0/apksigner verify --print-certs play-store/app-release.apk
$ANDROID_HOME/build-tools/35.0.0/aapt dump badging play-store/app-release.apk | head
```

## Version updates

The current build is `versionCode 4` / `versionName 1.0.3` (minimum Android
5.0, API 21). Before every new Play upload, increment both values in
`android/app/build.gradle`:

```groovy
versionCode 5          // must be greater than the previous upload
versionName '1.0.4'    // shown to users
```

Play rejects an AAB whose `versionCode` was already used.

Version history:

| versionCode | versionName | Notes |
|---|---|---|
| 1 | 1.0.0 | First TWA build, crashed on launch |
| 2 | 1.0.1 | TWA fixed with helper 2.5.0 + WebView fallback |
| 3 | 1.0.2 | TWA pointed at `blood-line.in` |
| 4 | 1.0.3 | Native WebView shell: app-like splash, no browser UI, offline screen |

## Package name

Current package: `in.bloodlinepathology.app`.

A package name is permanent after the first Play upload. If you need a
different one, change it **before** uploading:

- `android/app/build.gradle` → `namespace` and `applicationId`
- `android/app/src/main/res/values/strings.xml` → `asset_statements`
- `src/lib/server/assetlinks.ts`, `static/.well-known/assetlinks.json`,
  `play-store/assetlinks.json` → `package_name`

Then rebuild and re-sign (the keystore and fingerprint stay the same).

## Asset links (App Links)

The website serves the file at:

```text
https://blood-line.in/.well-known/assetlinks.json
```

This project serves it from `src/hooks.server.ts`, because Vite does not copy
dot-directories from `static/`. The same JSON is kept in
`static/.well-known/assetlinks.json` for static hosts.

Verify:

```bash
curl -i https://blood-line.in/.well-known/assetlinks.json
```

It must return `200` with `content-type: application/json`, and the JSON must
contain the correct package name and signing SHA-256 fingerprints. Without it,
the app still works normally; only links tapped in other apps open in the
browser instead of the app.

## Google Play Console checklist

1. **Create app** — name `Bloodline Pathology`, default language English
   (India), app, free.
2. **App content**
   - Privacy policy: `https://blood-line.in/privacy`
   - Account deletion: `https://blood-line.in/account-deletion`
   - Ads: No
   - App access: provide a reviewer account (create a test patient account; do
     not commit its password)
   - Content rating: complete the questionnaire (medical/health app)
   - Target audience: 18+
   - Data safety: declare account, health, payment and technical data (see
     `store-listing.md`)
   - Government app: No
   - Financial features: No (payments are for lab services, not financial
     products)
   - Health apps declaration: complete if Play Console asks for it
3. **Store listing**
   - Short description and full description from `store-listing.md`
   - App icon: `app-icon-512.png`
   - Feature graphic: `feature-graphic-1024x500.png`
   - Phone screenshots: all five files in `screenshots/`
   - Category: Medical
   - Contact email: `support@bloodlinepathology.in`
4. **Testing**
   - Create an internal testing release first.
   - Upload `app-release.aab`.
   - Add your own email as a tester, install from the Play link, and check:
     login, booking, payment test mode, report download, privacy and account
     deletion pages.
   - Confirm the app opens `blood-line.in` full-screen with no address bar,
     and that the offline screen and Try again button work.
5. **Production**
   - Promote the tested release to production.
   - Complete the rollout and wait for Google review.

## Verified builds

Build `1.0.3` (versionCode 4) was installed on an Android 15 emulator:

- Splash screen with the blood-drop logo, then the live homepage full-screen.
- No address bar, tabs or browser menu — the app renders the site in its own
  WebView shell.
- Tapping **Book Blood Test** navigates inside the app; the system Back button
  returns to the previous page, and pressing Back twice on the homepage exits
  the app with a confirmation toast.
- With airplane mode on, the branded **You're offline** screen appears; after
  turning the network back on, **Try again** reloads the live site. The offline
  screen is a native overlay, so it does not pollute the Back history.
- File uploads (`<input type="file">`) open the system picker, and downloads go
  through Android's DownloadManager (with the site's cookies).

Build `1.0.1` (versionCode 2) was also tested on the same emulator for the TWA
path (Chrome enabled → Trusted Web Activity, Chrome disabled → WebView
fallback), before the app moved to the native shell in 1.0.3.

## History — the original launch crash

The first APK closed immediately on Android. Cause: `androidbrowserhelper`
2.6.2 was paired with `androidx.browser:browser` 1.8.0, but the helper calls
`TrustedWebActivityIntentBuilder.setLaunchHandlerClientMode`,
`.setOriginalLaunchUrl` and `FileHandlingData`, which only exist in browser
1.9.0-alpha04. `LauncherActivity.onCreate()` calls them unconditionally, so
the app crashed with `NoSuchMethodError` before showing anything.

Version 1.0.1 fixed it by pinning `androidbrowserhelper:2.5.0` with
`androidx.browser:browser:1.8.0`. Version 1.0.3 removes both libraries: the app
is a plain WebView shell with no Custom Tabs dependency, so this class of crash
cannot come back.

If a future release crashes, connect the phone with USB debugging and run:

```bash
adb logcat -s AndroidRuntime:E chromium:E
```

The first `FATAL EXCEPTION` block names the exact missing class or method.

## Policy notes

- The app is a native shell around the real website. The site must remain
  publicly reachable and mobile friendly; the app has no offline copy of the
  content (only a branded connection-error screen).
- Google Play expects apps to offer more than a bare website view. This app
  adds a native splash, offline handling, download support and deep links; if
  Play asks for more, consider push notifications or native account features.
- Do not describe the app as providing medical advice. Reports are for
  evaluation by a qualified doctor.
- Keep the Privacy Policy and Account Deletion pages publicly accessible
  without login.
- If you add location, camera, notifications or other permissions later, update
  the Data safety form and this document.

## Files that must never be committed

`keys/`, `*.jks`, `keystore.properties`, `play-store/app-release.aab`,
`play-store/app-release.apk`, and all `.env*` files (except `.env.example`).
They are already listed in `.gitignore`.
