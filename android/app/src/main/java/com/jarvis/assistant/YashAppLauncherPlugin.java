package com.jarvis.assistant;

import android.content.Intent;
import android.content.pm.PackageManager;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "YashAppLauncher")
public class YashAppLauncherPlugin extends Plugin {

    @PluginMethod
    public void open(PluginCall call) {
        String app = call.getString("app", "").toLowerCase().trim();

        String pkg;
        switch (app) {
            case "whatsapp": pkg = "com.whatsapp"; break;
            case "youtube": pkg = "com.google.android.youtube"; break;
            case "instagram": pkg = "com.instagram.android"; break;
            case "chrome": pkg = "com.android.chrome"; break;
            default:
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

            getActivity().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("App open nahi hua: " + e.getMessage());
        }
    }
}
