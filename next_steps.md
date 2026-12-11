# Handoff: Android APK work

- **Repository:** `esalagea/math_puzzles`
- **Branch:** `arena/93a598ef-math-puzzles`
- **Branch base:** `91575924a75f1459e24ceb6be008b5ffc4feb895`
- **Android setup commit before this handoff:** `3f39b42` (`Add Capacitor Android debug build setup`)
- **Status:** Capacitor project is scaffolded and synced; no APK has been built yet.

## Project context

`math-app/` is the source of truth: a French, plain HTML/CSS/JavaScript math-puzzle app for children, with 363 puzzles across seven islands. There is no web build step. The adaptive rules are in `math-app/engine.js` and have Node tests.

## What is in place

- Capacitor **8.6.3** is configured from the repository root (`package.json`, `package-lock.json`, `capacitor.config.json`).
- The Capacitor app ID is currently **`fr.defismaths.app`**. It is provisional and should be confirmed before any Play Store release.
- The web asset directory is `math-app/`; the native project is in `android/`.
- Android is configured for min SDK 24 and compile/target SDK 36. The Gradle wrapper is included.
- `npm run android:sync` copies the current web files into the native project. Generated Android web assets and the Cordova-plugin stub are ignored; run sync before opening/building the Android project.
- `npm run android:build:debug` runs Capacitor sync, then Gradle `assembleDebug`. The expected output is `android/app/build/outputs/apk/debug/app-debug.apk`.
- Chewy and Nunito fonts are bundled in `math-app/fonts/` with their licenses. Google Fonts network links have been removed.
- `docs/android-build.md` contains computer requirements and build/install instructions.

## Verification so far

These completed successfully in the sandbox:

- `npm ci`
- `npm test` — existing engine tests pass
- `npm run android:sync` — Capacitor sync succeeds, and the copied puzzle JSON, CSS, and local font files were checked
- `npm audit` — zero reported vulnerabilities

The debug build was attempted but stopped before Gradle compilation because this sandbox has **no Java/JDK and no Android SDK** (`JAVA_HOME is not set and no 'java' command could be found`). Therefore **there is no APK yet**, and native compilation/runtime behavior has not been verified.

## Next steps for the computer/device test

1. Pull this branch and install Node.js 22+ and Android Studio. Install Android SDK Platform 36; use Android Studio's bundled JDK 21 for Gradle.
2. From the repository root, run:
   ```sh
   npm ci
   npm run android:sync
   npm run android:open
   ```
3. Let Android Studio finish Gradle sync, then choose **Build → Build Bundle(s) / APK(s) → Build APK(s)**. Alternatively, after Java and SDK are configured, run `npm run android:build:debug`.
4. Install the debug APK on a physical Android phone. It is for testing only and is automatically debug-signed, not suitable for publishing.
5. Test: first launch; puzzle JSON and fonts in airplane mode; number and choice answers; hint; map and notebook; progress after force-close/relaunch; Android system Back; keyboard and small-screen layout; updating the same installation.
6. If the build or app fails, capture the complete Gradle/Android Studio error or device behavior, fix it, then rerun `npm test`, `npm run android:sync`, and the debug build.

A debug APK built on a different computer may be signed with a different debug key and fail to update the existing install. Uninstalling or clearing app storage erases local progress. The game currently keeps progress in WebView `localStorage`; persistence should be verified on-device.

## Known follow-up items / release caveats

- The Android launcher icon and splash screen are still Capacitor template assets. Replace them with approved Défis maths artwork before release.
- The app currently has Capacitor's standard Internet permission, but no analytics, ads, account system, or remote puzzle service. Verify the bundled app works offline.
- Hardware Back behavior has not been customized; test it, especially while the map is open.
- Before public distribution, resolve puzzle-content rights: the README notes that FFJM 2025-adapted puzzles need permission for a public release. The mental-math material carries CC BY-NC-SA 3.0 FR attribution and non-commercial terms.
- Confirm the permanent Android application ID before publishing. Do not commit signing keys or passwords.
