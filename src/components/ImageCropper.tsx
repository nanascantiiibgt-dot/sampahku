import React, { useState, useCallback } from 'react';
import Cropper from 'react-easy-crop';
import { motion } from 'motion/react';
import { RotateCw, ZoomIn, Check, X, Grid, RefreshCw } from 'lucide-react';
import { playCutePop } from '../lib/audioService';

interface ImageCropperProps {
  imageSrc: string;
  onCropComplete: (croppedImgBase64: string) => void;
  onCancel: () => void;
}

// Helper to create HTML Image element inside Promise
const createImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener('load', () => resolve(image));
    image.addEventListener('error', (error) => reject(error));
    image.setAttribute('crossOrigin', 'anonymous');
    image.src = url;
  });

// Helper to calculate rotated bounding dimensions
function rotateSize(width: number, height: number, rotation: number) {
  const rotRad = (rotation * Math.PI) / 180;
  return {
    width:
      Math.abs(Math.cos(rotRad) * width) + Math.abs(Math.sin(rotRad) * height),
    height:
      Math.abs(Math.sin(rotRad) * width) + Math.abs(Math.cos(rotRad) * height),
  };
}

// Get the cropped image as base64
async function getCroppedImg(
  imageSrc: string,
  pixelCrop: { x: number; y: number; width: number; height: number },
  rotation = 0
): Promise<string> {
  const image = await createImage(imageSrc);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    return '';
  }

  const rotRad = (rotation * Math.PI) / 180;

  // Calculate bounding box of the rotated image
  const { width: bWidth, height: bHeight } = rotateSize(
    image.width,
    image.height,
    rotation
  );

  // Set canvas size to match the bounding box
  canvas.width = bWidth;
  canvas.height = bHeight;

  // Translate canvas context to a central point on canvas to draw and rotate the image
  ctx.translate(bWidth / 2, bHeight / 2);
  ctx.rotate(rotRad);
  ctx.translate(-image.width / 2, -image.height / 2);

  // Draw original image
  ctx.drawImage(image, 0, 0);

  // Extract the cropped area
  const data = ctx.getImageData(
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height
  );

  // Set canvas size to match the final desired crop size
  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;

  // Paste image data
  ctx.putImageData(data, 0, 0);

  // Return as Base64 format
  return canvas.toDataURL('image/jpeg', 0.9);
}

export default function ImageCropper({ imageSrc, onCropComplete, onCancel }: ImageCropperProps) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const onCropChange = (crop: { x: number; y: number }) => {
    setCrop(crop);
  };

  const onZoomChange = (zoom: number) => {
    setZoom(zoom);
  };

  const onCropCompleteCallback = useCallback(
    (croppedArea: any, croppedAreaPixels: { x: number; y: number; width: number; height: number }) => {
      setCroppedAreaPixels(croppedAreaPixels);
    },
    []
  );

  const handleRotate = () => {
    playCutePop();
    setRotation((prev) => (prev + 90) % 360);
  };

  const handleApply = async () => {
    if (!croppedAreaPixels) return;
    try {
      setIsProcessing(true);
      playCutePop();
      const croppedImageBase64 = await getCroppedImg(imageSrc, croppedAreaPixels, rotation);
      onCropComplete(croppedImageBase64);
    } catch (e) {
      console.error("Failed to crop image:", e);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    playCutePop();
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setRotation(0);
  };

  return (
    <div className="absolute inset-0 bg-stone-900 z-[90] flex flex-col p-4 sm:p-6" id="image-cropper">
      {/* Header bar */}
      <div className="flex items-center justify-between gap-4 mb-4 select-none">
        <div className="flex items-center gap-2">
          <div className="size-8 bg-emerald-500 text-white rounded-lg flex items-center justify-center shadow-xs">
            <Grid size={16} />
          </div>
          <div>
            <h4 className="font-display font-black text-white text-xs sm:text-sm leading-none">PANGKAS & FOKUS GEMINI</h4>
            <span className="text-[10px] text-[#A3A3A3] font-sans">Sentuh, cubit (pinch zoom), geser, dan putar gambar agar objek sampah berada di tengah</span>
          </div>
        </div>
        <button
          onClick={onCancel}
          className="size-8 bg-stone-800 text-[#E5E5E5] rounded-full flex items-center justify-center hover:bg-stone-700 active:scale-90 cursor-pointer transition-transform"
        >
          <X size={16} />
        </button>
      </div>

      {/* Modern Cropper Container */}
      <div className="flex-1 min-h-[220px] rounded-2xl overflow-hidden bg-black border border-stone-800 relative shadow-inner">
        <Cropper
          image={imageSrc}
          crop={crop}
          zoom={zoom}
          rotation={rotation}
          aspect={4 / 3}
          onCropChange={onCropChange}
          onCropComplete={onCropCompleteCallback}
          onZoomChange={onZoomChange}
          zoomSpeed={0.5}
          maxZoom={4}
          restrictPosition={true}
        />
      </div>

      {/* Editor Controls Suite */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 mt-4 border border-stone-200 shadow-xl flex flex-col gap-4 max-w-xl mx-auto w-full select-none text-stone-900">
        
        {/* Adjustment Sliders row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-6 font-semibold">
          
          {/* Zoom Slider */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs text-stone-600">
              <span className="flex items-center gap-1">
                <ZoomIn size={12} className="text-emerald-500" />
                <span>Skala Perbesaran</span>
              </span>
              <span className="font-mono text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded text-[10px] font-black">{zoom.toFixed(1)}x</span>
            </div>
            <input 
              type="range" 
              min="1" 
              max="4" 
              step="0.05"
              value={zoom}
              onChange={(e) => setZoom(parseFloat(e.target.value))}
              className="accent-[#18C47D] w-full h-2 bg-stone-100 rounded-lg appearance-none cursor-pointer"
            />
          </div>

          {/* Rotation Adjuster Button */}
          <div className="flex flex-col justify-end">
            <button
              onClick={handleRotate}
              className="w-full py-2 px-4 bg-stone-50 hover:bg-stone-100/80 active:scale-95 border border-stone-200 text-stone-700 font-extrabold text-xs tracking-wider uppercase rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer shadow-3xs"
            >
              <RotateCw size={14} className="text-emerald-500 shrink-0" />
              <span>Rotasi 90° Searah Jarum Jam</span>
            </button>
          </div>

        </div>

        {/* Action Panel Buttons container */}
        <div className="flex items-center gap-2.5 border-t border-stone-100 pt-3.5 mt-1 sm:pt-4">
          <button
            onClick={handleReset}
            className="flex-1 py-3 px-4 bg-stone-100 hover:bg-stone-200 hover:text-stone-800 text-stone-600 font-extrabold text-xs uppercase tracking-wide rounded-xl border border-stone-200 transition-all cursor-pointer"
          >
            Atur Ulang
          </button>
          <button
            onClick={handleApply}
            disabled={isProcessing}
            className="flex-[2] py-3 px-6 bg-[#18C47D] hover:bg-[#15af6e] disabled:bg-emerald-300 text-white font-extrabold text-xs uppercase tracking-wide rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer border-b-4 border-emerald-800"
          >
            {isProcessing ? (
              <>
                <RefreshCw size={16} className="animate-spin" />
                <span>MEMOTONG...</span>
              </>
            ) : (
              <>
                <Check size={16} />
                <span>TERAPKAN PEMOTONGAN</span>
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
}
