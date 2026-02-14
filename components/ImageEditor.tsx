
import React, { useRef, useEffect, useState } from 'react';
import { BrushSettings } from '../types';

interface ImageEditorProps {
  imageUrl: string;
  brushSettings: BrushSettings;
  onSaveMask: (maskedImage: string) => void;
  onCancel: () => void;
}

interface PathPoint {
  x: number;
  y: number;
  isNew: boolean;
  size: number;
}

const ImageEditor: React.FC<ImageEditorProps> = ({ 
  imageUrl, 
  brushSettings, 
  onSaveMask, 
  onCancel 
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [originalImage, setOriginalImage] = useState<HTMLImageElement | null>(null);
  const [paths, setPaths] = useState<PathPoint[]>([]);
  const [scale, setScale] = useState(1);

  // Initialize canvases
  useEffect(() => {
    const canvas = canvasRef.current;
    const bgCanvas = bgCanvasRef.current;
    if (!canvas || !bgCanvas) return;

    const ctx = canvas.getContext('2d');
    const bgCtx = bgCanvas.getContext('2d');
    if (!ctx || !bgCtx) return;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = imageUrl;
    img.onload = () => {
      setOriginalImage(img);
      
      // Calculate display scale
      const maxWidth = Math.min(window.innerWidth * 0.9, 1200);
      const maxHeight = window.innerHeight * 0.65;
      
      let displayWidth = img.width;
      let displayHeight = img.height;
      
      const ratio = Math.min(maxWidth / displayWidth, maxHeight / displayHeight);
      displayWidth *= ratio;
      displayHeight *= ratio;
      
      setScale(ratio);

      canvas.width = displayWidth;
      canvas.height = displayHeight;
      bgCanvas.width = displayWidth;
      bgCanvas.height = displayHeight;

      bgCtx.drawImage(img, 0, 0, displayWidth, displayHeight);
      
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#ef4444';
    };
  }, [imageUrl]);

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsDrawing(true);
    const rect = canvas.getBoundingClientRect();
    const x = ('touches' in e) ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = ('touches' in e) ? e.touches[0].clientY - rect.top : e.clientY - rect.top;

    setPaths(prev => [...prev, { x, y, isNew: true, size: brushSettings.size }]);

    ctx.beginPath();
    ctx.lineWidth = brushSettings.size;
    ctx.moveTo(x, y);
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const x = ('touches' in e) ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = ('touches' in e) ? e.touches[0].clientY - rect.top : e.clientY - rect.top;

    setPaths(prev => [...prev, { x, y, isNew: false, size: brushSettings.size }]);

    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const handleProcess = () => {
    if (!originalImage) return;

    // CRITICAL: Create a canvas at the ORIGINAL image resolution
    const finalCanvas = document.createElement('canvas');
    finalCanvas.width = originalImage.naturalWidth;
    finalCanvas.height = originalImage.naturalHeight;
    const finalCtx = finalCanvas.getContext('2d');
    if (!finalCtx) return;

    // 1. Draw original full-res image
    finalCtx.drawImage(originalImage, 0, 0);

    // 2. Replay paths scaled to full resolution
    finalCtx.lineCap = 'round';
    finalCtx.lineJoin = 'round';
    finalCtx.strokeStyle = '#ef4444'; // Red mask color
    
    paths.forEach((p, i) => {
      // Scale coordinates back to original size
      const realX = p.x / scale;
      const realY = p.y / scale;
      const realSize = p.size / scale;

      if (p.isNew) {
        finalCtx.beginPath();
        finalCtx.lineWidth = realSize;
        finalCtx.moveTo(realX, realY);
      } else {
        finalCtx.lineTo(realX, realY);
        finalCtx.stroke();
      }
    });

    // 3. Export at original quality
    onSaveMask(finalCanvas.toDataURL('image/png', 1.0));
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      setPaths([]);
    }
  };

  return (
    <div className="flex flex-col items-center gap-6 w-full h-full p-4 overflow-hidden">
      <div className="flex flex-wrap justify-center gap-4 bg-zinc-900 p-4 rounded-2xl border border-zinc-800 shadow-xl w-full max-w-2xl">
        <div className="flex items-center gap-3">
          <label className="text-sm font-medium text-zinc-400">Tamanho do Pincel:</label>
          <input 
            type="range" 
            min="5" 
            max="100" 
            value={brushSettings.size} 
            onChange={(e) => brushSettings.size = parseInt(e.target.value)}
            className="w-32 accent-indigo-500"
          />
          <span className="text-sm text-zinc-200 w-8">{brushSettings.size}px</span>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={clearCanvas}
            className="px-4 py-2 text-sm font-semibold text-zinc-300 hover:text-white bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors"
          >
            Limpar
          </button>
          <button 
            onClick={onCancel}
            className="px-4 py-2 text-sm font-semibold text-zinc-300 hover:text-white bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors"
          >
            Cancelar
          </button>
          <button 
            onClick={handleProcess}
            className="px-6 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg transition-all shadow-lg shadow-indigo-500/20"
          >
            Remover Seleção (Resolução Original)
          </button>
        </div>
      </div>

      <div className="relative cursor-crosshair group flex-1 flex items-center justify-center min-h-0 w-full overflow-hidden">
        <div className="relative border-4 border-zinc-800 rounded-lg overflow-hidden shadow-2xl">
          <canvas 
            ref={bgCanvasRef} 
            className="absolute top-0 left-0 z-0"
          />
          <canvas 
            ref={canvasRef}
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={stopDrawing}
            onMouseLeave={stopDrawing}
            onTouchStart={startDrawing}
            onTouchMove={draw}
            onTouchEnd={stopDrawing}
            className="relative z-10 touch-none opacity-60"
          />
        </div>
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/60 backdrop-blur-md px-4 py-2 rounded-full text-xs text-zinc-300 opacity-0 group-hover:opacity-100 transition-opacity">
          Pinte sobre o objeto em tamanho real
        </div>
      </div>
    </div>
  );
};

export default ImageEditor;
