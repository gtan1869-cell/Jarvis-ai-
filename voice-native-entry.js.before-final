import { SpeechRecognition } from '@capgo/capacitor-speech-recognition';

let resultListener = null;
let errorListener = null;

window.JarvisNativeSpeech = {
  async start(onText, onError) {
    try {
      const availability = await SpeechRecognition.available();

      if (!availability.available) {
        throw new Error("Device speech recognition service available nahi hai.");
      }

      const permission = await SpeechRecognition.requestPermissions();

      if (permission.speechRecognition !== "granted") {
        throw new Error("Microphone permission denied.");
      }

      if (resultListener) await resultListener.remove();
      if (errorListener) await errorListener.remove();

      resultListener = await SpeechRecognition.addListener(
        "partialResults",
        event => {
          const transcript =
            event.accumulatedText ||
            event.matches?.[0] ||
            event.accumulated ||
            "";

          if (transcript.trim()) onText(transcript.trim());
        }
      );

      errorListener = await SpeechRecognition.addListener(
        "error",
        event => onError(event.message || event.code || "Voice recognition error")
      );

      await SpeechRecognition.start({
        language: "hi-IN",
        maxResults: 1,
        partialResults: true,
        popup: false
      });

      return true;
    } catch (error) {
      onError(error.message || "Microphone start nahi hua.");
      return false;
    }
  },

  async stop() {
    try {
      await SpeechRecognition.stop();
    } catch (_) {}
  }
};
