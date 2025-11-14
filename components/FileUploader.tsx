
import React, { useRef } from 'react';
import { Icon } from './Icon';

interface FileUploaderProps {
  onFileChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}

export const FileUploader: React.FC<FileUploaderProps> = ({ onFileChange }) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleClick = () => {
    inputRef.current?.click();
  };

  return (
    <div
      onClick={handleClick}
      className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed border-gray-600 rounded-lg cursor-pointer bg-gray-700/50 hover:bg-gray-700/80 transition-colors duration-300"
    >
      <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center">
        <Icon name="uploadCloud" className="w-12 h-12 mb-4 text-gray-400"/>
        <p className="mb-2 text-lg text-gray-300">
          <span className="font-semibold">Click to upload</span> or drag and drop
        </p>
        <p className="text-sm text-gray-500">Video (MP4, MOV) or Audio (MP3, WAV)</p>
      </div>
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        onChange={onFileChange}
        accept="video/*,audio/*"
      />
    </div>
  );
};
