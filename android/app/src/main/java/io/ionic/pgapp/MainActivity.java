package io.ionic.pgapp;

import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.WebView;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {
    private int safeTopCss = 0;
    private int safeBottomCss = 0;
    private int safeLeftCss = 0;
    private int safeRightCss = 0;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        setCustomStatusBar();
        setupSafeAreaBridge();
    }

    @Override
    public void onResume() {
        super.onResume();
        setCustomStatusBar();
        injectSafeAreaCssVars();
    }

    private void setCustomStatusBar() {
        Window window = getWindow();
        int tealColor = Color.parseColor("#326D75");

        window.clearFlags(WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS);
        window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
        window.setStatusBarColor(tealColor);

        // Ensure status bar icons (clock, battery, wifi) are white/light for contrast against teal
        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, window.getDecorView());
        if (controller != null) {
            controller.setAppearanceLightStatusBars(false);
        }
    }

    private void setupSafeAreaBridge() {
        if (getBridge() == null) return;
        WebView webView = getBridge().getWebView();
        if (webView == null) return;

        ViewCompat.setOnApplyWindowInsetsListener(webView, (View v, WindowInsetsCompat windowInsets) -> {
            Insets bars = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
            );
            float density = getResources().getDisplayMetrics().density;
            if (density <= 0f) density = 1f;

            safeTopCss = Math.round(bars.top / density);
            safeBottomCss = Math.round(bars.bottom / density);
            safeLeftCss = Math.round(bars.left / density);
            safeRightCss = Math.round(bars.right / density);

            injectSafeAreaCssVars();
            return windowInsets;
        });

        getBridge().addWebViewListener(new WebViewListener() {
            @Override
            public void onPageLoaded(WebView view) {
                injectSafeAreaCssVars();
            }
        });

        ViewCompat.requestApplyInsets(webView);
    }

    private void injectSafeAreaCssVars() {
        if (getBridge() == null) return;
        WebView webView = getBridge().getWebView();
        if (webView == null) return;

        final String js = String.format(
            java.util.Locale.US,
            "(function(){var s=document.documentElement&&document.documentElement.style;if(s){s.setProperty('--ion-safe-area-top','%dpx');s.setProperty('--ion-safe-area-bottom','%dpx');s.setProperty('--ion-safe-area-left','%dpx');s.setProperty('--ion-safe-area-right','%dpx');}})();",
            safeTopCss,
            safeBottomCss,
            safeLeftCss,
            safeRightCss
        );

        webView.post(() -> webView.evaluateJavascript(js, null));
    }
}
