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
import com.android.billingclient.api.*;
import java.util.Collections;
import org.json.JSONObject;
import java.io.ByteArrayInputStream;
import java.util.HashMap;

public class MainActivity extends Activity {
    private WebView webView;
    private BillingClient billingClient;
    private ProductDetails lifetimeProduct;
    private static final String LIFETIME_PRODUCT_ID = "ghostchat_full_lifetime";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        webView = new WebView(this);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setGeolocationEnabled(false);
        webView.setBackgroundColor(Color.parseColor("#07142E"));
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
        initializeBilling();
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


    private void initializeBilling() {
        billingClient = BillingClient.newBuilder(this)
            .setListener((result, purchases) -> {
                if (result.getResponseCode() == BillingClient.BillingResponseCode.OK && purchases != null) {
                    for (Purchase purchase : purchases) verifyAndAcknowledge(purchase);
                } else if (result.getResponseCode() != BillingClient.BillingResponseCode.USER_CANCELED) {
                    dispatchBilling("billing-error", result.getDebugMessage());
                }
            })
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .build();
        connectBilling();
    }

    private void connectBilling() {
        if (billingClient == null) return;
        if (billingClient.isReady()) { queryLifetimeProduct(); return; }
        billingClient.startConnection(new BillingClientStateListener() {
            @Override public void onBillingSetupFinished(BillingResult result) {
                if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) queryLifetimeProduct();
                else dispatchBilling("billing-error", result.getDebugMessage());
            }
            @Override public void onBillingServiceDisconnected() {
                dispatchBilling("billing-error", "Google Play Billing disconnected. Try again.");
            }
        });
    }

    private void queryLifetimeProduct() {
        QueryProductDetailsParams.Product product = QueryProductDetailsParams.Product.newBuilder()
            .setProductId(LIFETIME_PRODUCT_ID).setProductType(BillingClient.ProductType.INAPP).build();
        QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
            .setProductList(Collections.singletonList(product)).build();
        billingClient.queryProductDetailsAsync(params, (result, details) -> {
            if (result.getResponseCode() == BillingClient.BillingResponseCode.OK && details != null && !details.isEmpty()) {
                lifetimeProduct = details.get(0);
                String price = lifetimeProduct.getOneTimePurchaseOfferDetails() == null
                    ? "4,99 €" : lifetimeProduct.getOneTimePurchaseOfferDetails().getFormattedPrice();
                dispatchBilling("billing-ready", price);
            } else {
                lifetimeProduct = null;
                dispatchBilling("billing-error", "Create active product " + LIFETIME_PRODUCT_ID + " in Google Play Console.");
            }
        });
    }

    private void launchLifetimePurchase() {
        runOnUiThread(() -> {
            if (billingClient == null || !billingClient.isReady()) {
                connectBilling();
                dispatchBilling("billing-error", "Connecting to Google Play. Try again shortly.");
                return;
            }
            if (lifetimeProduct == null) {
                queryLifetimeProduct();
                dispatchBilling("billing-error", "The lifetime product is not available in Play Console.");
                return;
            }
            BillingFlowParams.ProductDetailsParams details = BillingFlowParams.ProductDetailsParams.newBuilder()
                .setProductDetails(lifetimeProduct).build();
            BillingFlowParams flow = BillingFlowParams.newBuilder()
                .setProductDetailsParamsList(Collections.singletonList(details)).build();
            BillingResult result = billingClient.launchBillingFlow(this, flow);
            if (result.getResponseCode() != BillingClient.BillingResponseCode.OK)
                dispatchBilling("billing-error", result.getDebugMessage());
        });
    }

    private void restoreLifetimePurchase() {
        if (billingClient == null || !billingClient.isReady()) {
            connectBilling();
            dispatchBilling("billing-error", "Connecting to Google Play. Try restore again.");
            return;
        }
        QueryPurchasesParams params = QueryPurchasesParams.newBuilder()
            .setProductType(BillingClient.ProductType.INAPP).build();
        billingClient.queryPurchasesAsync(params, (result, purchases) -> {
            if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                dispatchBilling("billing-error", result.getDebugMessage()); return;
            }
            boolean found = false;
            for (Purchase purchase : purchases) {
                if (purchase.getProducts().contains(LIFETIME_PRODUCT_ID)) {
                    found = true; verifyAndAcknowledge(purchase);
                }
            }
            if (!found) dispatchBilling("billing-info", "No lifetime purchase found for this Google account.");
        });
    }

    private void verifyAndAcknowledge(Purchase purchase) {
        if (!purchase.getProducts().contains(LIFETIME_PRODUCT_ID)) return;
        if (purchase.getPurchaseState() != Purchase.PurchaseState.PURCHASED) {
            dispatchBilling("billing-info", "Purchase is pending. Full access is not active."); return;
        }
        try {
            JSONObject detail = new JSONObject();
            detail.put("productId", LIFETIME_PRODUCT_ID);
            detail.put("purchaseToken", purchase.getPurchaseToken());
            dispatchBillingJson("billing-purchase", detail);
            if (!purchase.isAcknowledged()) {
                AcknowledgePurchaseParams params = AcknowledgePurchaseParams.newBuilder()
                    .setPurchaseToken(purchase.getPurchaseToken()).build();
                billingClient.acknowledgePurchase(params, result -> {
                    if (result.getResponseCode() != BillingClient.BillingResponseCode.OK)
                        dispatchBilling("billing-error", "Purchase acknowledgement failed: " + result.getDebugMessage());
                });
            }
        } catch (Exception ignored) {
            dispatchBilling("billing-error", "Could not process Google Play purchase.");
        }
    }

    private void dispatchBilling(String event, String message) {
        try { JSONObject detail = new JSONObject(); detail.put("message", message); dispatchBillingJson(event, detail); }
        catch (Exception ignored) {}
    }

    private void dispatchBillingJson(String event, JSONObject detail) {
        if (webView == null) return;
        String js = "window.dispatchEvent(new CustomEvent(" + JSONObject.quote(event) +
            ",{detail:" + detail.toString() + "}))";
        webView.post(() -> webView.evaluateJavascript(js, null));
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
    protected void onDestroy() {
        if (billingClient != null) billingClient.endConnection();
        super.onDestroy();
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
        public void buyFullVersion() { launchLifetimePurchase(); }

        @JavascriptInterface
        public void restorePurchases() { restoreLifetimePurchase(); }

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
