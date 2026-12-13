type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  abort(): void;
};

type RecognitionCtor = new () => Recognition;

let current: Recognition | null = null;

function getCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function recognitionSupported(): boolean {
  return getCtor() !== null;
}

export function stopListening(): void {
  current?.abort();
  current = null;
}

export function listenDutch(): Promise<string> {
  const Ctor = getCtor();
  if (!Ctor) return Promise.reject(new Error("unsupported"));
  stopListening();

  const recognition = new Ctor();
  current = recognition;
  recognition.lang = "nl-NL";
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  return new Promise((resolve, reject) => {
    let heard = "";
    let failed = false;
    recognition.onresult = (e) => {
      heard = e.results[0][0].transcript;
    };
    recognition.onerror = (e) => {
      if (e.error === "no-speech" || e.error === "aborted") return;
      failed = true;
      reject(new Error(e.error));
    };
    recognition.onend = () => {
      if (current === recognition) current = null;
      if (!failed) resolve(heard.trim());
    };
    try {
      recognition.start();
    } catch {
      current = null;
      reject(new Error("unsupported"));
    }
  });
}
