package com.jarvis.assistant;

import android.content.Intent;
import android.provider.AlarmClock;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "JarvisDeviceControl")
public class JarvisDeviceControlPlugin extends Plugin {

    @PluginMethod
    public void setAlarm(PluginCall call) {
        int hour = call.getInt("hour", -1);
        int minute = call.getInt("minute", 0);

        if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
            call.reject("Invalid alarm time.");
            return;
        }

        try {
            Intent intent = new Intent(AlarmClock.ACTION_SET_ALARM);
            intent.putExtra(AlarmClock.EXTRA_HOUR, hour);
            intent.putExtra(AlarmClock.EXTRA_MINUTES, minute);
            intent.putExtra(AlarmClock.EXTRA_MESSAGE, "JARVIS Alarm");
            intent.putExtra(AlarmClock.EXTRA_SKIP_UI, true);
            getActivity().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("Alarm request failed: " + e.getMessage());
        }
    }

    @PluginMethod
    public void setTimer(PluginCall call) {
        int seconds = call.getInt("seconds", 0);

        if (seconds < 1 || seconds > 86400) {
            call.reject("Timer must be between 1 second and 24 hours.");
            return;
        }

        try {
            Intent intent = new Intent(AlarmClock.ACTION_SET_TIMER);
            intent.putExtra(AlarmClock.EXTRA_LENGTH, seconds);
            intent.putExtra(AlarmClock.EXTRA_MESSAGE, "JARVIS Timer");
            intent.putExtra(AlarmClock.EXTRA_SKIP_UI, true);
            getActivity().startActivity(intent);
            call.resolve();
        } catch (Exception e) {
            call.reject("Timer request failed: " + e.getMessage());
        }
    }
}
