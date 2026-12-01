# BIMja Screen Cast

Share a live screen, photo or short video with a receiver browser on the same home Wi-Fi. The app also explains how to mirror an iPhone to a Haier TV running HaiCast. Visitors can open the GitHub Pages site without signing in.

[Open BIMja Screen Cast](https://2026bimjaairevouluton.github.io/BIMja--screencast-/) · [iPhone and HaiCast setup](https://2026bimjaairevouluton.github.io/BIMja--screencast-/#haicast)

## iPhone and Haier TV

[Download BIMja TV Connector for Android TV](https://2026bimjaairevouluton.github.io/BIMja--screencast-/downloads/BIMja-TV-Connector.apk) · [TV installation, diagnostics and build instructions](tv-connector/README.md)

For whole-phone mirroring, use built-in Apple AirPlay if your TV offers it. Otherwise, install BIMja TV Connector on the TV, open it, and choose **Get AirPlay Server on Google Play**. Install **AirPlay Receiver & Server by jqssun**, then choose **Open AirPlay Server** in the connector. On your iPhone, connect to the same home Wi-Fi and choose the name displayed by the receiver in **Control Centre → Screen Mirroring**. You can now open Safari or another app.

The connector download is 29,244 bytes. The open-source receiver is a separate installation. Its F-Droid build is about 26 MiB. The connector also opens local TV diagnostics and the BIMja browser receiver.

To keep the TV in HaiCast, use a Miracast-capable Windows laptop as a bridge.

1. Open **HaiCast** on the TV and leave the receiver name visible.
2. On the laptop, press **Win + K**, select that name and accept the connection on the TV if prompted. Press **Win + P → Duplicate**. Confirm the TV shows the laptop desktop before continuing.
3. Open the site's **Windows bridge → laptop receiver** on the laptop. Select **Show pairing code**.
4. Scan the QR code with the iPhone, open the link in Safari, tap **Connect to TV**, then **Share screen**. Approve the source offered by iOS. Select full screen in the receiving browser if desired.

Haier lists compatible Android devices and Windows 10 or later for HaiCast. A home-screen web app cannot make an iPhone appear to HaiCast as an Android wireless display source. AirPlay uses the TV's separately advertised AirPlay receiver. Some TV models and protected media have additional restrictions.

[Haier's HaiCast instructions](https://www.haier.com/in/service-support/self-service/20250509_264314.shtml) · [Apple's AirPlay instructions](https://support.apple.com/en-in/102661) · [Microsoft's wireless display instructions](https://support.microsoft.com/en-us/windows/hardware/display-graphics/screen-mirroring-and-projecting-to-your-pc-or-wireless-display)

## Browser to browser

Open the receiver on a TV or computer, generate an eight-character code, then scan or enter that code on the sender. The receiver accepts one sender. Choose a live screen in the device picker or send a JPEG, PNG, WebP, MP4 or WebM of up to 50 MiB. Video formats depend on the receiver's decoders. Stop sharing or disconnect from either device.

Safari on iOS 27 and supported desktop browsers expose the screen picker. The browser and OS control available sources, sound and background behavior. On iPhone, use **Safari → Share → Add to Home Screen** to keep the app.

## GitHub Pages

The release branch `gh-pages` serves the built app from its root. The same build is also checked in under `main/docs`. To publish directly from that folder on future pushes, open **Settings → Pages → Build and deployment**, choose **Deploy from a branch**, then select **main** and **/docs** and save. GitHub displays the public site URL when publishing completes. Use the site's URL on both devices.

## Development

Use Node.js 22.12 or newer.

```sh
npm install
npm run dev
npm run build
```

The build writes to `docs/`. Commit the regenerated files alongside source changes. To release with branch publishing, copy the contents of `docs/` to the root of `gh-pages` and push that branch. If Pages is configured for `main/docs`, pushing the refreshed `main` branch publishes it. Use HTTPS for a physical device test or localhost for a desktop smoke test.

Pairing uses PeerJS Cloud to find each device. The app exchanges WebRTC connection descriptions and then sends media and files over a separate peer connection. Internet access is required during pairing. There is no app-managed TURN relay, so restrictive routers, VPNs or client isolation can prevent devices from connecting. Each unused code expires after ten minutes. The project needs no account database or backend API keys.

[PeerJS service documentation](https://peerjs.com/server/cloud) · [GitHub Pages publishing documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
