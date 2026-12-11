# Building a test APK for Android

The Android app is a Capacitor wrapper around the existing `math-app/` files. The web app remains the source of truth; `npm run android:sync` copies its current HTML, CSS, JavaScript, puzzle JSON, and fonts into the Android project before a build.

This setup is for **local debug/testing**, not a Play Store release. The application ID is currently `fr.defismaths.app`; treat it as provisional until the permanent Play Store identity is chosen. A debug APK is automatically signed with a development key and is not suitable for publishing.

## Requirements on the computer that builds the APK

- Node.js 22 or newer and npm.
- Android Studio with Android SDK Platform 36 installed.
- JDK 21. Android Studio includes a bundled JDK; use that for Gradle if prompted.
- Internet for the first Gradle/Android dependency downloads. Once installed, the app's puzzles and fonts are bundled and should work offline.

Capacitor and Android project files are checked in. The Gradle wrapper downloads the required Gradle version automatically on first build.

## Build with Android Studio (recommended for a first build)

From the repository root:

1. Pull the project and run `npm ci`.
2. Run `npm run android:sync` to copy the latest web assets into the native project.
3. Run `npm run android:open` (or open the repository's `android/` folder in Android Studio).
4. Let Android Studio sync Gradle and install any SDK components it requests.
5. Select **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
6. Android Studio will show a notification with the APK location. It is normally `android/app/build/outputs/apk/debug/app-debug.apk`.

Copy that APK to the phone and open it to install. Android may ask you to permit installation from the file/browser app that opened it. Alternatively, with USB debugging enabled and ADB installed, use `adb install -r android/app/build/outputs/apk/debug/app-debug.apk`.

## Build from a terminal

After the requirements above are met, run:

```sh
npm ci
npm run android:build:debug
```

The script syncs the latest app files, invokes the Gradle wrapper (`gradlew` on macOS/Linux, `gradlew.bat` on Windows), and builds the debug APK at `android/app/build/outputs/apk/debug/app-debug.apk`.

If Gradle reports that the Android SDK location is unknown, open the Android project in Android Studio once and let it configure the SDK, or set `ANDROID_HOME`/`ANDROID_SDK_ROOT` to the installed SDK directory. If it reports an incompatible Java version, set Android Studio's **Gradle JDK** to its bundled JDK 21.

## First-phone smoke test

- Install and launch while online, then repeat in airplane mode. Questions and bundled fonts should load without a network connection.
- Answer a few puzzles, close the app, and reopen it; progress is stored locally in the app's WebView storage.
- Try both answer modes, the hint, map, notebook, and Android system Back button.
- Reinstalling/updating the same app from the same computer should preserve progress. A debug APK built on another computer may use a different debug signing key and fail to update; uninstalling or clearing app storage erases progress.

The Android project currently includes Capacitor's standard Internet permission, but the app has no analytics, ads, accounts, or remote puzzle service. There are no remaining Google Fonts requests; fonts ship with the app.

## Before any public release

- Confirm the permanent application ID and create production launcher/splash artwork.
- Review the existing puzzle-source notes in `README.md`: permission is needed for puzzles adapted from the FFJM 2025 semi-final. The mental-math content also carries the stated CC BY-NC-SA 3.0 FR attribution and non-commercial terms.
- Add the final attribution/privacy/store materials, then configure and protect a production signing key. Never commit a signing key or passwords.
