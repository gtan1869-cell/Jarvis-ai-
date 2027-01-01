import { registerPlugin as registerCapacitorPlugin } from '@capacitor/core';
import { SpeechRecognition } from '@capgo/capacitor-speech-recognition';

let resultListener = null;
let errorListener = null;
let stateListener = null;

let latestText = "";
let listening = false;
let finishing = false;
let onTextCallback = null;
let onErrorCallback = null;

function getTranscript(event) {
  const matches = Array.isArray(event?.matches) ? event.matches : [];
  const matchText =
    typeof matches[0] === "string" ? matches[0].trim() : "";

  const accumulatedText =
    typeof event?.accumulatedText === "string"
      ? event.accumulatedText.trim()
      : "";

  const accumulated =
    typeof event?.accumulated === "string"
      ? event.accumulated.trim()
      : "";

  if (accumulatedText) return accumulatedText;

  if (accumulated && matchText) {
    if (matchText === accumulated || accumulated.endsWith(matchText)) {
      return accumulated;
    }
    return accumulated + " " + matchText;
  }

  return matchText || accumulated;
}

async function removeListeners() {
  for (const listener of [resultListener, errorListener, stateListener]) {
    try {
      if (listener) await listener.remove();
    } catch (_) {}
  }

  resultListener = null;
  errorListener = null;
  stateListener = null;
}

async function finishRecognition() {
  if (!listening || finishing) return;

  finishing = true;
  listening = false;

  const text = latestText.trim();
  latestText = "";

  await removeListeners();

  finishing = false;

  if (text && onTextCallback) {
    onTextCallback(text);
  } else if (onErrorCallback) {
    onErrorCallback(
      "Awaaz mili, lekin words recognize nahi hue. Dobara boliye."
    );
  }
}

window.JarvisNativeSpeech = {
  async start(onText, onError) {
    await this.stop();

    onTextCallback = onText;
    onErrorCallback = onError;
    latestText = "";

    try {
      const availability = await SpeechRecognition.available();

      if (!availability.available) {
        throw new Error("Device speech recognition service available nahi hai.");
      }

      const permission = await SpeechRecognition.requestPermissions();

      if (permission.speechRecognition !== "granted") {
        throw new Error("Microphone permission denied.");
      }

      resultListener = await SpeechRecognition.addListener(
        "partialResults",
        event => {
          if (!listening || finishing) return;

          const transcript = getTranscript(event);
          if (transcript) latestText = transcript;
        }
      );

      errorListener = await SpeechRecognition.addListener(
        "error",
        event => {
          if (!listening || finishing) return;

          listening = false;
          finishing = true;

          const message =
            event.message || event.code || "Voice recognition error";

          latestText = "";

          removeListeners().then(() => {
            finishing = false;
            if (onErrorCallback) onErrorCallback(message);
          });
        }
      );

      stateListener = await SpeechRecognition.addListener(
        "listeningState",
        event => {
          if (
            event.state === "stopped" ||
            event.status === "stopped"
          ) {
            finishRecognition();
          }
        }
      );

      listening = true;

      await SpeechRecognition.start({
        language: "hi-IN",
        maxResults: 1,
        partialResults: true,
        popup: false
      });

      return true;

    } catch (error) {
      listening = false;
      finishing = false;
      latestText = "";

      await removeListeners();

      if (onErrorCallback) {
        onErrorCallback(error.message || "Microphone start nahi hua.");
      }

      return false;
    }
  },

  async stop() {
    listening = false;
    finishing = false;
    latestText = "";

    try {
      await SpeechRecognition.stop();
    } catch (_) {}

    await removeListeners();
  }
};

const YashNativeLauncher = registerCapacitorPlugin('YashAppLauncher');

window.YashAppLauncher = {
  open: (value) => {
    const app = typeof value === "string" ? value : value?.app;
    if (!app) return Promise.reject(new Error("App name missing."));
    return YashNativeLauncher.open({ app });
  },

  searchYoutube: (value) => {
    const query = typeof value === "string" ? value : value?.query;
    if (!query) return Promise.reject(new Error("YouTube search text missing."));
    return YashNativeLauncher.searchYoutube({ query });
  }
};
