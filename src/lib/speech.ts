const DUTCH = "nl";
const DEFAULT_RATE = 0.9;

export type SpeakOptions = {
  rate?: number;
  onEnd?: () => void;
};

let activeFinish: (() => void) | null = null;

export function speechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  const synth = window.speechSynthesis;
  const voices = synth.getVoices();
  if (voices.length > 0) return Promise.resolve(voices);
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(synth.getVoices()), 1000);
    synth.addEventListener(
      "voiceschanged",
      () => {
        clearTimeout(timer);
        resolve(synth.getVoices());
      },
      { once: true },
    );
  });
}

export async function hasDutchVoice(): Promise<boolean> {
  if (!speechSupported()) return false;
  return (await loadVoices()).some((v) => v.lang.toLowerCase().startsWith(DUTCH));
}

export async function speakDutch(text: string, options: SpeakOptions = {}): Promise<void> {
  if (!speechSupported()) throw new Error("speech-unsupported");
  const synth = window.speechSynthesis;
  const voices = await loadVoices();
  const voice = voices.find((v) => v.lang.toLowerCase().startsWith(DUTCH));
  if (!voice) throw new Error("no-dutch-voice");

  stopSpeaking();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.voice = voice;
  utterance.lang = voice.lang;
  utterance.rate = options.rate ?? DEFAULT_RATE;

  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    if (activeFinish === finish) activeFinish = null;
    options.onEnd?.();
  };
  activeFinish = finish;
  utterance.onend = finish;
  utterance.onerror = finish;

  synth.speak(utterance);
}

export function stopSpeaking(): void {
  const finish = activeFinish;
  activeFinish = null;
  finish?.();
  if (speechSupported()) window.speechSynthesis.cancel();
}
