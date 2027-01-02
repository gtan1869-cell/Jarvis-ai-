package com.jarvis.assistant;

import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.JSObject;
import android.text.TextUtils;
import android.provider.Settings;

@CapacitorPlugin(name = "YashAppLauncher")
public class YashAppLauncherPlugin extends Plugin {

    private String packageFor(String app) {
        switch (app) {
            case "whatsapp": return "com.whatsapp";
            case "whatsapp business": return "com.whatsapp.w4b";
            case "youtube": return "com.google.android.youtube";
            case "youtube music": return "com.google.android.apps.youtube.music";
            case "instagram": return "com.instagram.android";
            case "chrome": return "com.android.chrome";
            case "facebook": return "com.facebook.katana";
            case "facebook lite": return "com.facebook.lite";
            case "telegram": return "org.telegram.messenger";
            case "telegram x": return "org.thunderdog.challegram";
            default: return null;
        }
    }

    @PluginMethod
    public void open(PluginCall call) {
        String app = call.getString("app", "").toLowerCase().trim();
        String pkg = packageFor(app);

        if (pkg == null) {
            call.reject("YASH App Launcher: App supported nahi hai.");
            return;
        }

        try {
            PackageManager pm = getContext().getPackageManager();
            Intent intent = pm.getLaunchIntentForPackage(pkg);

            if (intent == null) {
                call.reject(app + " installed nahi hai.");
                return;
            }

            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("App open nahi hua: " + e.getMessage());
        }
    }

    @PluginMethod
    public void searchYoutube(PluginCall call) {
        String query = call.getString("query", "").trim();

        if (query.isEmpty()) {
            call.reject("YouTube search text missing.");
            return;
        }

        try {
            Intent intent = new Intent(
                Intent.ACTION_VIEW,
                Uri.parse("https://www.youtube.com/results?search_query="
                    + Uri.encode(query))
            );

            intent.setPackage("com.google.android.youtube");

            if (intent.resolveActivity(getContext().getPackageManager()) == null) {
                intent.setPackage(null);
            }

            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("YouTube search open nahi hua: " + e.getMessage());
        }
    }


    // Unified Instagram controls inside YASH App Launcher.

    @PluginMethod
    public void getStatus(PluginCall call) {
        String services = Settings.Secure.getString(
            getContext().getContentResolver(),
            Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
        );

        String expected = getContext().getPackageName()
            + "/"
            + JarvisInstagramAccessibilityService.class.getName();

        boolean enabled = services != null &&
            services.toLowerCase().contains(expected.toLowerCase());

        JSObject result = new JSObject();
        result.put("enabled", enabled);
        result.put("connected",
            JarvisInstagramAccessibilityService.isConnected());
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
            call.reject("Could not open Accessibility Settings", e);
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
