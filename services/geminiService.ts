
import { GoogleGenAI, LiveSession, LiveServerMessage, Modality, Blob } from '@google/genai';
import { encode, createPcmBlob } from '../utils/audio';

interface TranscriptionSessionParams {
  mediaElement: HTMLMediaElement;
  onTranscriptionUpdate: (text: string) => void;
  onError: (error: Error) => void;
  onClose: () => void;
}

export interface GeminiSession {
  close: () => void;
}

export const startTranscriptionSession = async ({
  mediaElement,
  onTranscriptionUpdate,
  onError,
  onClose,
}: TranscriptionSessionParams): Promise<GeminiSession> => {
  let inputAudioContext: AudioContext | null = null;
  let scriptProcessor: ScriptProcessorNode | null = null;
  let mediaStreamSource: MediaStreamAudioSourceNode | null = null;
  let session: LiveSession | null = null;

  const cleanup = () => {
    scriptProcessor?.disconnect();
    mediaStreamSource?.disconnect();
    inputAudioContext?.close().catch(console.error);
    scriptProcessor = null;
    mediaStreamSource = null;
    inputAudioContext = null;
    session = null;
    onClose();
  };

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const sessionPromise = ai.live.connect({
      model: 'gemini-2.5-flash-native-audio-preview-09-2025',
      config: {
        inputAudioTranscription: {},
        responseModalities: [Modality.AUDIO],
      },
      callbacks: {
        onopen: () => {
          try {
            // Fix: Cast mediaElement to `any` to access `captureStream` which may not be in default TS DOM types.
            const stream = (mediaElement as any).captureStream();
            // Fix: Cast `window` to `any` to access vendor-prefixed `webkitAudioContext` for broader browser compatibility.
            inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
            mediaStreamSource = inputAudioContext.createMediaStreamSource(stream);
            scriptProcessor = inputAudioContext.createScriptProcessor(4096, 1, 1);
            
            scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
              const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
              const pcmBlob = createPcmBlob(inputData);
              sessionPromise.then((s) => {
                s.sendRealtimeInput({ media: pcmBlob });
              }).catch(onError);
            };
            
            mediaStreamSource.connect(scriptProcessor);
            scriptProcessor.connect(inputAudioContext.destination);
          } catch (e) {
            onError(e as Error);
            cleanup();
          }
        },
        onmessage: (message: LiveServerMessage) => {
          if (message.serverContent?.inputTranscription) {
            const text = message.serverContent.inputTranscription.text;
            onTranscriptionUpdate(text);
          }
           if (message.serverContent?.turnComplete) {
            onTranscriptionUpdate('\n');
          }
        },
        onerror: (e: ErrorEvent) => {
          onError(new Error(e.message));
          cleanup();
        },
        onclose: (e: CloseEvent) => {
          cleanup();
        },
      },
    });

    session = await sessionPromise;

    return {
      close: () => {
        session?.close();
        cleanup();
      },
    };
  } catch (err) {
    onError(err as Error);
    throw err;
  }
};
