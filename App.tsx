
import React, { useState, useRef, useCallback, useEffect } from 'react';
import { startTranscriptionSession, GeminiSession } from './services/geminiService';
import { FileUploader } from './components/FileUploader';
import { Loader } from './components/Loader';
import { Icon } from './components/Icon';

const App: React.FC = () => {
  const [mediaSrc, setMediaSrc] = useState<string | null>(null);
  const [fileType, setFileType] = useState<'video' | 'audio' | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [transcription, setTranscription] = useState<string>('');
  const [isTranscribing, setIsTranscribing] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  
  const mediaRef = useRef<HTMLMediaElement>(null);
  const sessionRef = useRef<GeminiSession | null>(null);
  const transcriptionContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (transcriptionContainerRef.current) {
      transcriptionContainerRef.current.scrollTop = transcriptionContainerRef.current.scrollHeight;
    }
  }, [transcription]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && (file.type.startsWith('video/') || file.type.startsWith('audio/'))) {
      resetState();
      const url = URL.createObjectURL(file);
      setMediaSrc(url);
      setFileName(file.name);
      setFileType(file.type.startsWith('video/') ? 'video' : 'audio');
      setError('');
    } else {
      setError('Please select a valid video or audio file.');
    }
  };

  const resetState = () => {
    if (mediaSrc) {
      URL.revokeObjectURL(mediaSrc);
    }
    setMediaSrc(null);
    setFileType(null);
    setFileName('');
    setTranscription('');
    setIsTranscribing(false);
    setError('');
    sessionRef.current?.close();
    sessionRef.current = null;
  };

  const handleStartTranscription = useCallback(async () => {
    if (!mediaRef.current) {
      setError('Media element not found.');
      return;
    }

    setError('');
    setTranscription('');
    setIsTranscribing(true);

    try {
      const session = await startTranscriptionSession({
        mediaElement: mediaRef.current,
        onTranscriptionUpdate: (text) => {
          setTranscription(prev => prev + text);
        },
        onError: (err) => {
          setError(`An error occurred: ${err.message}`);
          setIsTranscribing(false);
        },
        onClose: () => {
          setIsTranscribing(false);
          if (mediaRef.current) {
            mediaRef.current.pause();
          }
        },
      });
      sessionRef.current = session;
      mediaRef.current.play();
    } catch (err) {
      const e = err as Error;
      setError(`Failed to start transcription session: ${e.message}`);
      setIsTranscribing(false);
    }
  }, []);

  const handleStopTranscription = useCallback(() => {
    sessionRef.current?.close();
  }, []);

  useEffect(() => {
    return () => {
      sessionRef.current?.close();
       if (mediaSrc) {
         URL.revokeObjectURL(mediaSrc);
       }
    };
  }, [mediaSrc]);

  return (
    <div className="min-h-screen bg-gray-900 text-gray-100 flex flex-col items-center p-4 sm:p-6 md:p-8 font-sans">
      <div className="w-full max-w-4xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-4xl sm:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-500">
            Media Transcriber AI
          </h1>
          <p className="text-gray-400 mt-2">Upload a video or audio file and get a real-time transcription using Gemini.</p>
        </header>

        <main className="bg-gray-800 rounded-2xl shadow-2xl p-6 sm:p-8 flex flex-col gap-8">
          {!mediaSrc && <FileUploader onFileChange={handleFileChange} />}
          
          {error && <div className="bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg text-center">{error}</div>}

          {mediaSrc && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="flex flex-col space-y-4">
                <div className="aspect-video w-full bg-black rounded-lg overflow-hidden ring-2 ring-gray-700">
                  {fileType === 'video' ? (
                    <video ref={mediaRef} src={mediaSrc} controls className="w-full h-full object-contain" />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-4">
                      <Icon name="music" className="w-24 h-24 text-gray-500 mb-4"/>
                      <audio ref={mediaRef} src={mediaSrc} controls className="w-full" />
                    </div>
                  )}
                </div>
                <div className="bg-gray-700/50 p-3 rounded-lg text-center">
                  <p className="text-sm text-gray-400">File:</p>
                  <p className="font-mono text-sm truncate">{fileName}</p>
                </div>
                <div className="flex space-x-4">
                  {!isTranscribing ? (
                    <button
                      onClick={handleStartTranscription}
                      disabled={isTranscribing}
                      className="w-full flex items-center justify-center bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white font-bold py-3 px-4 rounded-lg transition-all duration-300 transform hover:scale-105"
                    >
                      <Icon name="play" className="w-5 h-5 mr-2" />
                      Start Transcription
                    </button>
                  ) : (
                    <button
                      onClick={handleStopTranscription}
                      className="w-full flex items-center justify-center bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-4 rounded-lg transition-all duration-300 transform hover:scale-105"
                    >
                      <Icon name="stop" className="w-5 h-5 mr-2" />
                      Stop Transcription
                    </button>
                  )}
                   <button
                      onClick={resetState}
                      className="flex items-center justify-center bg-gray-600 hover:bg-gray-700 text-white font-bold py-3 px-4 rounded-lg transition-colors duration-300"
                    >
                      <Icon name="upload" className="w-5 h-5"/>
                    </button>
                </div>
              </div>

              <div className="flex flex-col bg-gray-900/50 rounded-lg p-4 ring-1 ring-gray-700 h-96 md:h-auto">
                <h2 className="text-lg font-semibold text-gray-300 mb-3 border-b border-gray-700 pb-2 flex items-center">
                  <Icon name="document" className="w-5 h-5 mr-2 text-blue-400" />
                  Transcription
                </h2>
                {isTranscribing && !transcription && (
                    <div className="flex flex-col items-center justify-center h-full text-gray-500">
                      <Loader />
                      <p className="mt-4">Listening to audio...</p>
                    </div>
                )}
                <div ref={transcriptionContainerRef} className="flex-grow overflow-y-auto pr-2 text-gray-300 leading-relaxed whitespace-pre-wrap">
                  {transcription || (!isTranscribing && <p className="text-gray-500 text-center pt-16">Transcription will appear here.</p>)}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default App;
