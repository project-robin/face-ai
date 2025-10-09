import { useState, useRef } from 'react';
import { Upload, AlertCircle, Camera, Sparkles } from 'lucide-react';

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
    inputRef.current?.click();
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="mb-6 bg-blue-50 rounded-xl p-5 border border-blue-200">
        <div className="flex items-start gap-3">
          <Camera className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-gray-700">
            <p className="font-semibold text-gray-900 mb-2">Tips for best results:</p>
            <ul className="space-y-1.5 list-disc list-inside">
              <li>Face camera directly with neutral expression</li>
              <li>Include full head and neck in frame</li>
              <li>Use natural, even lighting from the front</li>
              <li>Stand 2 meters from camera at eye level</li>
              <li>Remove glasses and ensure face is clearly visible</li>
            </ul>
          </div>
        </div>
      </div>

      <div
        className={`relative border-2 border-dashed rounded-2xl transition-all cursor-pointer ${
          dragActive
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-300 bg-white hover:border-blue-400 hover:bg-gray-50'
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
            <div className="space-y-4">
              <div className="w-64 h-64 mx-auto rounded-xl overflow-hidden border-2 border-gray-200 shadow-lg">
                <img src={preview} alt="Preview" className="w-full h-full object-cover" />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex justify-center">
                <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center shadow-lg">
                  <Upload className="w-10 h-10 text-white" />
                </div>
              </div>

              <div>
                <p className="text-xl font-semibold text-gray-900 mb-2">
                  Drop your photo here or click to browse
                </p>
                <p className="text-sm text-gray-500">
                  Supports JPG, PNG, WEBP
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {selectedFile && !analyzing && (
        <div className="mt-6">
          <button
            onClick={onAnalyze}
            className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-semibold py-4 px-6 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 flex items-center justify-center gap-3"
          >
            <Sparkles className="w-5 h-5" />
            Analyze Face
          </button>
        </div>
      )}

      {error && (
        <div className="mt-4 bg-red-50 border border-red-200 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-red-900 mb-1">Upload Failed</p>
              <p className="text-sm text-red-700">{error}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
