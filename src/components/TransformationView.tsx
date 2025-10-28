import { useState } from 'react';

interface TransformationData {
  original_image: string;
  generated_image: string;
  applied_improvements: string[];
  generation_prompt?: string;
  model_version?: string;
}

interface TransformationViewProps {
  beforeImage?: string;
  afterImage?: string;
  appliedImprovements?: string[];
  transformationData?: TransformationData;
  onDownload?: () => void;
  onRegenerate?: () => void;
  onClose?: () => void;
}

export function TransformationView({
  beforeImage: legacyBeforeImage,
  afterImage: legacyAfterImage,
  appliedImprovements: legacyAppliedImprovements,
  transformationData,
  onDownload,
  onRegenerate,
  onClose
}: TransformationViewProps) {
  const beforeImage = transformationData?.original_image || legacyBeforeImage || '';
  const afterImage = transformationData?.generated_image || legacyAfterImage || '';
  const appliedImprovements = transformationData?.applied_improvements || legacyAppliedImprovements || [];
  const [sliderPosition, setSliderPosition] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  
  const formatImageSrc = (base64: string) => {
    if (!base64) return '';
    return base64.startsWith('data:') ? base64 : `data:image/jpeg;base64,${base64}`;
  };
  
  if (!beforeImage || !afterImage) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-8 text-center">
          <p className="text-red-700 font-semibold mb-2">Transformation data not available</p>
          <p className="text-sm text-red-600 mb-4">The transformation images could not be loaded.</p>
          {onClose && (
            <button 
              onClick={onClose}
              className="px-6 py-2 bg-black text-white rounded-lg hover:bg-neutral-800 transition-colors"
            >
              Go Back
            </button>
          )}
        </div>
      </div>
    );
  }
  
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPosition(percentage);
  };
  
  const handleMouseDown = () => setIsDragging(true);
  const handleMouseUp = () => setIsDragging(false);
  
  const downloadComparison = () => {
    // Create canvas and combine images
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const img1 = new Image();
    const img2 = new Image();
    
    img1.src = formatImageSrc(beforeImage);
    img2.src = formatImageSrc(afterImage);
    
    Promise.all([
      new Promise((res) => { img1.onload = res; }),
      new Promise((res) => { img2.onload = res; })
    ]).then(() => {
      canvas.width = img1.width * 2;
      canvas.height = img1.height;
      
      ctx.drawImage(img1, 0, 0);
      ctx.drawImage(img2, img1.width, 0);
      
      // Add labels
      ctx.font = '30px Arial';
      ctx.fillStyle = 'white';
      ctx.strokeStyle = 'black';
      ctx.lineWidth = 3;
      
      ctx.strokeText('BEFORE', 20, 50);
      ctx.fillText('BEFORE', 20, 50);
      
      ctx.strokeText('AFTER', img1.width + 20, 50);
      ctx.fillText('AFTER', img1.width + 20, 50);
      
      // Download
      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'transformation-comparison.jpg';
          a.click();
          URL.revokeObjectURL(url);
        }
      }, 'image/jpeg', 0.95);
    });
    
    if (onDownload) onDownload();
  };
  
  return (
    <div className="transformation-container max-w-4xl mx-auto p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-2xl font-bold">✨ Your Transformation Preview</h3>
        {onClose && (
          <button 
            onClick={onClose}
            className="px-4 py-2 text-sm text-neutral-600 hover:text-black transition-colors"
          >
            ✕ Close
          </button>
        )}
      </div>
      
      {/* Before/After Slider */}
      <div 
        className="relative w-full aspect-square rounded-2xl overflow-hidden cursor-ew-resize select-none"
        onMouseMove={handleMouseMove}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        {/* After Image (Full) */}
        <img 
          src={formatImageSrc(afterImage)}
          alt="After Transformation"
          className="absolute inset-0 w-full h-full object-cover"
          draggable={false}
        />
        
        {/* Before Image (Clipped) */}
        <div 
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - sliderPosition}% 0 0)` }}
        >
          <img 
            src={formatImageSrc(beforeImage)}
            alt="Before Transformation"
            className="w-full h-full object-cover"
            draggable={false}
          />
        </div>
        
        {/* Slider Line */}
        <div 
          className="absolute top-0 bottom-0 w-1 bg-white shadow-lg"
          style={{ left: `${sliderPosition}%` }}
        >
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 bg-white rounded-full shadow-lg flex items-center justify-center">
            <svg className="w-4 h-4 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
            </svg>
          </div>
        </div>
        
        {/* Labels */}
        <div className="absolute top-4 left-4 bg-black/50 text-white px-3 py-1 rounded-full text-sm">
          BEFORE
        </div>
        <div className="absolute top-4 right-4 bg-black/50 text-white px-3 py-1 rounded-full text-sm">
          AFTER
        </div>
      </div>
      
      {/* Applied Improvements */}
      <div className="mt-6 bg-blue-50 rounded-xl p-4">
        <h4 className="font-semibold mb-3">✓ Applied Enhancements:</h4>
        <div className="flex flex-wrap gap-2">
          {appliedImprovements.map((improvement, idx) => (
            <span key={idx} className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
              {improvement}
            </span>
          ))}
        </div>
      </div>
      
      {/* Actions */}
      <div className="mt-6 flex gap-4">
        <button 
          onClick={downloadComparison}
          className="flex-1 px-6 py-3 bg-primary-600 text-white rounded-xl font-semibold shadow-lg hover:bg-primary-700 transition-colors"
        >
          💾 Download Comparison
        </button>
        
        {onRegenerate && (
          <button 
            onClick={onRegenerate}
            className="px-6 py-3 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition-colors"
          >
            🔄 Try Different Edits
          </button>
        )}
      </div>
      
      <p className="mt-4 text-sm text-gray-500 text-center">
        This is an AI-generated preview showing potential improvements. Results may vary with actual changes.
      </p>
    </div>
  );
}
