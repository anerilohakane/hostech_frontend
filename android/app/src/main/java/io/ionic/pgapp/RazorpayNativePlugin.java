package io.ionic.pgapp;

import android.app.Activity;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.razorpay.Checkout;
import com.razorpay.PaymentData;
import org.json.JSONObject;

@CapacitorPlugin(name = "RazorpayNative")
public class RazorpayNativePlugin extends Plugin {
    private PluginCall pendingCall;

    @Override
    public void load() {
        super.load();
        if (getContext() != null) {
            Checkout.preload(getContext().getApplicationContext());
        }
    }

    @PluginMethod
    public void open(PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("Android activity unavailable.", "ACTIVITY_UNAVAILABLE");
            return;
        }

        String key = call.getString("key");
        if (key == null || key.trim().isEmpty()) {
            call.reject("Razorpay key is required.", "INVALID_OPTIONS");
            return;
        }

        if (pendingCall != null) {
            pendingCall.reject("Another Razorpay checkout session is already in progress.", "CONCURRENT_CHECKOUT");
            pendingCall = null;
        }
        pendingCall = call;

        final JSObject rawOptions = call.getData();

        activity.runOnUiThread(() -> {
            try {
                Checkout checkout = new Checkout();
                checkout.setKeyID(key.trim());

                JSONObject options = new JSONObject(rawOptions.toString());
                options.remove("key");
                checkout.open(activity, options);
            } catch (Exception ex) {
                PluginCall failedCall = pendingCall;
                pendingCall = null;
                if (failedCall != null) {
                    failedCall.reject(
                        ex.getMessage() != null ? ex.getMessage() : "Unable to launch Razorpay native checkout.",
                        "CHECKOUT_LAUNCH_FAILED"
                    );
                }
            }
        });
    }

    public void dispatchPaymentSuccess(String razorpayPaymentId, PaymentData paymentData) {
        PluginCall call = pendingCall;
        pendingCall = null;
        if (call == null) {
            return;
        }

        JSObject result = new JSObject();
        String paymentId = paymentData != null && paymentData.getPaymentId() != null
            ? paymentData.getPaymentId()
            : razorpayPaymentId;
        result.put("razorpay_payment_id", paymentId != null ? paymentId : "");
        result.put("razorpay_order_id", paymentData != null && paymentData.getOrderId() != null ? paymentData.getOrderId() : "");
        result.put("razorpay_signature", paymentData != null && paymentData.getSignature() != null ? paymentData.getSignature() : "");
        call.resolve(result);
    }

    public void dispatchPaymentError(int code, String response, PaymentData paymentData) {
        PluginCall call = pendingCall;
        pendingCall = null;
        if (call == null) {
            return;
        }

        String description = parseErrorDescription(code, response);
        JSObject data = new JSObject();
        data.put("code", code);
        data.put("cancelled", code == Checkout.PAYMENT_CANCELED);
        data.put("description", description);
        if (paymentData != null && paymentData.getOrderId() != null) {
            data.put("order_id", paymentData.getOrderId());
        }
        if (paymentData != null && paymentData.getPaymentId() != null) {
            data.put("payment_id", paymentData.getPaymentId());
        }

        String errorCode = code == Checkout.PAYMENT_CANCELED ? "PAYMENT_CANCELLED" : "PAYMENT_FAILED";
        call.reject(description, errorCode, data);
    }

    public void dispatchExternalWallet(String walletName, PaymentData paymentData) {
        PluginCall call = pendingCall;
        pendingCall = null;
        if (call == null) {
            return;
        }
        String label = walletName != null && !walletName.trim().isEmpty() ? walletName : "external wallet";
        call.reject("Payment redirected to " + label + ".", "EXTERNAL_WALLET");
    }

    private String parseErrorDescription(int code, String response) {
        if (code == Checkout.PAYMENT_CANCELED && (response == null || response.trim().isEmpty())) {
            return "Payment checkout was cancelled.";
        }
        if (response != null && !response.trim().isEmpty()) {
            try {
                JSONObject json = new JSONObject(response);
                if (json.has("error")) {
                    JSONObject errObj = json.getJSONObject("error");
                    String desc = errObj.optString("description", "");
                    if (!desc.isEmpty()) return desc;
                    String reason = errObj.optString("reason", "");
                    if (!reason.isEmpty()) return reason;
                }
                String desc = json.optString("description", "");
                if (!desc.isEmpty()) return desc;
            } catch (Exception ignored) {
                // response can be plain text
            }
            return response;
        }
        return "Payment failed at Razorpay gateway.";
    }
}
