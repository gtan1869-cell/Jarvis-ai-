package com.jarvis.assistant;

import android.content.Intent;
import android.provider.Settings;
import android.text.TextUtils;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.JSObject;

@CapacitorPlugin(name = "JarvisInstagramControl")
public class JarvisInstagramControlPlugin extends Plugin {

    @PluginMethod
    public void getStatus(PluginCall call) {
        boolean enabled = false;
        String services = Settings.Secure.getString(
            getContext().getContentResolver(),
            Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
        );

        if (services != null) {
            String expected = getContext().getPackageName()
                + "/"
                + JarvisInstagramAccessibilityService.class.getName();

            enabled = services.toLowerCase().contains(expected.toLowerCase());
        }

        JSObject result = new JSObject();
        result.put("enabled", enabled);
        result.put("connected", JarvisInstagramAccessibilityService.isConnected());
        call.resolve(result);
    }

    @PluginMethod
    public void openAccessibilitySettings(PluginCall call) {
        try {
            Intent intent = new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("Could not open Android Accessibility Settings", e);
        }
    }

    @PluginMethod
    public void clickNavigation(PluginCall call) {
        String label = call.getString("label", "");
        if (TextUtils.isEmpty(label)) {
            call.reject("Navigation label is required");
            return;
        }

        boolean clicked =
            JarvisInstagramAccessibilityService.clickSafeNavigation(label);

        JSObject result = new JSObject();
        result.put("clicked", clicked);
        call.resolve(result);
    }
}
