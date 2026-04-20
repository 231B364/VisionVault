import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
    ShieldIcon,
    AudioWaveIcon,
    LockIcon,
    DownloadIcon,
    ArrowLeftIcon,
    SparklesIcon,
    TrashIcon,
} from "@/components/CustomIcons";
import { ThemeToggle } from "@/components/ThemeToggle";
import { UploadZone } from "@/components/UploadZone";
import { SecretKeyInput } from "@/components/SecretKeyInput";
import { SpectrogramVisualizer } from "@/components/SpectrogramVisualizer";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
    encodeImageToAudio,
    formatFileSize,
    formatDuration,
    PipelineProgress,
} from "@/utils/audioEncryption";
import { SAMPLE_RATE } from "@/utils/audioCodec";
import { cn } from "@/lib/utils";

const STAGE_LABELS: Record<string, string> = {
    reading: "Reading image...",
    compressing: "Compressing data...",
    encrypting: "Encrypting with AES-256...",
    encoding: "Encoding to audio signal...",
};

const AudioEncryptPage = () => {
    const navigate = useNavigate();
    const [files, setFiles] = useState<File[]>([]);
    const [passphrase, setPassphrase] = useState("");
    const [isProcessing, setIsProcessing] = useState(false);
    const [progress, setProgress] = useState<PipelineProgress | null>(null);
    const [result, setResult] = useState<{
        wavBlob: Blob;
        wavUrl: string;
        originalSize: number;
        compressedSize: number;
        audioSize: number;
        duration: number;
        audioData: Float32Array;
    } | null>(null);
    const { toast } = useToast();

    const handleFilesSelected = useCallback((newFiles: File[]) => {
        setFiles(newFiles.slice(0, 1)); // single image only
        setResult(null);
    }, []);

    const handleRemoveFile = useCallback(() => {
        setFiles([]);
        setResult(null);
    }, []);

    const handleClearAll = useCallback(() => {
        setFiles([]);
        setResult(null);
        setPassphrase("");
        setProgress(null);
    }, []);

    const handleEncode = async () => {
        if (files.length === 0) {
            toast({
                title: "No image selected",
                description: "Please upload an image to encode.",
                variant: "destructive",
            });
            return;
        }
        if (!passphrase.trim()) {
            toast({
                title: "Passphrase required",
                description: "Please enter a passphrase for encryption.",
                variant: "destructive",
            });
            return;
        }

        setIsProcessing(true);
        setProgress(null);
        setResult(null);

        try {
            const encResult = await encodeImageToAudio(
                files[0],
                passphrase,
                (p) => setProgress(p)
            );

            const wavUrl = URL.createObjectURL(encResult.wavBlob);

            // Extract audio data for visualization
            const arrayBuffer = await encResult.wavBlob.arrayBuffer();
            const dataView = new DataView(arrayBuffer);

            // Find data chunk and extract samples for visualization
            let audioData = new Float32Array(0);
            let offset = 44; // Standard WAV header
            const numSamples = Math.min(
                (arrayBuffer.byteLength - 44) / 4,
                encResult.duration * SAMPLE_RATE
            );
            audioData = new Float32Array(Math.floor(numSamples));
            for (let i = 0; i < audioData.length; i++) {
                const byteOffset = offset + i * 4; // stereo 16-bit = 4 bytes per frame
                if (byteOffset + 2 <= arrayBuffer.byteLength) {
                    audioData[i] = dataView.getInt16(byteOffset, true) / 0x7fff;
                }
            }

            setResult({
                wavBlob: encResult.wavBlob,
                wavUrl,
                originalSize: encResult.originalSize,
                compressedSize: encResult.compressedSize,
                audioSize: encResult.audioSize,
                duration: encResult.duration,
                audioData,
            });

            toast({
                title: "Audio generated successfully!",
                description: `Image encoded into ${formatDuration(encResult.duration)} audio (${formatFileSize(encResult.audioSize)})`,
            });
        } catch (error) {
            toast({
                title: "Encoding failed",
                description:
                    error instanceof Error
                        ? error.message
                        : "An unexpected error occurred.",
                variant: "destructive",
            });
        } finally {
            setIsProcessing(false);
        }
    };

    const handleDownload = () => {
        if (!result) return;
        const link = document.createElement("a");
        link.href = result.wavUrl;
        const baseName = files[0]?.name.replace(/\.[^/.]+$/, "") || "encrypted";
        link.download = `${baseName}_encrypted.wav`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="min-h-screen pb-12 relative z-10">
            {/* Header */}
            <header className="sticky top-0 z-50 border-b border-border/30 glass-panel backdrop-blur-xl">
                <div className="container flex h-20 items-center justify-between px-4">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => navigate("/")}
                            className="rounded-xl p-2 hover:bg-secondary/80 transition-colors duration-300"
                            aria-label="Back to home"
                        >
                            <ArrowLeftIcon size={20} className="text-muted-foreground" />
                        </button>
                        <div className="relative group">
                            <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-cyan-400 to-purple-500 blur-xl opacity-40 group-hover:opacity-60 transition-opacity duration-500" />
                            <div className="relative rounded-2xl bg-gradient-to-br from-cyan-400/10 to-purple-500/10 p-3 border border-cyan-400/20 group-hover:scale-110 transition-transform duration-500">
                                <AudioWaveIcon className="animate-float" size={28} />
                            </div>
                        </div>
                        <div>
                            <h1 className="text-xl font-bold tracking-tight">
                                <span className="audio-gradient-text">Image → Audio</span>
                            </h1>
                            <p className="hidden text-xs text-muted-foreground sm:block font-medium">
                                Encrypted audio encoding
                            </p>
                        </div>
                    </div>
                    <ThemeToggle />
                </div>
            </header>

            {/* Hero Section */}
            <section className="container px-4 pt-16 pb-10">
                <div className="mx-auto max-w-3xl text-center animate-fade-in">
                    <div className="mb-6 inline-flex items-center gap-2 rounded-full glass-panel border border-cyan-400/20 px-5 py-2 text-sm font-semibold text-cyan-400 animate-bounce-gentle">
                        <SparklesIcon size={18} />
                        <span>AES-256 encrypted audio encoding</span>
                    </div>
                    <h2 className="mb-6 text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
                        Hide your images inside{" "}
                        <span className="audio-gradient-text block mt-2">
                            encrypted audio
                        </span>
                    </h2>
                    <p className="text-lg text-muted-foreground leading-relaxed max-w-2xl mx-auto">
                        Transform any image into a compact audio file using military-grade
                        encryption. The original image can be perfectly reconstructed with
                        your passphrase.
                    </p>
                </div>
            </section>

            {/* Main Content */}
            <main className="container px-4">
                <div className="mx-auto max-w-4xl space-y-8">
                    {/* Upload Zone */}
                    <div className="animate-slide-up" style={{ animationDelay: "100ms" }}>
                        <UploadZone
                            files={files}
                            onFilesSelected={handleFilesSelected}
                            onRemoveFile={handleRemoveFile}
                            disabled={isProcessing}
                        />
                    </div>

                    {/* Passphrase Input */}
                    <div
                        className="space-y-2 animate-slide-up"
                        style={{ animationDelay: "200ms" }}
                    >
                        <label className="text-sm font-medium text-muted-foreground">
                            Encryption Passphrase
                        </label>
                        <SecretKeyInput
                            value={passphrase}
                            onChange={setPassphrase}
                            disabled={isProcessing}
                            placeholder="Enter a strong passphrase to encrypt..."
                        />
                        <p className="text-xs text-muted-foreground">
                            Remember this passphrase! You'll need it to recover your image from
                            the audio.
                        </p>
                    </div>

                    {/* Action Buttons */}
                    <div
                        className="flex flex-wrap gap-4 animate-slide-up"
                        style={{ animationDelay: "300ms" }}
                    >
                        <Button
                            onClick={handleEncode}
                            disabled={isProcessing || files.length === 0 || !passphrase.trim()}
                            size="lg"
                            className={cn(
                                "flex-1 gap-2.5 h-14 text-base font-bold transition-all duration-500 rounded-2xl relative overflow-hidden group",
                                "bg-gradient-to-r from-cyan-500 to-purple-500 hover:from-cyan-500/90 hover:to-purple-500/90 shadow-lg hover:shadow-2xl hover:scale-[1.02]"
                            )}
                        >
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                            <AudioWaveIcon size={20} />
                            <span className="relative z-10">Generate Encrypted Audio</span>
                        </Button>

                        {files.length > 0 && (
                            <Button
                                variant="outline"
                                size="lg"
                                onClick={handleClearAll}
                                disabled={isProcessing}
                                className="gap-2 h-14 rounded-2xl hover:bg-destructive/10 hover:text-destructive hover:border-destructive/50 transition-all duration-300"
                            >
                                <TrashIcon size={16} />
                                <span>Clear</span>
                            </Button>
                        )}
                    </div>

                    {/* Processing Progress */}
                    {isProcessing && progress && (
                        <div className="rounded-2xl glass-panel p-6 space-y-4 animate-scale-in">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-cyan-400/30 border-t-cyan-400" />
                                    <span className="text-sm font-semibold">
                                        {STAGE_LABELS[progress.stage] || "Processing..."}
                                    </span>
                                </div>
                                <span className="text-sm font-mono text-muted-foreground">
                                    {Math.round(progress.overallProgress)}%
                                </span>
                            </div>
                            <div className="h-3 rounded-full bg-secondary/50 overflow-hidden">
                                <div
                                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-purple-500 transition-all duration-300 progress-stripe"
                                    style={{ width: `${progress.overallProgress}%` }}
                                />
                            </div>
                            {/* Pipeline stages */}
                            <div className="grid grid-cols-4 gap-2 text-xs">
                                {["reading", "compressing", "encrypting", "encoding"].map(
                                    (stage, i) => (
                                        <div
                                            key={stage}
                                            className={cn(
                                                "text-center py-2 rounded-lg transition-all duration-300",
                                                progress.stage === stage
                                                    ? "bg-cyan-400/10 text-cyan-400 font-semibold"
                                                    : progress.overallProgress >
                                                        [10, 30, 50, 100][i]
                                                        ? "text-muted-foreground/60 line-through"
                                                        : "text-muted-foreground/40"
                                            )}
                                        >
                                            {["Read", "Compress", "Encrypt", "Encode"][i]}
                                        </div>
                                    )
                                )}
                            </div>
                        </div>
                    )}

                    {/* Results */}
                    {result && !isProcessing && (
                        <div className="space-y-6 animate-slide-up">
                            <h3 className="text-xl font-semibold">
                                <span className="audio-gradient-text">Encoded Audio</span>
                            </h3>

                            {/* Spectrogram */}
                            <SpectrogramVisualizer
                                audioData={result.audioData}
                                sampleRate={SAMPLE_RATE}
                            />

                            {/* Stats Cards */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                {[
                                    {
                                        label: "Original",
                                        value: formatFileSize(result.originalSize),
                                        icon: "📷",
                                    },
                                    {
                                        label: "Compressed",
                                        value: formatFileSize(result.compressedSize),
                                        icon: "📦",
                                    },
                                    {
                                        label: "Audio",
                                        value: formatFileSize(result.audioSize),
                                        icon: "🎵",
                                    },
                                    {
                                        label: "Duration",
                                        value: formatDuration(result.duration),
                                        icon: "⏱️",
                                    },
                                ].map((stat) => (
                                    <div
                                        key={stat.label}
                                        className="rounded-xl glass-panel p-4 text-center hover:scale-105 transition-all duration-300"
                                    >
                                        <div className="text-2xl mb-1">{stat.icon}</div>
                                        <p className="text-xs text-muted-foreground font-medium">
                                            {stat.label}
                                        </p>
                                        <p className="text-sm font-bold mt-1">{stat.value}</p>
                                    </div>
                                ))}
                            </div>

                            {/* Audio Player */}
                            <div className="rounded-2xl glass-panel p-6">
                                <audio
                                    controls
                                    src={result.wavUrl}
                                    className="w-full mb-4"
                                    style={{ height: "48px" }}
                                />
                                <div className="flex gap-3">
                                    <Button
                                        onClick={handleDownload}
                                        className="flex-1 gap-2 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-500 hover:from-cyan-500/90 hover:to-purple-500/90 hover:scale-[1.02] transition-all duration-300"
                                    >
                                        <DownloadIcon size={18} />
                                        Download WAV
                                    </Button>
                                    <Button
                                        variant="outline"
                                        onClick={() => navigate("/audio-decode")}
                                        className="gap-2 rounded-xl hover:border-cyan-400/50 hover:text-cyan-400 transition-all duration-300"
                                    >
                                        <LockIcon size={16} />
                                        Decode Audio
                                    </Button>
                                </div>
                            </div>

                            {/* Compression ratio */}
                            <div className="rounded-xl glass-panel p-4 flex items-center justify-between text-sm">
                                <span className="text-muted-foreground">Compression ratio</span>
                                <span className="font-bold audio-gradient-text">
                                    {((1 - result.compressedSize / result.originalSize) * 100).toFixed(1)}% reduced
                                </span>
                            </div>
                        </div>
                    )}

                    {/* Features */}
                    {files.length === 0 && !result && (
                        <div
                            className="grid gap-4 pt-8 sm:grid-cols-3 animate-slide-up"
                            style={{ animationDelay: "400ms" }}
                        >
                            {[
                                {
                                    icon: LockIcon,
                                    title: "AES-256 Encryption",
                                    description:
                                        "Military-grade encryption with PBKDF2 key derivation",
                                },
                                {
                                    icon: AudioWaveIcon,
                                    title: "Compact Audio",
                                    description:
                                        "High-density multi-tone encoding for minimal file size",
                                },
                                {
                                    icon: ShieldIcon,
                                    title: "Lossless Recovery",
                                    description:
                                        "Bit-perfect image reconstruction with correct passphrase",
                                },
                            ].map((feature) => (
                                <div
                                    key={feature.title}
                                    className="rounded-2xl glass-panel p-7 text-center hover:scale-105 hover:audio-glow-effect transition-all duration-500 group cursor-default"
                                >
                                    <div className="relative mx-auto mb-5 w-fit">
                                        <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-cyan-400 to-purple-500 blur-xl opacity-0 group-hover:opacity-40 transition-opacity duration-500" />
                                        <div className="relative rounded-2xl bg-gradient-to-br from-cyan-400/10 to-purple-500/10 p-4 border border-cyan-400/20">
                                            <feature.icon className="text-cyan-400" size={28} />
                                        </div>
                                    </div>
                                    <h3 className="mb-3 font-bold text-lg">{feature.title}</h3>
                                    <p className="text-sm text-muted-foreground leading-relaxed">
                                        {feature.description}
                                    </p>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
};

export default AudioEncryptPage;
