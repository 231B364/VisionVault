import { LockIcon, UnlockIcon } from "@/components/CustomIcons";
import { cn } from "@/lib/utils";

interface ModeToggleProps {
  mode: 'encrypt' | 'decrypt';
  onChange: (mode: 'encrypt' | 'decrypt') => void;
  disabled?: boolean;
}

export function ModeToggle({ mode, onChange, disabled }: ModeToggleProps) {
  return (
    <div className="relative flex rounded-2xl bg-secondary/50 p-2 glass-panel overflow-hidden">
      {/* Sliding Background */}
      <div
        className={cn(
          "absolute top-2 bottom-2 w-[calc(50%-0.5rem)] rounded-xl transition-all duration-500 ease-out",
          mode === 'encrypt'
            ? "left-2 bg-gradient-to-br from-primary to-purple-500 glow-effect"
            : "left-[calc(50%+0.5rem)] bg-gradient-to-br from-success to-emerald-500"
        )}
      />

      <button
        onClick={() => onChange('encrypt')}
        disabled={disabled}
        className={cn(
          "relative z-10 flex flex-1 items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold transition-all duration-500",
          mode === 'encrypt'
            ? "text-white"
            : "text-muted-foreground hover:text-foreground",
          disabled && "opacity-50 cursor-not-allowed"
        )}
      >
        <LockIcon
          className={cn(
            "transition-all duration-500",
            mode === 'encrypt' && "animate-bounce-gentle"
          )}
          size={18}
        />
        <span>Encrypt</span>
      </button>

      <button
        onClick={() => onChange('decrypt')}
        disabled={disabled}
        className={cn(
          "relative z-10 flex flex-1 items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold transition-all duration-500",
          mode === 'decrypt'
            ? "text-white"
            : "text-muted-foreground hover:text-foreground",
          disabled && "opacity-50 cursor-not-allowed"
        )}
      >
        <UnlockIcon
          className={cn(
            "transition-all duration-500",
            mode === 'decrypt' && "animate-bounce-gentle"
          )}
          size={18}
        />
        <span>Decrypt</span>
      </button>
    </div>
  );
}
