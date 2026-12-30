import { SpeechRecognition } from '@capgo/capacitor-speech-recognition';

let resultListener = null;
let errorListener = null;
let silenceTimer = null;
let latestText = "";
let listening = false;
let finishing = false;
let onTextCallback = null;
let onErrorCallback = null;

function getTranscript(event) {
  const matches = Array.isArray(event?.matches) ? event.matches : [];
  const matchText = typeof matches[0] === "string" ? matches[0].trim() : "";

  const accumulatedText =
    typeof event?.accumulatedText === "string"
      ? event.accumulatedText.trim()
      : "";

  const accumulated =
    typeof event?.accumulated === "string"
      ? event.accumulated.trim()
      : "";

  // Plugin's accumulatedText already includes the current final result.
  if (accumulatedText) return accumulatedText;

  // accumulated contains earlier segments; matches contains the current segment.
  if (accumulated && matchText) {
    if (matchText === accumulated || accumulated.endsWith(matchText)) {
      return accumulated;
    }
    return accumulated + " " + matchText;
  }

  return matchText || accumulated;
}

async function removeListeners() {
  try {
    if (resultListener) await resultListener.remove();
  } catch (_) {}

  try {
    if (errorListener) await errorListener.remove();
  } catch (_) {}

  resultListener = null;
  errorListener = null;
}

async function finishRecognition() {
  if (!listening || finishing) return;

  finishing = true;
  clearTimeout(silenceTimer);

  try {
    await SpeechRecognition.stop();
  } catch (_) {}

  // Read the plugin's last result after stopping recognition.
  try {
    const lastResult = await SpeechRecognition.getLastPartialResult();
    if (lastResult?.available && typeof lastResult.text === "string") {
      const finalText = lastResult.text.trim();
      if (finalText) latestText = finalText;
    }
  } catch (_) {}

  const text = latestText.trim();

  listening = false;
  finishing = false;
  latestText = "";

  await removeListeners();

  if (text && onTextCallback) {
    onTextCallback(text);
  } else if (!text && onErrorCallback) {
    onErrorCallback("Awaaz mili, lekin words recognize nahi hue. Dobara boliye.");
  }
}

window.JarvisNativeSpeech = {
  async start(onText, onError) {
    await this.stop();

    onTextCallback = onText;
    onErrorCallback = onError;
    latestText = "";
    finishing = false;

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

          if (!transcript) return;

          latestText = transcript;

          clearTimeout(silenceTimer);
          silenceTimer = setTimeout(finishRecognition, 1800);
        }
      );

      errorListener = await SpeechRecognition.addListener(
        "error",
        event => {
          if (!listening) return;

          listening = false;
          finishing = false;
          clearTimeout(silenceTimer);

          const message =
            event.message || event.code || "Voice recognition error";

          removeListeners();

          if (onErrorCallback) onErrorCallback(message);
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
      clearTimeout(silenceTimer);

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

    clearTimeout(silenceTimer);
    latestText = "";

    try {
      await SpeechRecognition.stop();
    } catch (_) {}

    await removeListeners();
  }
};
