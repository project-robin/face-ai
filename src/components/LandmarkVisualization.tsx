import { useEffect, useRef, useState } from 'react';
import { X, Eye, EyeOff } from 'lucide-react';

interface LandmarkVisualizationProps {
  imageUrl: string;
  landmarks?: number[][];
  faceShape?: string;
  onClose?: () => void;
}

export function LandmarkVisualization({
  imageUrl,
  landmarks,
  faceShape,
  onClose
}: LandmarkVisualizationProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const [showLandmarks, setShowLandmarks] = useState(true);
  const [showConnections, setShowConnections] = useState(true);
  const [showLabels, setShowLabels] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    if (!imageUrl || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = imageUrl;

    img.onload = () => {
      // Set canvas size to match image
      canvas.width = img.width;
      canvas.height = img.height;

      // Draw image
      ctx.drawImage(img, 0, 0);

      if (landmarks && landmarks.length > 0) {
        drawLandmarks(ctx, landmarks, img.width, img.height);
      }

      setIsLoaded(true);
    };

    img.onerror = () => {
      console.error('[LandmarkViz] Failed to load image');
    };

    imageRef.current = img;
  }, [imageUrl, landmarks, showLandmarks, showConnections, showLabels]);

  const drawLandmarks = (
    ctx: CanvasRenderingContext2D,
    landmarks: number[][],
    width: number,
    height: number
  ) => {
    if (!showLandmarks && !showConnections) return;

    // Key landmark indices for face mesh connections
    const connections = {
      // Face contour
      faceContour: [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109],
      
      // Eyes
      leftEye: [33, 7, 163, 144, 145, 153, 154, 155, 133],
      rightEye: [362, 382, 381, 380, 374, 373, 390, 249, 263],
      
      // Eyebrows
      leftEyebrow: [46, 53, 52, 65, 55],
      rightEyebrow: [276, 283, 282, 295, 285],
      
      // Nose
      noseBridge: [6, 197, 195, 5],
      noseBottom: [2, 98, 327],
      
      // Lips
      outerLips: [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146],
      innerLips: [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95]
    };

    // Draw connections if enabled
    if (showConnections) {
      ctx.strokeStyle = 'rgba(0, 255, 136, 0.3)';
      ctx.lineWidth = 1;

      Object.values(connections).forEach(indices => {
        ctx.beginPath();
        for (let i = 0; i < indices.length; i++) {
          const idx = indices[i];
          if (idx < landmarks.length) {
            const [x, y] = landmarks[idx];
            const px = x * width;
            const py = y * height;
            
            if (i === 0) {
              ctx.moveTo(px, py);
            } else {
              ctx.lineTo(px, py);
            }
          }
        }
        ctx.closePath();
        ctx.stroke();
      });
    }

    // Draw landmark points if enabled
    if (showLandmarks) {
      landmarks.forEach((landmark, index) => {
        const [x, y] = landmark;
        const px = x * width;
        const py = y * height;

        // Key landmarks in different colors
        const isKeyPoint = 
          index === 10 || // Forehead
          index === 152 || // Chin
          index === 234 || // Left cheek
          index === 454 || // Right cheek
          index === 1 || // Nose tip
          index === 33 || // Left eye
          index === 263; // Right eye

        if (isKeyPoint) {
          // Key points: larger, more visible
          ctx.fillStyle = 'rgba(255, 0, 0, 0.8)';
          ctx.beginPath();
          ctx.arc(px, py, 4, 0, 2 * Math.PI);
          ctx.fill();

          // Add label if enabled
          if (showLabels) {
            ctx.fillStyle = 'white';
            ctx.font = '10px Arial';
            ctx.fillText(`${index}`, px + 6, py + 4);
          }
        } else {
          // Regular points: smaller, subtle
          ctx.fillStyle = 'rgba(0, 255, 136, 0.5)';
          ctx.beginPath();
          ctx.arc(px, py, 1.5, 0, 2 * Math.PI);
          ctx.fill();
        }
      });
    }

    // Draw face shape label
    if (faceShape) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.fillRect(10, 10, 200, 40);
      ctx.fillStyle = 'white';
      ctx.font = 'bold 16px Arial';
      ctx.fillText(`Face Shape: ${faceShape.toUpperCase()}`, 20, 35);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4">
      <div className="relative max-w-6xl max-h-[90vh] overflow-auto bg-white rounded-lg shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between bg-white border-b px-6 py-4">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              Face Landmark Visualization
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              {landmarks ? `${landmarks.length} landmarks detected` : 'No landmarks available'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            aria-label="Close"
          >
            <X className="w-6 h-6 text-gray-600" />
          </button>
        </div>

        {/* Controls */}
        <div className="sticky top-[73px] z-10 bg-white border-b px-6 py-3">
          <div className="flex items-center gap-4 flex-wrap">
            <button
              onClick={() => setShowLandmarks(!showLandmarks)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                showLandmarks
                  ? 'bg-green-100 text-green-700 border-2 border-green-300'
                  : 'bg-gray-100 text-gray-600 border-2 border-gray-300'
              }`}
            >
              {showLandmarks ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              Landmarks
            </button>

            <button
              onClick={() => setShowConnections(!showConnections)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                showConnections
                  ? 'bg-blue-100 text-blue-700 border-2 border-blue-300'
                  : 'bg-gray-100 text-gray-600 border-2 border-gray-300'
              }`}
            >
              Connections
            </button>

            <button
              onClick={() => setShowLabels(!showLabels)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                showLabels
                  ? 'bg-purple-100 text-purple-700 border-2 border-purple-300'
                  : 'bg-gray-100 text-gray-600 border-2 border-gray-300'
              }`}
            >
              Labels
            </button>

            {faceShape && (
              <div className="ml-auto px-4 py-2 bg-sage-100 text-sage-700 rounded-lg text-sm font-medium border-2 border-sage-300">
                Shape: {faceShape.charAt(0).toUpperCase() + faceShape.slice(1)}
              </div>
            )}
          </div>

          <div className="mt-3 text-xs text-gray-500">
            <span className="inline-block mr-4">🔴 Red dots = Key landmarks</span>
            <span className="inline-block">🟢 Green dots = All landmarks</span>
          </div>
        </div>

        {/* Canvas */}
        <div className="p-6 bg-gray-50">
          {!isLoaded && (
            <div className="flex items-center justify-center h-64">
              <div className="text-center">
                <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-sage-600"></div>
                <p className="mt-4 text-gray-600">Loading visualization...</p>
              </div>
            </div>
          )}
          <canvas
            ref={canvasRef}
            className="mx-auto max-w-full h-auto rounded-lg shadow-lg"
            style={{ display: isLoaded ? 'block' : 'none' }}
          />
        </div>

        {/* Legend */}
        <div className="border-t px-6 py-4 bg-gray-50">
          <h3 className="text-sm font-semibold text-gray-900 mb-2">Key Landmarks</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs text-gray-600">
            <div>• <strong>10:</strong> Forehead center</div>
            <div>• <strong>152:</strong> Chin center</div>
            <div>• <strong>234:</strong> Left cheekbone</div>
            <div>• <strong>454:</strong> Right cheekbone</div>
            <div>• <strong>1:</strong> Nose tip</div>
            <div>• <strong>33:</strong> Left eye center</div>
            <div>• <strong>263:</strong> Right eye center</div>
            <div>• <strong>478 total</strong> landmarks</div>
          </div>
        </div>
      </div>
    </div>
  );
}
