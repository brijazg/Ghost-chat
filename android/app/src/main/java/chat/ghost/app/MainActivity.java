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
import androidx.fragment.app.FragmentActivity;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import com.google.firebase.messaging.FirebaseMessaging;
import com.android.billingclient.api.*;
import java.util.Collections;
import org.json.JSONObject;
import java.io.ByteArrayInputStream;
import java.util.HashMap;

public class MainActivity extends FragmentActivity {
    private WebView webView;
    private BillingClient billingClient;
    private ProductDetails lifetimeProduct;
    private static final String LIFETIME_PRODUCT_ID = "ghostchat_full_lifetime";
    private static final String LOCK_PREFS = "ghostchat-security";
    private static final String BIOMETRIC_LOCK_KEY = "biometric_lock_enabled";
    private boolean biometricPromptShown = false;
    private boolean needsBiometricOnResume = false;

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
        needsBiometricOnResume = isBiometricLockEnabled();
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
        if (needsBiometricOnResume && isBiometricLockEnabled()) authenticateBiometric();
    }

    @Override
    protected void onPause() {
        if (isBiometricLockEnabled()) needsBiometricOnResume = true;
        super.onPause();
    }



    private boolean isBiometricLockEnabled() {
        return getSharedPreferences(LOCK_PREFS, MODE_PRIVATE).getBoolean(BIOMETRIC_LOCK_KEY, false);
    }

    private void authenticateBiometric() {
        if (biometricPromptShown) return;
        int available = BiometricManager.from(this).canAuthenticate(
            BiometricManager.Authenticators.BIOMETRIC_STRONG | BiometricManager.Authenticators.DEVICE_CREDENTIAL);
        if (available != BiometricManager.BIOMETRIC_SUCCESS) {
            dispatchBilling("security-error", "Biometrija nije dostupna. Postavi zaključavanje zaslona u Android postavkama.");
            return;
        }
        biometricPromptShown = true;
        BiometricPrompt prompt = new BiometricPrompt(this, ContextCompat.getMainExecutor(this),
            new BiometricPrompt.AuthenticationCallback() {
                @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                    needsBiometricOnResume = false;
                    biometricPromptShown = false;
                    dispatchBilling("security-unlocked", "GhostChat je otključan.");
                }
                @Override public void onAuthenticationError(int code, CharSequence message) {
                    if (code == BiometricPrompt.ERROR_USER_CANCELED) biometricPromptShown = false;
                    else { dispatchBilling("security-error", String.valueOf(message)); finish(); }
                }
                @Override public void onAuthenticationFailed() {
                    dispatchBilling("security-info", "Biometrija nije prepoznata. Pokušaj ponovno.");
                }
            });
        BiometricPrompt.PromptInfo info = new BiometricPrompt.PromptInfo.Builder()
            .setTitle("Otključaj GhostChat")
            .setSubtitle("Koristi otisak prsta, lice ili PIN uređaja")
            .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG | BiometricManager.Authenticators.DEVICE_CREDENTIAL)
            .build();
        prompt.authenticate(info);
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
            .enablePendingPurchases()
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
        String js = "window.dispatchEvent(new CustomEvent(" + JSONObject.quote(event.startsWith("ghostchat:") ? event : "ghostchat:" + event) +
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
        public boolean isBiometricLockEnabled() { return MainActivity.this.isBiometricLockEnabled(); }

        @JavascriptInterface
        public void enableBiometricLock() {
            runOnUiThread(() -> {
                int available = BiometricManager.from(MainActivity.this).canAuthenticate(
                    BiometricManager.Authenticators.BIOMETRIC_STRONG | BiometricManager.Authenticators.DEVICE_CREDENTIAL);
                if (available != BiometricManager.BIOMETRIC_SUCCESS) {
                    dispatchBilling("security-error", "Uređaj nema podržanu biometriju ili zaključavanje zaslona.");
                    return;
                }
                BiometricPrompt prompt = new BiometricPrompt(MainActivity.this, ContextCompat.getMainExecutor(MainActivity.this),
                    new BiometricPrompt.AuthenticationCallback() {
                        @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                            getSharedPreferences(LOCK_PREFS, MODE_PRIVATE).edit().putBoolean(BIOMETRIC_LOCK_KEY, true).apply();
                            dispatchBilling("security-enabled", "Zaključavanje aplikacije je uključeno.");
                        }
                        @Override public void onAuthenticationError(int code, CharSequence message) {
                            dispatchBilling("security-error", String.valueOf(message));
                        }
                    });
                BiometricPrompt.PromptInfo info = new BiometricPrompt.PromptInfo.Builder()
                    .setTitle("Uključi zaključavanje GhostChata")
                    .setSubtitle("Potvrdi identitet otiskom prsta, licem ili PIN-om uređaja")
                    .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG | BiometricManager.Authenticators.DEVICE_CREDENTIAL)
                    .build();
                prompt.authenticate(info);
            });
        }

        @JavascriptInterface
        public void disableBiometricLock() {
            runOnUiThread(() -> {
                BiometricPrompt prompt = new BiometricPrompt(MainActivity.this, ContextCompat.getMainExecutor(MainActivity.this),
                    new BiometricPrompt.AuthenticationCallback() {
                        @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                            getSharedPreferences(LOCK_PREFS, MODE_PRIVATE).edit().putBoolean(BIOMETRIC_LOCK_KEY, false).apply();
                            needsBiometricOnResume = false;
                            dispatchBilling("security-disabled", "Zaključavanje aplikacije je isključeno.");
                        }
                        @Override public void onAuthenticationError(int code, CharSequence message) {
                            dispatchBilling("security-error", String.valueOf(message));
                        }
                    });
                BiometricPrompt.PromptInfo info = new BiometricPrompt.PromptInfo.Builder()
                    .setTitle("Potvrdi isključivanje zaključavanja")
                    .setSubtitle("Potvrdi identitet na ovom uređaju")
                    .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG | BiometricManager.Authenticators.DEVICE_CREDENTIAL)
                    .build();
                prompt.authenticate(info);
            });
        }

        @JavascriptInterface
        public void refreshBilling() { connectBilling(); }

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
