import { useCallback, useState } from "react";
import { UploadIcon, AudioWaveIcon, XIcon } from "@/components/CustomIcons";
import { cn } from "@/lib/utils";

interface AudioUploadZoneProps {
    onFileSelected: (file: File) => void;
    file: File | null;
    onRemoveFile: () => void;
    disabled?: boolean;
    accept?: string;
    label?: string;
    description?: string;
    formats?: string[];
}

export function AudioUploadZone({
    onFileSelected,
    file,
    onRemoveFile,
    disabled,
    accept = "audio/wav,audio/wave,.wav",
    label = "Drag & drop audio file here",
    description = "or click to browse your files",
    formats = ["WAV"],
}: AudioUploadZoneProps) {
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

            const droppedFiles = Array.from(e.dataTransfer?.files || []);
            if (droppedFiles.length > 0) {
                onFileSelected(droppedFiles[0]);
            }
        },
        [onFileSelected, disabled]
    );

    const handleFileInput = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const selectedFiles = Array.from(e.target.files || []);
            if (selectedFiles.length > 0) {
                onFileSelected(selectedFiles[0]);
            }
            e.target.value = "";
        },
        [onFileSelected]
    );

    return (
        <div className="space-y-4">
            {!file ? (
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
                            ? "border-cyan-400 bg-cyan-400/5 scale-[1.02] audio-glow-effect"
                            : "border-muted-foreground/20 hover:border-cyan-400/40 hover:bg-cyan-400/5",
                        disabled && "opacity-50 cursor-not-allowed"
                    )}
                >
                    {isDragging && (
                        <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-cyan-400/10 via-purple-500/10 to-teal-500/10 animate-pulse-glow pointer-events-none" />
                    )}

                    <div
                        className={cn(
                            "rounded-full p-5 transition-all duration-500 relative",
                            "bg-gradient-to-br from-cyan-400/20 to-purple-500/20",
                            isDragging
                                ? "scale-110 audio-glow-effect"
                                : "scale-100 group-hover:scale-105"
                        )}
                    >
                        <div className="absolute inset-0 rounded-full bg-gradient-to-br from-cyan-400 to-purple-500 opacity-0 group-hover:opacity-10 blur-xl transition-opacity duration-500" />
                        <UploadIcon
                            className={cn(
                                "transition-all duration-500 relative z-10",
                                isDragging
                                    ? "text-cyan-400 animate-bounce-gentle"
                                    : "text-cyan-400/80"
                            )}
                            size={40}
                        />
                    </div>

                    <div className="space-y-3">
                        <p className="text-xl font-semibold tracking-tight">
                            {isDragging ? (
                                <span className="audio-gradient-text">{label.replace("Drag & drop", "Drop your")}</span>
                            ) : (
                                label
                            )}
                        </p>
                        <p className="text-sm text-muted-foreground font-medium">
                            {description}
                        </p>
                    </div>

                    <input
                        type="file"
                        accept={accept}
                        onChange={handleFileInput}
                        disabled={disabled}
                        className="absolute inset-0 cursor-pointer opacity-0 disabled:cursor-not-allowed"
                        aria-label="Upload file"
                    />

                    <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-medium">
                        {formats.map((format) => (
                            <span
                                key={format}
                                className="rounded-full bg-gradient-to-r from-cyan-400/10 to-purple-500/10 border border-cyan-400/20 px-3 py-1.5 text-cyan-400/80 backdrop-blur-sm"
                            >
                                {format}
                            </span>
                        ))}
                    </div>
                </div>
            ) : (
                <div className="rounded-2xl glass-panel p-6 animate-scale-in">
                    <div className="flex items-center gap-4">
                        <div className="rounded-xl bg-gradient-to-br from-cyan-400/20 to-purple-500/20 p-4 border border-cyan-400/20">
                            <AudioWaveIcon size={28} className="text-cyan-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="font-semibold truncate">{file.name}</p>
                            <p className="text-sm text-muted-foreground">
                                {(file.size / 1024).toFixed(1)} KB • {file.type || "audio/wav"}
                            </p>
                        </div>
                        <button
                            onClick={onRemoveFile}
                            disabled={disabled}
                            className="rounded-full bg-destructive/90 backdrop-blur-sm p-2 hover:scale-110 hover:bg-destructive transition-all duration-300 disabled:cursor-not-allowed"
                            aria-label={`Remove ${file.name}`}
                        >
                            <XIcon className="text-destructive-foreground" size={16} />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
