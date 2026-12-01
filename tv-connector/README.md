# BIMja TV Connector

[Download the signed Android TV APK](https://2026bimjaairevouluton.github.io/BIMja--screencast-/downloads/BIMja-TV-Connector.apk) · [SHA-256 checksum](https://2026bimjaairevouluton.github.io/BIMja--screencast-/downloads/BIMja-TV-Connector.apk.sha256)

Version 1.0.1 requires Android 6.0 or newer. The setup app appears in the TV launcher and works with a directional remote. The signed download is 29,244 bytes. The optional receiver is a separate app by jqssun. Its F-Droid build is approximately 26 MiB.

## Install on the TV

1. Download the connector APK to a USB drive. Plug it into the TV and open the APK with the TV’s file manager. If the installer asks to allow this file manager to install apps, approve it for this installation.
2. Open **BIMja TV Connector** on the TV. Select **Get AirPlay Server on Google Play** and install **AirPlay Receiver & Server by jqssun**. The alternate **Get receiver from F-Droid** button opens its F-Droid page. You can also copy that receiver APK to the TV by USB.
3. Exit any other mirroring app. Return to the connector, choose **Open AirPlay Server** and follow the receiver’s startup prompts. Leave it open. Connect the TV and iPhone to the same home Wi-Fi.
4. On the iPhone, open **Control Centre → Screen Mirroring**, choose the name displayed by the new receiver and enter any passcode it shows. Open Safari or the app you want to display. To end, select **Stop Mirroring** on the iPhone.

The connector has no session timer. AirPlay discovery, playback and connection duration are controlled by the receiver, the TV and the network. To check sustained playback on your model, mirror an ordinary Safari page for ten minutes while interacting with the phone. Some streaming apps restrict mirroring.

[Receiver on Google Play](https://play.google.com/store/apps/details?id=io.github.jqssun.airplay) · [Receiver on F-Droid](https://f-droid.org/packages/io.github.jqssun.airplay/) · [Receiver source and license](https://github.com/jqssun/android-airplay-server) · [iPhone mirroring instructions](https://support.apple.com/en-in/102661)

## Diagnostics

**TV diagnostics** shows the connector version, Android version, active network type and whether the receiver is installed and launchable. Press **Refresh** after changing the network. **Open TV developer settings** opens Android’s settings screen when the manufacturer exposes it. ADB is optional and stays under the TV owner’s control. For playback statistics, enable **Show debug overlay** in the receiver settings.

**Open BIMja browser receiver** starts the published WebRTC receiver in the system WebView. Use **Show pairing code** there to pair a sender browser. Internet and a compatible WebView or TV browser are required for this mode. Native AirPlay uses the receiver you installed in step 2.

## Build and verify

Install JDK 17 or newer, Android SDK Platform 35, Android Build Tools 35.0.0 and the `zip` program. Set `ANDROID_HOME` to the SDK. From this directory, use your own private keystore with the signing password supplied through the environment.

```sh
read -rs -p 'Keystore password: ' BIMJA_KEYSTORE_PASSWORD
export BIMJA_KEYSTORE_PASSWORD
bash build.sh /path/to/private/connector.p12 /path/to/output/BIMja-TV-Connector.apk
unset BIMJA_KEYSTORE_PASSWORD
```

The default signing alias is `connector`. Set `BIMJA_KEY_ALIAS` to use another. The build checks APK signatures and ZIP alignment and enforces a limit of 49,000 bytes. Android updates for this package require the original signing key and a higher version code.

The SHA-256 of the version 1.0.1 APK is `fba30eeb62644c1899a71bb3d932747d38e9872706fc903b5195bfdc8af389ce`. The release signing certificate SHA-256 is `bbf531fb4c377cff95f5754e87d96c0acfa7b5d2a272f0628c7cf536dc313d9c`. Verify a downloaded copy with Android Build Tools and the published checksum.

```sh
apksigner verify --verbose --print-certs BIMja-TV-Connector.apk
sha256sum -c BIMja-TV-Connector.apk.sha256
```
