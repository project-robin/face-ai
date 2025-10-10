import { useState, useRef } from 'react';
import { Upload, AlertCircle } from 'lucide-react';

interface ImageUploadProps {
  onImageReady: (file: File) => void;
  onAnalyze: () => void;
  analyzing: boolean;
}

export function ImageUpload({ onImageReady, onAnalyze, analyzing }: ImageUploadProps) {
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please upload an image file');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      setPreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);

    setError(null);
    setSelectedFile(file);
    onImageReady(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleClick = () => {
    // Reset the input value so selecting the same file fires onChange again
    if (inputRef.current) {
      inputRef.current.value = '';
    }
    inputRef.current?.click();
  };

  return (
    <div className="w-full max-w-2xl mx-auto relative">

      <div className={`relative border-2 border-dashed rounded-lg transition-all duration-300 cursor-pointer ${
          dragActive
            ? 'border-black bg-neutral-50'
            : 'border-neutral-300 bg-white hover:border-neutral-400 hover:bg-neutral-50'
        } ${analyzing ? 'pointer-events-none opacity-60' : ''}`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={handleClick}
      >
        
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          accept="image/*"
          onChange={handleChange}
          disabled={analyzing}
        />

        <div className="p-12 text-center">
          {preview ? (
            <div className="space-y-5">
              <div className="w-64 h-64 mx-auto rounded-lg overflow-hidden border border-neutral-200 shadow-sm bg-white">
                <img src={preview} alt="Preview" className="w-full h-full object-cover" />
              </div>
              <p className="text-sm font-normal text-black">Photo ready for analysis</p>
              <p className="text-xs text-neutral-500">Tip: ensure even lighting for best results</p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex justify-center">
                <div className="w-16 h-16 bg-neutral-100 rounded-lg flex items-center justify-center">
                  <Upload className="w-8 h-8 text-neutral-600" />
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-base font-normal text-black">
                  Drop your photo here or click to browse
                </p>
                <p className="text-sm text-neutral-500 font-normal">
                  Supports JPG, PNG, WEBP • Max 10MB
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {selectedFile && !analyzing && (
        <div className="mt-8">
          <button
            onClick={onAnalyze}
            className="w-full bg-black hover:bg-neutral-800 text-white font-normal py-4 px-6 rounded-lg transition-all duration-300 flex items-center justify-center gap-3 text-base shadow-sm"
          >
            <span>Begin Analysis</span>
            <span className="text-lg">→</span>
          </button>
        </div>
      )}

      {error && (
        <div className="mt-6 bg-error-50 border border-error-200 rounded-2xl p-5 shadow-soft">
          {/* Semantic emphasis with icon tint */}
          <div className="flex items-start gap-4">
            <div className="bg-error-100 p-2 rounded-xl">
              <AlertCircle className="w-5 h-5 text-error-600 flex-shrink-0" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-error-900 mb-1.5 text-base">Upload Failed</p>
              <p className="text-sm text-error-700 leading-relaxed">{error}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
