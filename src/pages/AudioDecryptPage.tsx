import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
    HeadphonesIcon,
    UnlockIcon,
    DownloadIcon,
    ArrowLeftIcon,
    SparklesIcon,
    AudioWaveIcon,
    ShieldIcon,
    ImageIcon,
    TrashIcon,
} from "@/components/CustomIcons";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AudioUploadZone } from "@/components/AudioUploadZone";
import { SecretKeyInput } from "@/components/SecretKeyInput";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
    decodeAudioToImage,
    formatFileSize,
    PipelineProgress,
} from "@/utils/audioEncryption";
import { cn } from "@/lib/utils";

const STAGE_LABELS: Record<string, string> = {
    reading: "Reading audio file...",
    decoding: "Decoding audio signal...",
    decrypting: "Decrypting with AES-256...",
    decompressing: "Decompressing data...",
    reconstructing: "Reconstructing image...",
};

const AudioDecryptPage = () => {
    const navigate = useNavigate();
    const [audioFile, setAudioFile] = useState<File | null>(null);
    const [passphrase, setPassphrase] = useState("");
    const [isProcessing, setIsProcessing] = useState(false);
    const [progress, setProgress] = useState<PipelineProgress | null>(null);
    const [result, setResult] = useState<{
        imageUrl: string;
        imageBlob: Blob;
        fileName: string;
        mimeType: string;
    } | null>(null);
    const { toast } = useToast();

    const handleFileSelected = useCallback((file: File) => {
        setAudioFile(file);
        setResult(null);
    }, []);

    const handleRemoveFile = useCallback(() => {
        setAudioFile(null);
        setResult(null);
    }, []);

    const handleClearAll = useCallback(() => {
        setAudioFile(null);
        setResult(null);
        setPassphrase("");
        setProgress(null);
    }, []);

    const handleDecode = async () => {
        if (!audioFile) {
            toast({
                title: "No audio file selected",
                description: "Please upload a WAV file to decode.",
                variant: "destructive",
            });
            return;
        }
        if (!passphrase.trim()) {
            toast({
                title: "Passphrase required",
                description: "Please enter the passphrase used during encryption.",
                variant: "destructive",
            });
            return;
        }

        setIsProcessing(true);
        setProgress(null);
        setResult(null);

        try {
            const decResult = await decodeAudioToImage(
                audioFile,
                passphrase,
                (p) => setProgress(p)
            );

            setResult({
                imageUrl: decResult.imageUrl,
                imageBlob: decResult.imageBlob,
                fileName: decResult.fileName,
                mimeType: decResult.mimeType,
            });

            toast({
                title: "Image recovered successfully!",
                description: `Original image "${decResult.fileName}" restored perfectly.`,
            });
        } catch (error) {
            toast({
                title: "Decoding failed",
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
        link.href = result.imageUrl;
        link.download = result.fileName;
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
                            <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-emerald-400 to-cyan-500 blur-xl opacity-40 group-hover:opacity-60 transition-opacity duration-500" />
                            <div className="relative rounded-2xl bg-gradient-to-br from-emerald-400/10 to-cyan-500/10 p-3 border border-emerald-400/20 group-hover:scale-110 transition-transform duration-500">
                                <HeadphonesIcon className="animate-float" size={28} />
                            </div>
                        </div>
                        <div>
                            <h1 className="text-xl font-bold tracking-tight">
                                <span className="decode-gradient-text">Audio → Image</span>
                            </h1>
                            <p className="hidden text-xs text-muted-foreground sm:block font-medium">
                                Decrypt and recover
                            </p>
                        </div>
                    </div>
                    <ThemeToggle />
                </div>
            </header>

            {/* Hero Section */}
            <section className="container px-4 pt-16 pb-10">
                <div className="mx-auto max-w-3xl text-center animate-fade-in">
                    <div className="mb-6 inline-flex items-center gap-2 rounded-full glass-panel border border-emerald-400/20 px-5 py-2 text-sm font-semibold text-emerald-400 animate-bounce-gentle">
                        <SparklesIcon size={18} />
                        <span>Lossless image recovery</span>
                    </div>
                    <h2 className="mb-6 text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
                        Recover your images from{" "}
                        <span className="decode-gradient-text block mt-2">
                            encrypted audio
                        </span>
                    </h2>
                    <p className="text-lg text-muted-foreground leading-relaxed max-w-2xl mx-auto">
                        Upload an encrypted WAV file and enter your passphrase to
                        perfectly reconstruct the original image — bit-for-bit identical.
                    </p>
                </div>
            </section>

            {/* Main Content */}
            <main className="container px-4">
                <div className="mx-auto max-w-4xl space-y-8">
                    {/* Upload Zone */}
                    <div className="animate-slide-up" style={{ animationDelay: "100ms" }}>
                        <AudioUploadZone
                            file={audioFile}
                            onFileSelected={handleFileSelected}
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
                            Decryption Passphrase
                        </label>
                        <SecretKeyInput
                            value={passphrase}
                            onChange={setPassphrase}
                            disabled={isProcessing}
                            placeholder="Enter the passphrase used during encryption..."
                        />
                        <p className="text-xs text-muted-foreground">
                            Use the exact same passphrase that was used to encrypt the image.
                        </p>
                    </div>

                    {/* Action Buttons */}
                    <div
                        className="flex flex-wrap gap-4 animate-slide-up"
                        style={{ animationDelay: "300ms" }}
                    >
                        <Button
                            onClick={handleDecode}
                            disabled={isProcessing || !audioFile || !passphrase.trim()}
                            size="lg"
                            className={cn(
                                "flex-1 gap-2.5 h-14 text-base font-bold transition-all duration-500 rounded-2xl relative overflow-hidden group",
                                "bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-500/90 hover:to-cyan-500/90 shadow-lg hover:shadow-2xl hover:scale-[1.02]"
                            )}
                        >
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                            <HeadphonesIcon size={20} />
                            <span className="relative z-10">Recover Original Image</span>
                        </Button>

                        {audioFile && (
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
                                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-emerald-400/30 border-t-emerald-400" />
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
                                    className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-500 transition-all duration-300 progress-stripe"
                                    style={{ width: `${progress.overallProgress}%` }}
                                />
                            </div>
                            <div className="grid grid-cols-5 gap-2 text-xs">
                                {[
                                    "reading",
                                    "decoding",
                                    "decrypting",
                                    "decompressing",
                                    "reconstructing",
                                ].map((stage, i) => (
                                    <div
                                        key={stage}
                                        className={cn(
                                            "text-center py-2 rounded-lg transition-all duration-300",
                                            progress.stage === stage
                                                ? "bg-emerald-400/10 text-emerald-400 font-semibold"
                                                : progress.overallProgress > [10, 50, 70, 85, 100][i]
                                                    ? "text-muted-foreground/60 line-through"
                                                    : "text-muted-foreground/40"
                                        )}
                                    >
                                        {["Read", "Decode", "Decrypt", "Expand", "Build"][i]}
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Results */}
                    {result && !isProcessing && (
                        <div className="space-y-6 animate-slide-up">
                            <h3 className="text-xl font-semibold">
                                <span className="decode-gradient-text">
                                    Recovered Image
                                </span>
                            </h3>

                            {/* Image Preview */}
                            <div className="rounded-2xl glass-panel overflow-hidden">
                                <div className="relative aspect-auto max-h-[500px] overflow-hidden bg-black/10 flex items-center justify-center">
                                    <img
                                        src={result.imageUrl}
                                        alt="Recovered image"
                                        className="max-w-full max-h-[500px] object-contain"
                                    />
                                </div>

                                <div className="p-6 space-y-4">
                                    {/* File Info */}
                                    <div className="flex items-center gap-3">
                                        <div className="rounded-lg bg-gradient-to-br from-emerald-400/20 to-cyan-500/20 p-2 border border-emerald-400/20">
                                            <ImageIcon size={20} className="text-emerald-400" />
                                        </div>
                                        <div>
                                            <p className="font-semibold">{result.fileName}</p>
                                            <p className="text-xs text-muted-foreground">
                                                {formatFileSize(result.imageBlob.size)} •{" "}
                                                {result.mimeType}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Actions */}
                                    <div className="flex gap-3">
                                        <Button
                                            onClick={handleDownload}
                                            className="flex-1 gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-500/90 hover:to-cyan-500/90 hover:scale-[1.02] transition-all duration-300"
                                        >
                                            <DownloadIcon size={18} />
                                            Download Image
                                        </Button>
                                        <Button
                                            variant="outline"
                                            onClick={() => navigate("/audio-encode")}
                                            className="gap-2 rounded-xl hover:border-emerald-400/50 hover:text-emerald-400 transition-all duration-300"
                                        >
                                            <AudioWaveIcon size={16} />
                                            Encode Another
                                        </Button>
                                    </div>
                                </div>
                            </div>

                            {/* Integrity Badge */}
                            <div className="rounded-xl glass-panel p-4 flex items-center gap-3 border border-emerald-400/20">
                                <div className="rounded-full bg-emerald-400/20 p-2">
                                    <ShieldIcon size={18} className="text-emerald-400" />
                                </div>
                                <div>
                                    <p className="text-sm font-semibold text-emerald-400">
                                        Integrity Verified
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        AES-GCM authentication passed — image is bit-identical to
                                        the original
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Features */}
                    {!audioFile && !result && (
                        <div
                            className="grid gap-4 pt-8 sm:grid-cols-3 animate-slide-up"
                            style={{ animationDelay: "400ms" }}
                        >
                            {[
                                {
                                    icon: HeadphonesIcon,
                                    title: "Audio Decoding",
                                    description:
                                        "Frequency analysis extracts data from audio signal",
                                },
                                {
                                    icon: UnlockIcon,
                                    title: "AES-256 Decryption",
                                    description:
                                        "Authenticated decryption verifies data integrity",
                                },
                                {
                                    icon: ImageIcon,
                                    title: "Perfect Recovery",
                                    description:
                                        "Original image reconstructed with zero quality loss",
                                },
                            ].map((feature) => (
                                <div
                                    key={feature.title}
                                    className="rounded-2xl glass-panel p-7 text-center hover:scale-105 hover:decode-glow-effect transition-all duration-500 group cursor-default"
                                >
                                    <div className="relative mx-auto mb-5 w-fit">
                                        <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-emerald-400 to-cyan-500 blur-xl opacity-0 group-hover:opacity-40 transition-opacity duration-500" />
                                        <div className="relative rounded-2xl bg-gradient-to-br from-emerald-400/10 to-cyan-500/10 p-4 border border-emerald-400/20">
                                            <feature.icon className="text-emerald-400" size={28} />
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

export default AudioDecryptPage;
