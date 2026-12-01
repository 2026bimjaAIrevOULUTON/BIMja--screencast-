package dev.bimja.screencast.tv;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceError;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

public final class MainActivity extends Activity {
    private static final String RECEIVER = "io.github.jqssun.airplay";
    private static final String STORE = "market://details?id=" + RECEIVER;
    private static final String FDROID = "https://f-droid.org/packages/" + RECEIVER + "/";
    private static final String WEB = "https://2026bimjaairevouluton.github.io/BIMja--screencast-/#tv";

    private static final int BACKGROUND = Color.rgb(10, 36, 38);
    private static final int ACCENT = Color.rgb(167, 243, 208);
    private static final int BODY = Color.rgb(222, 238, 232);
    private static final int HOME = 0, DIAGNOSTICS = 1, BROWSER = 2;

    private LinearLayout panel;
    private TextView status;
    private Button receiverButton;
    private TextView networkInfo;
    private int screen = HOME;
    private WebView browser;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        home();
    }

    @Override protected void onResume() {
        super.onResume();
        if (screen == HOME && receiverButton != null) {
            receiverButton.setText(installed() ? "Open AirPlay Server" : "Get AirPlay Server on Google Play");
        } else if (screen == DIAGNOSTICS && networkInfo != null) {
            networkInfo.setText(diagnostics());
        }
    }

    private boolean installed() {
        return launchReceiver() != null;
    }

    private Intent launchReceiver() {
        PackageManager pm = getPackageManager();
        Intent intent = pm.getLeanbackLaunchIntentForPackage(RECEIVER);
        return intent != null ? intent : pm.getLaunchIntentForPackage(RECEIVER);
    }

    private boolean open(Intent intent) {
        try {
            startActivity(intent);
            return true;
        } catch (ActivityNotFoundException | SecurityException unavailable) {
            return false;
        }
    }

    private void openReceiver() {
        Intent launch = launchReceiver();
        if (launch != null && open(launch)) return;
        if (open(new Intent(Intent.ACTION_VIEW, Uri.parse(STORE)).setPackage("com.android.vending"))) return;
        if (open(new Intent(Intent.ACTION_VIEW, Uri.parse(STORE)))) return;
        fdroid();
    }

    private void fdroid() {
        if (!open(new Intent(Intent.ACTION_VIEW, Uri.parse(FDROID)))) {
            notice("On another device, visit f-droid.org/packages/io.github.jqssun.airplay/ and copy the receiver APK to this TV by USB.");
        }
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    private void page(int kind, String title) {
        screen = kind;
        if (browser != null) {
            setContentView(new View(this));
            browser.stopLoading();
            browser.destroy();
            browser = null;
        }
        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        ScrollView scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        scroll.setBackgroundColor(BACKGROUND);
        panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setPadding(dp(48), dp(26), dp(48), dp(28));
        scroll.addView(panel);
        setContentView(scroll);
        text("BIMja Screen Cast", 16, ACCENT);
        TextView heading = text(title, 30, Color.WHITE);
        heading.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        status = null;
    }

    private TextView text(String value, int size, int color) {
        TextView line = new TextView(this);
        line.setTextSize(size);
        line.setTextColor(color);
        line.setText(value);
        line.setPadding(0, dp(3), 0, dp(6));
        panel.addView(line);
        return line;
    }

    private Button action(String label, Runnable work) {
        Button button = new Button(this);
        button.setText(label);
        button.setAllCaps(false);
        button.setTextSize(17);
        button.setGravity(Gravity.START | Gravity.CENTER_VERTICAL);
        button.setFocusable(true);
        button.setOnClickListener(v -> work.run());
        panel.addView(button, new LinearLayout.LayoutParams(-1, -2));
        return button;
    }

    private void notice(String message) {
        if (status == null) {
            status = text("", 15, ACCENT);
            status.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        }
        status.setText(message);
        status.post(() -> {
            if (status != null) status.requestRectangleOnScreen(
                new android.graphics.Rect(0, 0, status.getWidth(), status.getHeight()));
        });
    }

    private void home() {
        page(HOME, "Mirror your iPhone");
        text("Install AirPlay Server by jqssun on this TV and open it. It handles the AirPlay connection.", 17, BODY);
        text("On the same Wi-Fi, open Control Centre on your iPhone, tap Screen Mirroring and choose the receiver name shown on the TV.", 17, BODY);
        receiverButton = action(installed() ? "Open AirPlay Server" : "Get AirPlay Server on Google Play", this::openReceiver);
        action("Get receiver from F-Droid", this::fdroid);
        action("Open BIMja browser receiver", this::openBrowser);
        action("TV diagnostics", this::showDiagnostics);
        receiverButton.requestFocus();
    }

    private void showDiagnostics() {
        page(DIAGNOSTICS, "TV diagnostics");
        networkInfo = text(diagnostics(), 17, BODY);
        action("Refresh", () -> networkInfo.setText(diagnostics())).requestFocus();
        action("Open TV developer settings", () -> {
            if (!open(new Intent(Settings.ACTION_APPLICATION_DEVELOPMENT_SETTINGS))) {
                notice("Developer settings are unavailable on this TV. Casting works independently of developer settings.");
            }
        });
        action("Back to setup", this::home);
    }

    private String diagnostics() {
        ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
        Network active = cm == null ? null : cm.getActiveNetwork();
        NetworkCapabilities caps = active == null ? null : cm.getNetworkCapabilities(active);
        String network;
        if (caps == null) network = "No active network";
        else if (caps.hasTransport(NetworkCapabilities.TRANSPORT_VPN)) network = "VPN";
        else if (caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)) network = "Wi-Fi";
        else if (caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)) network = "Ethernet";
        else network = "Other connection";
        String version;
        try {
            version = getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
        } catch (PackageManager.NameNotFoundException unavailable) {
            version = "Unknown";
        }
        return "Connector  " + version + "\nAndroid  " + Build.VERSION.RELEASE +
            " (API " + Build.VERSION.SDK_INT + ")\nNetwork  " + network +
            "\nAirPlay Server  " + (installed() ? "Ready to launch" : "Unavailable") +
            "\n\nAirPlay Server offers an FPS and bitrate overlay during mirroring.";
    }

    private void openBrowser() {
        screen = BROWSER;
        try {
            browser = new WebView(this);
            browser.getSettings().setJavaScriptEnabled(true);
            browser.getSettings().setDomStorageEnabled(true);
            browser.getSettings().setAllowFileAccess(false);
            browser.getSettings().setAllowContentAccess(false);
            browser.getSettings().setMediaPlaybackRequiresUserGesture(false);
            browser.getSettings().setMixedContentMode(android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW);
            browser.setWebViewClient(new WebViewClient() {
                @Override public boolean shouldOverrideUrlLoading(WebView view, String url) {
                    return !sameSite(Uri.parse(url));
                }
                @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                    return !sameSite(request.getUrl());
                }
                @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                    if (request.isForMainFrame() && screen == BROWSER) view.post(() -> {
                        if (screen == BROWSER) browserFallback();
                    });
                }
            });
            setContentView(browser);
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            browser.requestFocus();
            browser.loadUrl(WEB);
        } catch (RuntimeException unavailable) {
            browserFallback();
        }
    }

    private boolean sameSite(Uri uri) {
        return "https".equals(uri.getScheme()) &&
            "2026bimjaairevouluton.github.io".equals(uri.getHost()) &&
            uri.getPath() != null && uri.getPath().startsWith("/BIMja--screencast-/");
    }

    private void browserFallback() {
        home();
        if (!open(new Intent(Intent.ACTION_VIEW, Uri.parse(WEB)))) {
            notice("The web receiver needs internet and a WebRTC-capable TV browser or an up-to-date Android System WebView.");
        }
    }

    @Override public void onBackPressed() {
        if (screen != HOME) home();
        else super.onBackPressed();
    }

    @Override protected void onDestroy() {
        if (browser != null) {
            setContentView(new View(this));
            browser.stopLoading();
            browser.destroy();
            browser = null;
        }
        super.onDestroy();
    }
}
