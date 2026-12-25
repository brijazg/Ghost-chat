package chat.ghost.app;

import android.app.Activity;
import android.Manifest;
import android.content.pm.PackageManager;
import android.os.Build;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.graphics.Color;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.net.Uri;
import androidx.webkit.WebViewAssetLoader;
import com.google.firebase.messaging.FirebaseMessaging;
import org.json.JSONObject;
import java.io.ByteArrayInputStream;
import java.util.HashMap;

public class MainActivity extends Activity {
    private WebView webView;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Keep remote WebView inspection available only in explicitly debuggable builds.
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        webView = new WebView(this);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setGeolocationEnabled(false);
        webView.setBackgroundColor(Color.parseColor("#0C0F0D"));
        webView.addJavascriptInterface(new Bridge(), "GhostAndroid");

        // Serve bundled app assets on the same HTTPS origin as the signaling API.
        // This avoids cross-origin fetch/CORS failures in Android WebView.
        WebViewAssetLoader assetLoader = new WebViewAssetLoader.Builder()
                .setDomain(BuildConfig.SIGNALING_HOST)
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                WebResourceResponse local = assetLoader.shouldInterceptRequest(request.getUrl());
                if (local != null) return local;
                Uri uri = request.getUrl();
                if (isAllowedSignalingRequest(uri)) return null;
                return new WebResourceResponse(
                        "text/plain",
                        "utf-8",
                        404,
                        "Blocked",
                        new HashMap<>(),
                        new ByteArrayInputStream(new byte[0]));
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String host = uri.getHost();
                if ("appassets.androidplatform.net".equals(host)) return false;

                // Only the app's own HTTPS privacy page may be opened externally.
                if ("https".equalsIgnoreCase(uri.getScheme())
                        && BuildConfig.SIGNALING_HOST.equalsIgnoreCase(host)
                        && "/privacy".equals(uri.getPath())) {
                    try {
                        startActivity(new Intent(Intent.ACTION_VIEW, uri));
                    } catch (Exception ignored) {
                        // Keep the WebView locked down if no browser can handle the link.
                    }
                }
                return true;
            }
        });

        webView.loadUrl("https://" + BuildConfig.SIGNALING_HOST + "/assets/index.html");
        setContentView(webView);
        requestNotificationPermission();
        refreshFcmToken();
    }

    private void requestNotificationPermission() {
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 4101);
        }
    }

    private void refreshFcmToken() {
        FirebaseMessaging.getInstance().getToken()
                .addOnSuccessListener(token -> {
                    getSharedPreferences("ghostchat-fcm", MODE_PRIVATE).edit().putString("token", token).apply();
                    if (webView != null) {
                        String detail = JSONObject.quote(token);
                        webView.post(() -> webView.evaluateJavascript(
                                "window.dispatchEvent(new CustomEvent(\"ghostchat:fcm-token\",{detail:" + detail + "}))",
                                null));
                    }
                })
                .addOnFailureListener(error -> android.util.Log.w("GhostChat", "FCM token unavailable", error));
    }

    @Override
    protected void onResume() {
        super.onResume();
        refreshFcmToken();
    }

    private boolean isAllowedSignalingRequest(Uri uri) {
        String allowedHost = BuildConfig.SIGNALING_HOST;
        return !allowedHost.isEmpty()
                && "https".equalsIgnoreCase(uri.getScheme())
                && allowedHost.equalsIgnoreCase(uri.getHost())
                && "/api/rtc".equals(uri.getPath())
                && (uri.getPort() == -1 || uri.getPort() == 443);
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }

    private final class Bridge {
        @JavascriptInterface
        public void share(String title, String text) {
            runOnUiThread(() -> {
                Intent send = new Intent(Intent.ACTION_SEND);
                send.setType("text/plain");
                send.putExtra(Intent.EXTRA_SUBJECT, title);
                send.putExtra(Intent.EXTRA_TEXT, text);
                startActivity(Intent.createChooser(send, title));
            });
        }

        @JavascriptInterface
        public String getFcmToken() {
            return getSharedPreferences("ghostchat-fcm", MODE_PRIVATE).getString("token", "");
        }

        @JavascriptInterface
        public void copy(String text) {
            runOnUiThread(() -> {
                ClipboardManager clipboard = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
                if (clipboard != null) {
                    clipboard.setPrimaryClip(ClipData.newPlainText("Ghost Chat", text));
                }
            });
        }
    }
}
