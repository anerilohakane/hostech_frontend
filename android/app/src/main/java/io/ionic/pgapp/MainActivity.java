package io.ionic.pgapp;

import android.graphics.Color;
import android.os.Build;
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
import com.getcapacitor.PluginHandle;
import com.getcapacitor.WebViewListener;
import com.razorpay.ExternalWalletListener;
import com.razorpay.PaymentData;
import com.razorpay.PaymentResultWithDataListener;

public class MainActivity extends BridgeActivity implements PaymentResultWithDataListener, ExternalWalletListener {
    private static final int STATUS_BAR_COLOR = Color.parseColor("#326D75");
    private int lastCssTopFallback = 0;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(RazorpayNativePlugin.class);
        super.onCreate(savedInstanceState);
        configureNativeStatusBar();
        setupNonOverlayDecorInsets();

        View decorView = getWindow().getDecorView();
        decorView.post(() -> {
            configureNativeStatusBar();
            ViewCompat.requestApplyInsets(decorView);
        });
    }

    @Override
    public void onResume() {
        super.onResume();
        configureNativeStatusBar();
        View decorView = getWindow().getDecorView();
        ViewCompat.requestApplyInsets(decorView);
        applySafeAreaCssVars(lastCssTopFallback);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            configureNativeStatusBar();
            ViewCompat.requestApplyInsets(getWindow().getDecorView());
        }
    }

    @SuppressWarnings("deprecation")
    private void configureNativeStatusBar() {
        Window window = getWindow();
        window.clearFlags(WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS);
        window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);

        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.VANILLA_ICE_CREAM) {
            window.setStatusBarColor(STATUS_BAR_COLOR);
        }
        window.getDecorView().setBackgroundColor(STATUS_BAR_COLOR);

        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, window.getDecorView());
        if (controller != null) {
            controller.show(WindowInsetsCompat.Type.statusBars());
            // false = white/light status bar icons/text on #326D75 teal background
            controller.setAppearanceLightStatusBars(false);
            controller.setAppearanceLightNavigationBars(false);
        }
    }

    private void setupNonOverlayDecorInsets() {
        View decorView = getWindow().getDecorView();
        decorView.setBackgroundColor(STATUS_BAR_COLOR);

        ViewCompat.setOnApplyWindowInsetsListener(decorView, (View v, WindowInsetsCompat windowInsets) -> {
            Insets bars = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
            );
            Insets ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime());
            boolean keyboardVisible = windowInsets.isVisible(WindowInsetsCompat.Type.ime());
            int bottomPadding = keyboardVisible ? Math.max(bars.bottom, ime.bottom) : bars.bottom;

            v.setBackgroundColor(STATUS_BAR_COLOR);
            v.setPadding(bars.left, bars.top, bars.right, bottomPadding);

            // Re-assert light/white icons over #326D75
            WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(getWindow(), v);
            if (controller != null) {
                controller.show(WindowInsetsCompat.Type.statusBars());
                controller.setAppearanceLightStatusBars(false);
                controller.setAppearanceLightNavigationBars(false);
            }

            float density = getResources().getDisplayMetrics().density;
            if (density <= 0f) density = 1f;
            int unpaddedTop = Math.max(0, bars.top - v.getPaddingTop());
            lastCssTopFallback = unpaddedTop > 0 ? Math.round(unpaddedTop / density) : 0;
            applySafeAreaCssVars(lastCssTopFallback);

            return new WindowInsetsCompat.Builder(windowInsets)
                .setInsets(
                    WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout(),
                    Insets.NONE
                )
                .setInsets(WindowInsetsCompat.Type.ime(), Insets.NONE)
                .setVisible(WindowInsetsCompat.Type.ime(), false)
                .build();
        });

        if (getBridge() != null) {
            getBridge().addWebViewListener(new WebViewListener() {
                @Override
                public void onPageLoaded(WebView view) {
                    ViewCompat.requestApplyInsets(getWindow().getDecorView());
                    applySafeAreaCssVars(lastCssTopFallback);
                }
            });
        }

        ViewCompat.requestApplyInsets(decorView);
    }

    private void applySafeAreaCssVars(int topDpFallback) {
        if (getBridge() == null) return;
        WebView webView = getBridge().getWebView();
        if (webView == null) return;

        final String js = String.format(
            java.util.Locale.US,
            "(function(){var s=document.documentElement&&document.documentElement.style;if(s){" +
            "s.setProperty('--ion-safe-area-top','%dpx');" +
            "s.setProperty('--ion-safe-area-bottom','0px');" +
            "s.setProperty('--ion-safe-area-left','0px');" +
            "s.setProperty('--ion-safe-area-right','0px');" +
            "}})();",
            topDpFallback
        );

        webView.post(() -> webView.evaluateJavascript(js, null));
    }

    private RazorpayNativePlugin getRazorpayNativePlugin() {
        if (getBridge() == null) return null;
        PluginHandle handle = getBridge().getPlugin("RazorpayNative");
        if (handle != null && handle.getInstance() instanceof RazorpayNativePlugin) {
            return (RazorpayNativePlugin) handle.getInstance();
        }
        return null;
    }

    @Override
    public void onPaymentSuccess(String razorpayPaymentId, PaymentData paymentData) {
        RazorpayNativePlugin plugin = getRazorpayNativePlugin();
        if (plugin != null) {
            plugin.dispatchPaymentSuccess(razorpayPaymentId, paymentData);
        }
    }

    @Override
    public void onPaymentError(int code, String response, PaymentData paymentData) {
        RazorpayNativePlugin plugin = getRazorpayNativePlugin();
        if (plugin != null) {
            plugin.dispatchPaymentError(code, response, paymentData);
        }
    }

    @Override
    public void onExternalWalletSelected(String walletName, PaymentData paymentData) {
        RazorpayNativePlugin plugin = getRazorpayNativePlugin();
        if (plugin != null) {
            plugin.dispatchExternalWallet(walletName, paymentData);
        }
    }
}
