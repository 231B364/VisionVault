import { useState, useRef, useCallback } from "react";
import { DownloadIcon, LockIcon, UnlockIcon } from "@/components/CustomIcons";
import { Button } from "@/components/ui/button";
import { ProcessedImage, downloadImage } from "@/utils/imageEncryption";
import { cn } from "@/lib/utils";

interface ImageComparisonProps {
  image: ProcessedImage;
  mode: 'encrypt' | 'decrypt';
  index: number;
}

export function ImageComparison({ image, mode, index }: ImageComparisonProps) {
  const [sliderPosition, setSliderPosition] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleDownload = () => {
    const prefix = mode === 'encrypt' ? 'encrypted' : 'decrypted';
    const baseName = image.originalName.replace(/\.[^/.]+$/, '');
    downloadImage(image.processedDataUrl, `${prefix}_${baseName}.png`);
  };

  const handleMouseDown = useCallback(() => {
    setIsDragging(true);
  }, []);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDragging || !containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    const percentage = (x / rect.width) * 100;
    setSliderPosition(percentage);
  }, [isDragging]);

  const handleTouchMove = useCallback((e: React.TouchEvent<HTMLDivElement>) => {
    if (!isDragging || !containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.touches[0].clientX - rect.left, rect.width));
    const percentage = (x / rect.width) * 100;
    setSliderPosition(percentage);
  }, [isDragging]);

  return (
    <div
      className="glass-panel rounded-2xl p-6 animate-slide-up soft-shadow hover:glow-effect transition-all duration-500"
      style={{ animationDelay: `${index * 100}ms` }}
    >
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={cn(
            "rounded-xl p-2",
            mode === 'encrypt'
              ? "bg-gradient-to-br from-primary/20 to-purple-500/20"
              : "bg-gradient-to-br from-success/20 to-emerald-500/20"
          )}>
            {mode === 'encrypt' ? (
              <LockIcon className="text-primary" size={18} />
            ) : (
              <UnlockIcon className="text-success" size={18} />
            )}
          </div>
          <span className="text-sm font-semibold truncate max-w-[200px] sm:max-w-md">
            {image.originalName}
          </span>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={handleDownload}
          className="gap-2 rounded-xl hover:scale-105 transition-all duration-300 btn-ripple"
        >
          <DownloadIcon size={16} />
          <span className="hidden sm:inline">Download</span>
        </Button>
      </div>

      {/* Image Comparison Slider */}
      <div
        ref={containerRef}
        className="relative aspect-video overflow-hidden rounded-xl bg-secondary cursor-ew-resize select-none"
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleMouseDown}
        onTouchEnd={handleMouseUp}
        onTouchMove={handleTouchMove}
      >
        {/* Processed Image (Background) */}
        <div className="absolute inset-0">
          <img
            src={image.processedDataUrl}
            alt="Processed"
            className="h-full w-full object-contain"
            draggable={false}
          />
          <div className={cn(
            "absolute top-3 right-3 rounded-full px-3 py-1.5 text-xs font-bold backdrop-blur-md border",
            mode === 'encrypt'
              ? "bg-primary/90 text-primary-foreground border-primary/50"
              : "bg-success/90 text-success-foreground border-success/50"
          )}>
            {mode === 'encrypt' ? 'Encrypted' : 'Decrypted'}
          </div>
        </div>

        {/* Original Image (Overlay with clip) */}
        <div
          className="absolute inset-0 transition-all duration-75"
          style={{ clipPath: `inset(0 ${100 - sliderPosition}% 0 0)` }}
        >
          <img
            src={image.originalDataUrl}
            alt="Original"
            className="h-full w-full object-contain"
            draggable={false}
          />
          <div className="absolute top-3 left-3 rounded-full bg-background/90 backdrop-blur-md px-3 py-1.5 text-xs font-bold border border-border/50">
            {mode === 'encrypt' ? 'Original' : 'Encrypted'}
          </div>
        </div>

        {/* Slider Handle */}
        <div
          className="absolute top-0 bottom-0 w-1 bg-gradient-to-b from-primary via-purple-500 to-blue-500 cursor-ew-resize z-10"
          style={{ left: `${sliderPosition}%` }}
        >
          {/* Slider Button */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-gradient-to-br from-primary to-purple-600 shadow-lg flex items-center justify-center border-4 border-background hover:scale-110 transition-transform duration-200">
            <div className="flex gap-0.5">
              <div className="w-0.5 h-4 bg-white rounded-full" />
              <div className="w-0.5 h-4 bg-white rounded-full" />
            </div>
          </div>
        </div>

        {/* Interaction Hint */}
        {!isDragging && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-full bg-background/80 backdrop-blur-md text-xs font-medium text-muted-foreground opacity-0 hover:opacity-100 transition-opacity duration-300 pointer-events-none">
            Drag to compare
          </div>
        )}
      </div>

      {/* Image Info */}
      <div className="mt-4 flex justify-between items-center text-xs text-muted-foreground">
        <span className="font-mono">{image.width} × {image.height} px</span>
        <span className="font-medium capitalize">{mode}ed successfully</span>
      </div>
    </div>
  );
}
