package com.jarvis.assistant;

import android.os.Bundle;

import androidx.activity.EdgeToEdge;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(WhatsAppControlPlugin.class);
        registerPlugin(JarvisTTSPlugin.class);
        registerPlugin(YashAppLauncherPlugin.class);
        registerPlugin(JarvisDeviceControlPlugin.class);
        registerPlugin(JarvisInstagramControlPlugin.class);

        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
