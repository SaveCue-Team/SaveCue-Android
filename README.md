# SaveCue Android

SaveCue is a local-first Android app for saving links shared from YouTube, TikTok, Facebook and
browsers. You can organize saved links (alias, tags, status), search them and open them again.

Built with React Native, Expo SDK 58 (React Native 0.88), TypeScript and Expo Router.
Android package id: `com.savecue.app`. URL scheme: `savecue`.

> **Expo Go does not work.** SaveCue uses native modules (for example `expo-share-intent`), so it
> needs a **development build** (`expo-dev-client`). You build and install it once on your phone with
> `npm run android`, then load the JavaScript from a dev server (Metro).

## Prerequisites

Install these on your computer:

- **Node.js** and **npm**. Known to work: Node 26.
- **A JDK**. Known to work: OpenJDK 25.
- **Android SDK** with **platform-tools** (includes `adb`).
- **`ANDROID_HOME`** set to your Android SDK folder. On macOS the default is `~/Library/Android/sdk`.

  ```bash
  export ANDROID_HOME=~/Library/Android/sdk
  export PATH=$PATH:$ANDROID_HOME/platform-tools
  ```

  Add these lines to your shell profile (for example `~/.zshrc`) to keep them.

Check that `adb` works:

```bash
adb version
```

## First-time setup

1. Clone the repository and open the project folder.
2. Install the dependencies:

   ```bash
   npm install
   ```

