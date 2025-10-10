import { useState, useRef } from 'react';
import { Upload, AlertCircle } from 'lucide-react';
import { validateImageFile, formatFileSize, FILE_UPLOAD_CONFIG } from '../utils/fileValidation';

interface ImageUploadProps {
  onImageReady: (file: File) => void;
  onAnalyze: () => void;
  analyzing: boolean;
}

export function ImageUpload({ onImageReady, onAnalyze, analyzing }: ImageUploadProps) {
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [validating, setValidating] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    setError(null);
    setWarning(null);
    setValidating(true);

    try {
      // Comprehensive validation
      const validation = await validateImageFile(file);

      if (!validation.valid) {
        setError(validation.error || 'Invalid file');
        setValidating(false);
        return;
      }

      // Show warnings if any
      if (validation.warnings && validation.warnings.length > 0) {
        setWarning(validation.warnings.join(' '));
      }

      // Load preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);

      setSelectedFile(file);
      onImageReady(file);
    } catch (err) {
      setError('Failed to process image. Please try again.');
      console.error('File validation error:', err);
    } finally {
      setValidating(false);
    }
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
                  Supports JPG, PNG, WEBP • Max {FILE_UPLOAD_CONFIG.MAX_FILE_SIZE_MB}MB
                </p>
                <p className="text-xs text-neutral-400">
                  Min {FILE_UPLOAD_CONFIG.MIN_DIMENSIONS.width}x{FILE_UPLOAD_CONFIG.MIN_DIMENSIONS.height}px recommended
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

      {validating && (
        <div className="mt-6 text-center">
          <div className="inline-flex items-center gap-2 text-neutral-600">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-neutral-600"></div>
            <span className="text-sm">Validating image...</span>
          </div>
        </div>
      )}

      {error && (
        <div className="mt-6 bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-red-900 text-sm mb-1">Upload Failed</p>
              <p className="text-sm text-red-700">{error}</p>
            </div>
          </div>
        </div>
      )}

      {warning && !error && (
        <div className="mt-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-yellow-900 text-sm mb-1">Notice</p>
              <p className="text-sm text-yellow-700">{warning}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
