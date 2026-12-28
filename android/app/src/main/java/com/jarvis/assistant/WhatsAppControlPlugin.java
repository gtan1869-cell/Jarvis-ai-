package com.jarvis.assistant;

import android.content.*;
import android.net.Uri;
import android.provider.Settings;
import android.app.Activity;
import android.content.ComponentName;
import androidx.core.content.ContextCompat;

import com.getcapacitor.*;
import com.getcapacitor.annotation.*;

@CapacitorPlugin(name = "WhatsAppControl")
public class WhatsAppControlPlugin extends Plugin {

    private BroadcastReceiver receiver;

    @Override
    public void load() {
        receiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                JSObject data = new JSObject();
                data.put("title", intent.getStringExtra("title"));
                data.put("text", intent.getStringExtra("text"));
                notifyListeners("whatsappNotification", data);
            }
        };

        IntentFilter filter = new IntentFilter(
            "com.jarvis.assistant.WHATSAPP_NOTIFICATION"
        );

        ContextCompat.registerReceiver(
            getContext(),
            receiver,
            filter,
            ContextCompat.RECEIVER_NOT_EXPORTED
        );
    }

    @PluginMethod
    public void openNotificationSettings(PluginCall call) {
        try {
            Intent intent = new Intent(
                Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS
            );
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("Cannot open notification settings", e);
        }
    }

    @PluginMethod
    public void notificationAccessEnabled(PluginCall call) {
        String enabled = Settings.Secure.getString(
            getContext().getContentResolver(),
            "enabled_notification_listeners"
        );

        ComponentName component = new ComponentName(
            getContext(),
            WhatsAppNotificationListener.class
        );

        JSObject result = new JSObject();
        result.put("enabled",
            enabled != null &&
            enabled.contains(component.flattenToString())
        );
        call.resolve(result);
    }

    @PluginMethod
    public void openWhatsApp(PluginCall call) {
        try {
            Intent intent = getContext().getPackageManager()
                .getLaunchIntentForPackage("com.whatsapp");

            if (intent == null) {
                call.reject("WhatsApp is not installed");
                return;
            }

            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("Cannot open WhatsApp", e);
        }
    }

    @PluginMethod
    public void sendWhatsAppMessage(PluginCall call) {
        String phone = call.getString("phone");
        String message = call.getString("message");

        if (phone == null || message == null ||
            phone.trim().isEmpty() || message.trim().isEmpty()) {
            call.reject("Phone number and message are required");
            return;
        }

        String number = phone.replaceAll("[^0-9]", "");

        if (number.length() < 8 || number.length() > 15) {
            call.reject("Invalid phone number");
            return;
        }

        try {
            Intent intent = new Intent(
                Intent.ACTION_VIEW,
                Uri.parse("https://wa.me/" + number +
                    "?text=" + Uri.encode(message))
            );
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("Unable to open WhatsApp chat", e);
        }
    }

    @Override
    protected void handleOnDestroy() {
        if (receiver != null) {
            try {
                getContext().unregisterReceiver(receiver);
            } catch (Exception ignored) {}
        }
        super.handleOnDestroy();
    }
}
