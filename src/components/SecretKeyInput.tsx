import { useState, useEffect } from "react";
import { EyeIcon, EyeOffIcon } from "@/components/CustomIcons";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SecretKeyInputProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
}

export function SecretKeyInput({
  value,
  onChange,
  disabled,
  placeholder = "Enter your secret key...",
}: SecretKeyInputProps) {
  const [showKey, setShowKey] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  // Calculate password strength
  const getStrength = (key: string): number => {
    if (!key) return 0;
    let strength = 0;
    if (key.length >= 8) strength += 25;
    if (key.length >= 12) strength += 25;
    if (/[a-z]/.test(key) && /[A-Z]/.test(key)) strength += 25;
    if (/[0-9]/.test(key) && /[^a-zA-Z0-9]/.test(key)) strength += 25;
    return Math.min(strength, 100);
  };

  const strength = getStrength(value);
  const strengthColor =
    strength < 25 ? 'bg-red-500' :
      strength < 50 ? 'bg-orange-500' :
        strength < 75 ? 'bg-yellow-500' :
          'bg-green-500';

  return (
    <div className="space-y-2">
      <div className="relative group">
        {/* Animated Border Glow */}
        <div className={cn(
          "absolute -inset-0.5 rounded-2xl bg-gradient-to-r from-primary via-purple-500 to-blue-500 opacity-0 blur transition-opacity duration-500",
          isFocused && "opacity-30"
        )} />

        <div className="relative">
          <Input
            type={showKey ? "text" : "password"}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            placeholder={placeholder}
            disabled={disabled}
            className={cn(
              "pl-4 pr-12 h-14 font-mono text-base rounded-2xl",
              "bg-secondary/50 border-2 glass-panel",
              "focus:border-primary/50 focus:ring-4 focus:ring-primary/10",
              "transition-all duration-300",
              isFocused && "shadow-lg"
            )}
          />

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setShowKey(!showKey)}
            disabled={disabled}
            className="absolute right-2 top-1/2 -translate-y-1/2 h-10 w-10 rounded-xl hover:bg-primary/10 transition-all duration-300"
          >
            <div className={cn(
              "transition-all duration-300",
              showKey ? "rotate-0 scale-100" : "rotate-180 scale-0 absolute"
            )}>
              <EyeIcon className="text-muted-foreground" size={18} />
            </div>
            <div className={cn(
              "transition-all duration-300",
              !showKey ? "rotate-0 scale-100" : "rotate-180 scale-0 absolute"
            )}>
              <EyeOffIcon className="text-muted-foreground" size={18} />
            </div>
          </Button>
        </div>
      </div>

      {/* Strength Indicator */}
      {value && (
        <div className="space-y-1.5 animate-fade-in">
          <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-500",
                strengthColor
              )}
              style={{ width: `${strength}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground font-medium">
            Key strength: {
              strength < 25 ? 'Weak' :
                strength < 50 ? 'Fair' :
                  strength < 75 ? 'Good' :
                    'Strong'
            }
          </p>
        </div>
      )}
    </div>
  );
}