3. Put the Firebase config file `google-services.json` in the project root. Ask the Firebase project
   owner for it (project `savecue-ec421`, Android app `com.savecue.app`). It is git-ignored: never
   commit it. Without it, `npm run android` and `npx expo prebuild` fail with
   `Cannot copy google-services.json`. EAS builds do not need it locally (see
   [Release APK (EAS Build)](#release-apk-eas-build)).
4. (Optional) Create `.env.local` to fetch automatic titles and thumbnails. See
   [Optional: metadata server](#optional-metadata-server).

## Phone setup (both options)

1. On the phone, open **Settings > About phone** and tap **Build number** 7 times to turn on
   **Developer options**.
2. Open **Settings > System > Developer options** (the path can differ by phone) and turn on
   **USB debugging**.

## Option 1: Run over USB

1. Plug the phone into your computer with a USB cable that carries data.
2. Unlock the phone. When the **Allow USB debugging?** prompt appears, tap **Allow**.
3. Check that the phone is connected:

   ```bash
   adb devices
   ```

   The phone must be listed with the state `device`. If it says `unauthorized`, unlock the phone and
   accept the prompt again. If the phone is not listed, try another cable or USB port.

4. Build, install and start the app:

   ```bash
   npm run android
   ```

   The first build takes several minutes. `npm run android` builds the development build, installs
   it on the connected phone and starts the Metro dev server.

5. If the app shows that it cannot reach Metro (the dev server) over USB, forward the port:

   ```bash
   adb reverse tcp:8081 tcp:8081
   ```

## Option 2: Run over Wi-Fi

Use this when you do not want to keep the cable connected. The phone and the computer must be on
the **same Wi-Fi network**.

### Option 2A: Android 11 or newer (wireless debugging)

1. On the phone, open **Developer options > Wireless debugging** and turn it on.
2. Tap **Pair device with pairing code**. The phone shows a **pairing port** and a **pairing code**.
3. On the computer, pair the phone:

   ```bash
   adb pair <phone-ip>:<pairing-port>
   ```

   Enter the pairing code when asked.

4. On the main **Wireless debugging** screen, read the **IP address & port**. This is the
   **connect port**. It is different from the pairing port. Connect:

   ```bash
   adb connect <phone-ip>:<connect-port>
   ```

5. Check the connection with `adb devices`. The phone must show `device`.

### Option 2B: Android 10 or older (or if pairing is not available)

1. Connect the phone with USB once and check that `adb devices` shows `device`.
2. Switch adb to TCP mode on port 5555:

   ```bash
   adb tcpip 5555
   ```

3. Unplug the USB cable.
4. Find the phone's IP address in its Wi-Fi settings (the exact menu depends on the phone). Connect:

   ```bash
   adb connect <phone-ip>:5555
   ```

### Build and start over Wi-Fi

Once `adb devices` shows the phone as `device`:

```bash
npm run android
```

### If the development build is already installed

You do not need adb at all. Only start the dev server:

1. Make sure the phone and computer are on the same network.
2. Start Metro:

   ```bash
   npm start
   ```

3. On the phone, open **SaveCue**. In the Expo development launcher, enter the server address:

   ```
   http://<computer-ip>:8081
   ```

   Or scan the QR code shown in the terminal.

To find your computer's IP address on macOS:

```bash
ipconfig getifaddr en0
```

If your network blocks traffic between devices (common on guest or school Wi-Fi), use a tunnel
instead:

```bash
npx expo start --tunnel
```

Expo may ask you to install `@expo/ngrok`. Accept, then scan the QR code.

### Avoid two entries for one phone

If you connect over USB and Wi-Fi at the same time, `adb devices` lists the same phone twice. Keep
one connection only:

```bash
adb disconnect <phone-ip>:<port>
```

or unplug the USB cable.

## Daily development

| Situation | Command |
| --- | --- |
| First run, or after adding a native module or changing `app.json` | `npm run android` |
| The dev build is already installed and only JS/TS changed | `npm start` |
| Regenerate the native `android/` folder | `npx expo prebuild -p android` |

- `npm run android` runs `expo run:android`: it builds, installs and starts Metro.
- `npm start` runs `expo start`: it only starts Metro.
- The `android/` folder is generated and git-ignored. Do not edit it by hand. If you need native
  changes, change `app.json` or a config plugin, then regenerate with `npx expo prebuild -p android`.

## Optional: metadata server

SaveCue can fetch automatic titles and thumbnails from a metadata server. Create `.env.local` in the
project root:

```bash
EXPO_PUBLIC_METADATA_URL=https://savecue-metadata.onrender.com
```

The production server is `https://savecue-metadata.onrender.com` (Render, free plan; source in
`api/` of the [SaveCue](https://github.com/SaveCue-Team/SaveCue) repository). You can also run it
locally and use `http://<your-computer-ip>:<port>`.

- Use the base URL **without** `/metadata`. The app adds that path itself.
- Without this variable, the app uses mock metadata.
- Restart Metro after you change it: stop `npm start` and run it again.
- This variable is public and is bundled into the app. Never put secrets in it.

## Release APK (EAS Build)

Installable APKs are built in the cloud with [EAS Build](https://docs.expo.dev/build/introduction/).
The Expo project is `@nefen22/SaveCue` (`extra.eas.projectId` in `app.json`).

```bash
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
```

- Build from an up-to-date `main` with a clean working tree: EAS uploads your local folder, not
  the GitHub branch.
- Profiles (`eas.json`): `development` (dev client), `preview` (APK for testers),
  `production` (APK, version code increased by EAS). `preview` and `production` set
  `EXPO_PUBLIC_METADATA_URL` to the production server and `EXPO_PUBLIC_DATA_SOURCE=api-only`, so the
  app never falls back to demo data.
- `google-services.json` comes from the secret EAS file variable `GOOGLE_SERVICES_JSON`, read by
  `app.config.js`. To replace it:
  `npx eas-cli@latest env:create --name GOOGLE_SERVICES_JSON --type file --value ./google-services.json --visibility secret --environment preview --environment production --environment development`.
- The keystore is created and stored by EAS. Do not commit keystores or `android/`.
- APK size: `expo-build-properties` builds only arm64-v8a, armeabi-v7a and x86_64 (phones and the
  standard Android Studio emulator) and compresses native libraries. The APK is about 42 MB.
- The free plan has a limited number of builds per month, and failed builds count. Run the checks
  below and `npx expo prebuild -p android --clean` before starting a build.

## Checks

Run these before you say a change is done:

```bash
npm test              # Jest (jest-expo preset)
npm run typecheck     # tsc --noEmit
npm run lint          # expo lint
```

Tests live in `__tests__/`. The folder `__tests__/helpers/` is not treated as a test file.

GitHub Actions (`.github/workflows/ci.yml`) runs the same three checks on every pull request and
fails if a keystore, `.env`, `android/`, `ios/` or a Firebase config file is committed.

## Troubleshooting

- **`adb devices` shows `unauthorized`**: unlock the phone and accept the **Allow USB debugging?**
  prompt. If it does not appear, unplug and plug the cable again.
- **Phone not listed at all (USB)**: try another cable or USB port, and check that USB debugging is on.
- **`adb connect` fails (Wi-Fi)**: check that the phone and computer are on the same network and that
  you used the connect port, not the pairing port (Option 2A). Run `adb pair` again if needed.
- **The app cannot reach Metro over USB**: run `adb reverse tcp:8081 tcp:8081`.
- **Port 8081 already in use**: another Metro server is running. Either reuse it, or stop the other
  process and run `npm start` again.
- **Sharing a link to SaveCue while the app is fully closed shows the Expo development launcher**:
  this is expected in a development build. Pick your dev server in the launcher. The **Add** screen
  appears after you pick the server.
- **Metadata is not fetched**: check that `EXPO_PUBLIC_METADATA_URL` is set in `.env.local` and that
  you restarted Metro.
- **`Cannot copy google-services.json`**: the Firebase config file is missing from the project root.
  See [First-time setup](#first-time-setup).
- **A reminder arrives late**: some phones (Xiaomi, Oppo, Samsung with strong battery saving) delay
  notifications even with the exact alarm permission. Turn off battery optimization for SaveCue.
