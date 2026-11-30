package com.stick.pet;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.CookieManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.util.Collections;

/** Contenedor local: la mascota comparte sus últimos píxeles con el widget. */
public final class MainActivity extends Activity {
    static final String ORIGIN = "https://appassets.androidplatform.net";
    static final String START_URL = ORIGIN + "/assets/site/index.html";
    private FrameLayout root;
    private WebView webView;
    private boolean resumed;
    private long lastWidgetUpdate = -1000;
    private OnBackInvokedCallback backCallback;

    @Override public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(243, 241, 232));
        setContentView(root);
        installInsets();
        backCallback = this::handleBack;
        getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT, backCallback);
        openPet();
    }

    private void installInsets() {
        getWindow().setDecorFitsSystemWindows(false);
        root.setOnApplyWindowInsetsListener((view, insets) -> {
            Insets safe = insets.getInsets(WindowInsets.Type.systemBars()
                    | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            view.setPadding(safe.left, safe.top, safe.right, safe.bottom);
            return insets;
        });
        WindowInsetsController controller = getWindow().getInsetsController();
        if (controller != null) controller.setSystemBarsAppearance(
                WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                        | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS,
                WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                        | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void openPet() {
        destroyWebView();
        root.removeAllViews();
        WebView view = new WebView(this);
        webView = view;
        view.setBackgroundColor(Color.rgb(243, 241, 232));
        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setTextZoom(Math.round(getResources().getConfiguration().fontScale * 100));
        CookieManager.getInstance().setAcceptThirdPartyCookies(view, false);

        WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();
        view.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView source, WebResourceRequest request) {
                if (!isLocal(request.getUrl())) return emptyResponse(403, "Forbidden");
                WebResourceResponse response = loader.shouldInterceptRequest(request.getUrl());
                return response == null ? emptyResponse(404, "Not Found") : response;
            }
            @Override public boolean shouldOverrideUrlLoading(WebView source, WebResourceRequest request) {
                return !isLocal(request.getUrl());
            }
            @Override public void onReceivedError(WebView source, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) showRecovery();
            }
            @Override public boolean onRenderProcessGone(WebView source, RenderProcessGoneDetail detail) {
                showRecovery();
                return true;
            }
        });
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
            WebViewCompat.addWebMessageListener(view, "StickNative", Collections.singleton(ORIGIN),
                    (source, message, origin, mainFrame, reply) -> {
                        if (!mainFrame || !ORIGIN.equals(origin.toString())) return;
                        receiveMessage(message.getData(), reply);
                    });
        }
        root.addView(view, new FrameLayout.LayoutParams(-1, -1));
        view.loadUrl(START_URL);
    }

    private static boolean isLocal(Uri uri) {
        return "https".equals(uri.getScheme())
                && "appassets.androidplatform.net".equals(uri.getHost())
                && (uri.getPort() == -1 || uri.getPort() == 443)
                && uri.getPath() != null && uri.getPath().startsWith("/assets/site/");
    }

    private static WebResourceResponse emptyResponse(int status, String reason) {
        return new WebResourceResponse("text/plain", "UTF-8", status, reason,
                Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    private void receiveMessage(String payload, JavaScriptReplyProxy reply) {
        if (payload == null || payload.length() > 8192) return;
        if (!WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) return;
        try {
            JSONObject message = new JSONObject(payload);
            switch (message.optString("type")) {
                case "snapshot":
                    if (WidgetSnapshotStore.save(this, payload)) {
                        long now = SystemClock.elapsedRealtime();
                        if (now - lastWidgetUpdate >= 1000) {
                            lastWidgetUpdate = now;
                            StickWidgetProvider.updateAll(this);
                        }
                    }
                    break;
                case "pin-widget":
                    AppWidgetManager manager = AppWidgetManager.getInstance(this);
                    boolean supported = manager.isRequestPinAppWidgetSupported();
                    boolean requested = supported && manager.requestPinAppWidget(
                            new ComponentName(this, StickWidgetProvider.class), null, null);
                    JSONObject result = new JSONObject();
                    result.put("type", "pin-result");
                    result.put("supported", supported);
                    result.put("requested", requested);
                    reply.postMessage(result.toString());
                    break;
                default:
                    // Sólo se admiten los mensajes conocidos del documento local.
            }
        } catch (JSONException | IllegalArgumentException ignored) {
            // Una captura inválida no reemplaza la última que se pudo guardar.
        }
    }

    private void showRecovery() {
        runOnUiThread(() -> {
            if (isFinishing() || isDestroyed()) return;
            destroyWebView();
            root.removeAllViews();
            LinearLayout panel = new LinearLayout(this);
            panel.setOrientation(LinearLayout.VERTICAL);
            panel.setGravity(Gravity.CENTER);
            int padding = Math.round(24 * getResources().getDisplayMetrics().density);
            panel.setPadding(padding, padding, padding, padding);
            TextView text = new TextView(this);
            text.setText(R.string.load_error);
            text.setTextSize(16);
            text.setTextColor(Color.rgb(48, 59, 50));
            Button retry = new Button(this);
            retry.setText(R.string.retry);
            retry.setOnClickListener(ignored -> openPet());
            panel.addView(text);
            panel.addView(retry);
            root.addView(panel, new FrameLayout.LayoutParams(-1, -1));
        });
    }

    private void handleBack() {
        WebView current = webView;
        if (current == null) { finish(); return; }
        if (current.canGoBack()) { current.goBack(); return; }
        current.evaluateJavascript("(()=>{const t=document.getElementById('talk-panel');"
                + "if(t&&!t.hidden){document.getElementById('talk-toggle').click();return true;}"
                + "const d=document.getElementById('day-details');if(d&&d.open){d.open=false;return true;}"
                + "return false;})()", handled -> {
            if (!"true".equals(handled) && !isFinishing()) finish();
        });
    }

    @Override protected void onResume() {
        super.onResume();
        resumed = true;
        if (webView != null) { webView.resumeTimers(); webView.onResume(); }
    }

    @Override protected void onPause() {
        resumed = false;
        WebView current = webView;
        if (current != null) current.evaluateJavascript(
                "window.StickApp?.save();window.StickAndroid?.flush();", ignored -> {
                    if (!resumed && webView == current) {
                        current.onPause();
                        current.pauseTimers();
                    }
                });
        super.onPause();
    }

    private void destroyWebView() {
        if (webView == null) return;
        root.removeView(webView);
        webView.destroy();
        webView = null;
    }

    @Override protected void onDestroy() {
        if (backCallback != null)
            getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(backCallback);
        destroyWebView();
        super.onDestroy();
    }
}
