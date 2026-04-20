import { useCallback, useState } from "react";
import { UploadIcon, ImageIcon, XIcon } from "@/components/CustomIcons";
import { cn } from "@/lib/utils";

interface UploadZoneProps {
  onFilesSelected: (files: File[]) => void;
  files: File[];
  onRemoveFile: (index: number) => void;
  disabled?: boolean;
}

export function UploadZone({ onFilesSelected, files, onRemoveFile, disabled }: UploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDragIn = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer?.items && e.dataTransfer.items.length > 0) {
      setIsDragging(true);
    }
  }, []);

  const handleDragOut = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);

      if (disabled) return;

      const droppedFiles = Array.from(e.dataTransfer?.files || []).filter(
        (file) => file.type.startsWith("image/")
      );

      if (droppedFiles.length > 0) {
        onFilesSelected(droppedFiles);
      }
    },
    [onFilesSelected, disabled]
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const selectedFiles = Array.from(e.target.files || []).filter(
        (file) => file.type.startsWith("image/")
      );

      if (selectedFiles.length > 0) {
        onFilesSelected(selectedFiles);
      }

      e.target.value = "";
    },
    [onFilesSelected]
  );

  return (
    <div className="space-y-4">
      <div
        onDragEnter={handleDragIn}
        onDragLeave={handleDragOut}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        className={cn(
          "relative rounded-2xl border-2 border-dashed transition-all duration-500",
          "flex flex-col items-center justify-center gap-5 p-12 text-center",
          "glass-panel group",
          isDragging && !disabled
            ? "border-primary bg-primary/5 scale-[1.02] glow-effect"
            : "border-muted-foreground/20 hover:border-primary/40 hover:bg-primary/5",
          disabled && "opacity-50 cursor-not-allowed"
        )}
      >
        {isDragging && (
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-primary/10 via-purple-500/10 to-blue-500/10 animate-pulse-glow pointer-events-none" />
        )}

        {/* Animated Upload Icon */}
        <div
          className={cn(
            "rounded-full p-5 transition-all duration-500 relative",
            "bg-gradient-to-br from-primary/20 to-purple-500/20",
            isDragging ? "scale-110 glow-effect" : "scale-100 group-hover:scale-105",
          )}
        >
          <div className="absolute inset-0 rounded-full bg-gradient-to-br from-primary to-purple-500 opacity-0 group-hover:opacity-10 blur-xl transition-opacity duration-500" />
          <UploadIcon
            className={cn(
              "transition-all duration-500 relative z-10",
              isDragging ? "text-primary animate-bounce-gentle" : "text-primary/80"
            )}
            size={40}
          />
        </div>

        <div className="space-y-3">
          <p className="text-xl font-semibold tracking-tight">
            {isDragging ? (
              <span className="gradient-text">Drop your images here</span>
            ) : (
              "Drag & drop images here"
            )}
          </p>
          <p className="text-sm text-muted-foreground font-medium">
            or click to browse your files
          </p>
        </div>

        <input
          type="file"
          accept="image/*"
          multiple
          onChange={handleFileInput}
          disabled={disabled}
          className="absolute inset-0 cursor-pointer opacity-0 disabled:cursor-not-allowed"
          aria-label="Upload images"
        />

        {/* Supported Formats */}
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-medium">
          {['PNG', 'JPG', 'WEBP', 'GIF'].map((format) => (
            <span
              key={format}
              className="rounded-full bg-gradient-to-r from-primary/10 to-purple-500/10 border border-primary/20 px-3 py-1.5 text-primary/80 backdrop-blur-sm"
            >
              {format}
            </span>
          ))}
        </div>
      </div>

      {/* Image Grid */}
      {files.length > 0 && (
        <div className="space-y-3">
          {/* File Count Badge */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full glass-panel text-sm font-medium">
              <ImageIcon size={16} className="text-primary" />
              <span className="text-muted-foreground">
                {files.length} {files.length === 1 ? 'image' : 'images'} selected
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {files.map((file, index) => (
              <div
                key={`${file.name}-${index}`}
                className="group relative aspect-square overflow-hidden rounded-xl glass-panel hover:scale-105 transition-all duration-300 animate-scale-in soft-shadow hover:glow-effect"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <img
                  src={URL.createObjectURL(file)}
                  alt={file.name}
                  className="h-full w-full object-cover"
                />

                {/* Overlay Gradient */}
                <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/50 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

                {/* Remove Button */}
                <button
                  onClick={() => onRemoveFile(index)}
                  disabled={disabled}
                  className="absolute right-2 top-2 rounded-full bg-destructive/90 backdrop-blur-sm p-1.5 opacity-0 transition-all duration-300 group-hover:opacity-100 hover:scale-110 hover:bg-destructive disabled:cursor-not-allowed z-10"
                  aria-label={`Remove ${file.name}`}
                >
                  <XIcon className="text-destructive-foreground" size={14} />
                </button>

                {/* File Name */}
                <div className="absolute bottom-0 left-0 right-0 p-3 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  <p className="truncate text-xs font-semibold text-foreground drop-shadow-lg">
                    {file.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {(file.size / 1024).toFixed(1)} KB
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
