import { cn } from "@/lib/utils";
import { LockIcon, UnlockIcon } from "@/components/CustomIcons";
import { useEffect, useState } from "react";

interface ProcessingProgressProps {
  progress: number;
  mode: 'encrypt' | 'decrypt';
  currentFile: string;
  totalFiles: number;
  currentIndex: number;
}

export function ProcessingProgress({
  progress,
  mode,
  currentFile,
  totalFiles,
  currentIndex,
}: ProcessingProgressProps) {
  const Icon = mode === 'encrypt' ? LockIcon : UnlockIcon;
  const [displayProgress, setDisplayProgress] = useState(0);

  // Smooth number animation
  useEffect(() => {
    const timer = setTimeout(() => {
      if (displayProgress < progress) {
        setDisplayProgress(prev => Math.min(prev + 1, progress));
      }
    }, 10);
    return () => clearTimeout(timer);
  }, [displayProgress, progress]);

  return (
    <div className="space-y-5 rounded-2xl glass-panel p-7 animate-fade-in soft-shadow">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="absolute inset-0 rounded-full bg-gradient-to-br from-primary to-purple-500 blur-xl opacity-40 animate-pulse-glow" />
            <div className="relative rounded-full bg-gradient-to-br from-primary/20 to-purple-500/20 p-3 border border-primary/30">
              <Icon className="h-6 w-6 text-primary" size={24} />
            </div>
          </div>
          <div>
            <p className="font-semibold text-lg">
              {mode === 'encrypt' ? 'Encrypting' : 'Decrypting'} images...
            </p>
            <p className="text-sm text-muted-foreground truncate max-w-[200px] sm:max-w-md font-mono">
              {currentFile}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-4xl font-bold gradient-text">{Math.round(displayProgress)}%</p>
          <p className="text-xs text-muted-foreground font-medium mt-1">
            {currentIndex + 1} of {totalFiles}
          </p>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="relative h-4 overflow-hidden rounded-full bg-secondary/50 border border-border/50">
        {/* Gradient Fill */}
        <div
          className={cn(
            "absolute inset-y-0 left-0 rounded-full transition-all duration-300 ease-out",
            mode === 'encrypt'
              ? "bg-gradient-to-r from-primary to-purple-500"
              : "bg-gradient-to-r from-success to-emerald-500",
            progress < 100 && "progress-stripe"
          )}
          style={{ width: `${progress}%` }}
        >
          {/* Shimmer Effect */}
          <div
            className="absolute inset-0 opacity-40"
            style={{
              background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.5) 50%, transparent 100%)',
              transform: `translateX(${progress - 100}%)`,
              transition: 'transform 0.3s ease-out'
            }}
          />
        </div>

        {/* Glow Effect */}
        <div
          className="absolute inset-y-0 left-0 rounded-full blur-sm opacity-50"
          style={{
            width: `${progress}%`,
            background: mode === 'encrypt'
              ? 'linear-gradient(to right, hsl(258 90% 66%), hsl(258 90% 76%))'
              : 'linear-gradient(to right, hsl(158 64% 52%), hsl(158 64% 62%))',
            transition: 'width 0.3s ease-out'
          }}
        />
      </div>

      {/* File Progress Indicators */}
      {totalFiles > 1 && (
        <div className="flex justify-center">
          <div className="flex items-center gap-1.5">
            {Array.from({ length: Math.min(totalFiles, 10) }).map((_, i) => (
              <div
                key={i}
                className={cn(
                  "h-2 rounded-full transition-all duration-500",
                  i < currentIndex
                    ? "w-8 bg-gradient-to-r from-success to-emerald-500"
                    : i === currentIndex
                      ? "w-10 bg-gradient-to-r from-primary to-purple-500 animate-pulse-glow"
                      : "w-6 bg-secondary"
                )}
              />
            ))}
            {totalFiles > 10 && (
              <span className="text-xs text-muted-foreground ml-2">
                +{totalFiles - 10} more
              </span>
            )}
          </div>
        </div>
      )}

      {/* Particles Effect Container */}
      <div className="relative h-8 overflow-hidden rounded-lg">
        <div className="absolute inset-0 flex items-center justify-center gap-1">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className={cn(
                "w-1 bg-primary/40 rounded-full transition-all duration-200",
                progress > (i * 12.5) ? "animate-float h-4" : "h-2"
              )}
              style={{ animationDelay: `${i * 100}ms` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
