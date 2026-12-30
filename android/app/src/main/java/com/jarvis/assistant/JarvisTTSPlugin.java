package com.jarvis.assistant;

import android.speech.tts.TextToSpeech;
import java.util.Locale;

import com.getcapacitor.*;
import com.getcapacitor.annotation.*;

@CapacitorPlugin(name = "JarvisTTS")
public class JarvisTTSPlugin extends Plugin {

    private TextToSpeech tts;
    private boolean ready = false;
    private PluginCall pendingCall;
    private String pendingText;
    private float pendingRate = 1.0f;

    @Override
    public void load() {
        tts = new TextToSpeech(getContext(), status -> {
            ready = status == TextToSpeech.SUCCESS;

            if (pendingCall != null) {
                PluginCall call = pendingCall;
                String text = pendingText;
                float rate = pendingRate;

                pendingCall = null;
                pendingText = null;

                if (ready) {
                    performSpeak(call, text, rate);
                } else {
                    call.reject("Android Text-to-Speech initialization failed.");
                }
            }
        });
    }

    @PluginMethod
    public void speak(PluginCall call) {
        String text = call.getString("text", "");
        float rate = call.getDouble("rate", 1.0).floatValue();

        if (text.trim().isEmpty()) {
            call.reject("Speech text is empty.");
            return;
        }

        rate = Math.max(0.5f, Math.min(2.0f, rate));

        if (!ready) {
            if (pendingCall != null) {
                pendingCall.reject("Speech request replaced.");
            }

            pendingCall = call;
            pendingText = text;
            pendingRate = rate;
            return;
        }

        performSpeak(call, text, rate);
    }

    private void performSpeak(PluginCall call, String text, float rate) {
        int language = tts.setLanguage(new Locale("hi", "IN"));

        if (language == TextToSpeech.LANG_MISSING_DATA ||
            language == TextToSpeech.LANG_NOT_SUPPORTED) {
            call.reject("Hindi voice data is not installed on this device.");
            return;
        }

        tts.setSpeechRate(rate);
        tts.setPitch(1.0f);

        int result = tts.speak(
            text,
            TextToSpeech.QUEUE_FLUSH,
            null,
            "JARVIS_TTS"
        );

        if (result == TextToSpeech.ERROR) {
            call.reject("Android could not start speech.");
        } else {
            JSObject response = new JSObject();
            response.put("started", true);
            call.resolve(response);
        }
    }

    @PluginMethod
    public void stop(PluginCall call) {
        if (tts != null) {
            tts.stop();
        }

        if (pendingCall != null) {
            pendingCall.reject("Speech cancelled.");
            pendingCall = null;
            pendingText = null;
        }

        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        if (tts != null) {
            tts.stop();
            tts.shutdown();
            tts = null;
        }
        super.handleOnDestroy();
    }
}
