import { useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { ShieldIcon, LockIcon, UnlockIcon, DownloadIcon, TrashIcon, SparklesIcon, AudioWaveIcon, HeadphonesIcon } from "@/components/CustomIcons";
import { ThemeToggle } from "@/components/ThemeToggle";
import { UploadZone } from "@/components/UploadZone";
import { SecretKeyInput } from "@/components/SecretKeyInput";
import { ModeToggle } from "@/components/ModeToggle";
import { ProcessingProgress } from "@/components/ProcessingProgress";
import { ImageComparison } from "@/components/ImageComparison";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
  processImages,
  ProcessedImage,
  downloadAllImages,
} from "@/utils/imageEncryption";
import { cn } from "@/lib/utils";

const Index = () => {
  const [files, setFiles] = useState<File[]>([]);
  const [secretKey, setSecretKey] = useState("");
  const [mode, setMode] = useState<"encrypt" | "decrypt">("encrypt");
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentFileIndex, setCurrentFileIndex] = useState(0);
  const [processedImages, setProcessedImages] = useState<ProcessedImage[]>([]);
  const { toast } = useToast();

  const handleFilesSelected = useCallback((newFiles: File[]) => {
    setFiles((prev) => [...prev, ...newFiles]);
    setProcessedImages([]);
  }, []);

  const handleRemoveFile = useCallback((index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const handleClearAll = useCallback(() => {
    setFiles([]);
    setProcessedImages([]);
    setSecretKey("");
    setProgress(0);
  }, []);

  const handleProcess = async () => {
    if (files.length === 0) {
      toast({
        title: "No images selected",
        description: "Please upload at least one image to process.",
        variant: "destructive",
      });
      return;
    }

    if (!secretKey.trim()) {
      toast({
        title: "Secret key required",
        description: "Please enter a secret key for encryption/decryption.",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    setProgress(0);
    setCurrentFileIndex(0);
    setProcessedImages([]);

    try {
      const results = await processImages(files, secretKey, mode, (fileIndex, fileProgress) => {
        setCurrentFileIndex(fileIndex);
        const overallProgress = ((fileIndex + fileProgress / 100) / files.length) * 100;
        setProgress(overallProgress);
      });

      setProcessedImages(results);
      setProgress(100);

      toast({
        title: mode === "encrypt" ? "Encryption complete!" : "Decryption complete!",
        description: `Successfully processed ${results.length} image${results.length > 1 ? "s" : ""}.`,
      });
    } catch (error) {
      toast({
        title: "Processing failed",
        description: error instanceof Error ? error.message : "An unexpected error occurred.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadAll = async () => {
    const prefix = mode === "encrypt" ? "encrypted" : "decrypted";
    await downloadAllImages(processedImages, prefix);
    toast({
      title: "Download started",
      description: `Downloading ${processedImages.length} images...`,
    });
  };

  return (
    <div className="min-h-screen pb-12 relative z-10">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border/30 glass-panel backdrop-blur-xl">
        <div className="container flex h-20 items-center justify-between px-4">
          <div className="flex items-center gap-4">
            <div className="relative group">
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-primary to-purple-500 blur-xl opacity-40 group-hover:opacity-60 transition-opacity duration-500" />
              <div className="relative rounded-2xl bg-gradient-to-br from-primary/10 to-purple-500/10 p-3 border border-primary/20 group-hover:scale-110 transition-transform duration-500">
                <ShieldIcon className="text-primary animate-float" size={28} />
              </div>
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">
                <span className="gradient-text">Secure Image Vault</span>
              </h1>
              <p className="hidden text-xs text-muted-foreground sm:block font-medium">
                Pixel-level encryption
              </p>
            </div>
          </div>
          <ThemeToggle />
        </div>
      </header>

      {/* Hero Section */}
      <section className="container px-4 pt-16 pb-10">
        <div className="mx-auto max-w-3xl text-center animate-fade-in">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full glass-panel border border-primary/20 px-5 py-2 text-sm font-semibold text-primary animate-bounce-gentle">
            <SparklesIcon size={18} />
            <span>Client-side pixel encryption</span>
          </div>
          <h2 className="mb-6 text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
            Protect your images with{" "}
            <span className="gradient-text block mt-2">unbreakable encryption</span>
          </h2>
          <p className="text-lg text-muted-foreground leading-relaxed max-w-2xl mx-auto">
            Transform your images into unreadable noise using a secret key.
            Fully reversible, zero quality loss, entirely in your browser.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <main className="container px-4">
        <div className="mx-auto max-w-4xl space-y-8">
          {/* Mode Toggle */}
          <div className="animate-slide-up" style={{ animationDelay: "100ms" }}>
            <ModeToggle mode={mode} onChange={setMode} disabled={isProcessing} />
          </div>

          {/* Upload Zone */}
          <div className="animate-slide-up" style={{ animationDelay: "200ms" }}>
            <UploadZone
              files={files}
              onFilesSelected={handleFilesSelected}
              onRemoveFile={handleRemoveFile}
              disabled={isProcessing}
            />
          </div>

          {/* Secret Key Input */}
          <div className="space-y-2 animate-slide-up" style={{ animationDelay: "300ms" }}>
            <label className="text-sm font-medium text-muted-foreground">
              Secret Key
            </label>
            <SecretKeyInput
              value={secretKey}
              onChange={setSecretKey}
              disabled={isProcessing}
              placeholder={
                mode === "encrypt"
                  ? "Enter a secret key to encrypt..."
                  : "Enter the same key used for encryption..."
              }
            />
            <p className="text-xs text-muted-foreground">
              {mode === "encrypt"
                ? "Remember this key! You'll need it to decrypt your images."
                : "Use the exact same key that was used to encrypt the images."}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-4 animate-slide-up" style={{ animationDelay: "400ms" }}>
            <Button
              onClick={handleProcess}
              disabled={isProcessing || files.length === 0 || !secretKey.trim()}
              size="lg"
              className={cn(
                "flex-1 gap-2.5 h-14 text-base font-bold transition-all duration-500 rounded-2xl relative overflow-hidden group",
                mode === "encrypt"
                  ? "bg-gradient-to-r from-primary to-purple-500 hover:from-primary/90 hover:to-purple-500/90 shadow-lg hover:shadow-2xl hover:scale-[1.02]"
                  : "bg-gradient-to-r from-success to-emerald-500 hover:from-success/90 hover:to-emerald-500/90 shadow-lg hover:shadow-2xl hover:scale-[1.02]"
              )}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
              {mode === 'encrypt' ? (
                <>
                  <LockIcon size={20} />
                  <span className="relative z-10">Encrypt Images</span>
                </>
              ) : (
                <>
                  <UnlockIcon size={20} />
                  <span className="relative z-10">Decrypt Images</span>
                </>
              )}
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
                <span>Clear All</span>
              </Button>
            )}
          </div>

          {/* Processing Progress */}
          {isProcessing && (
            <ProcessingProgress
              progress={progress}
              mode={mode}
              currentFile={files[currentFileIndex]?.name || ""}
              totalFiles={files.length}
              currentIndex={currentFileIndex}
            />
          )}

          {/* Results */}
          {processedImages.length > 0 && !isProcessing && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold">
                  {mode === "encrypt" ? "Encrypted" : "Decrypted"} Results
                </h3>
                {processedImages.length > 1 && (
                  <Button onClick={handleDownloadAll} variant="secondary" className="gap-2 rounded-xl hover:scale-105 transition-all duration-300">
                    <DownloadIcon size={16} />
                    Download All ({processedImages.length})
                  </Button>
                )}
              </div>

              <div className="space-y-4">
                {processedImages.map((image, index) => (
                  <ImageComparison
                    key={image.id}
                    image={image}
                    mode={mode}
                    index={index}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Features */}
          {files.length === 0 && processedImages.length === 0 && (
            <div className="grid gap-4 pt-8 sm:grid-cols-3 animate-slide-up" style={{ animationDelay: "500ms" }}>
              {[
                {
                  icon: LockIcon,
                  title: "Pixel-Level Security",
                  description: "Every RGB value is mathematically transformed",
                },
                {
                  icon: SparklesIcon,
                  title: "Zero Quality Loss",
                  description: "Perfect reconstruction with the right key",
                },
                {
                  icon: ShieldIcon,
                  title: "Client-Side Only",
                  description: "Your images never leave your browser",
                },
              ].map((feature, i) => (
                <div
                  key={feature.title}
                  className="rounded-2xl glass-panel p-7 text-center hover:scale-105 hover:glow-effect transition-all duration-500 group cursor-default"
                >
                  <div className="relative mx-auto mb-5 w-fit">
                    <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-primary to-purple-500 blur-xl opacity-0 group-hover:opacity-40 transition-opacity duration-500" />
                    <div className="relative rounded-2xl bg-gradient-to-br from-primary/10 to-purple-500/10 p-4 border border-primary/20">
                      <feature.icon className="text-primary" size={28} />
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

          {/* Audio Encryption Feature */}
          {files.length === 0 && processedImages.length === 0 && (
            <div className="pt-6 animate-slide-up" style={{ animationDelay: "600ms" }}>
              <div className="text-center mb-6">
                <h3 className="text-2xl font-bold tracking-tight">
                  <span className="audio-gradient-text">Audio Encryption</span>
                </h3>
                <p className="text-sm text-muted-foreground mt-2">
                  Hide your images inside encrypted audio files
                </p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Link
                  to="/audio-encode"
                  className="group rounded-2xl glass-panel p-6 hover:scale-[1.03] hover:audio-glow-effect transition-all duration-500 cursor-pointer block no-underline"
                >
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-cyan-400 to-purple-500 blur-xl opacity-0 group-hover:opacity-50 transition-opacity duration-500" />
                      <div className="relative rounded-2xl bg-gradient-to-br from-cyan-400/10 to-purple-500/10 p-4 border border-cyan-400/20">
                        <AudioWaveIcon size={28} />
                      </div>
                    </div>
                    <div className="flex-1">
                      <h4 className="font-bold text-lg audio-gradient-text">Image → Audio</h4>
                      <p className="text-sm text-muted-foreground mt-1">
                        Encrypt and encode images into compact audio files
                      </p>
                    </div>
                    <div className="text-muted-foreground/40 group-hover:text-cyan-400 group-hover:translate-x-1 transition-all duration-300 text-xl">
                      →
                    </div>
                  </div>
                </Link>

                <Link
                  to="/audio-decode"
                  className="group rounded-2xl glass-panel p-6 hover:scale-[1.03] hover:decode-glow-effect transition-all duration-500 cursor-pointer block no-underline"
                >
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-emerald-400 to-cyan-500 blur-xl opacity-0 group-hover:opacity-50 transition-opacity duration-500" />
                      <div className="relative rounded-2xl bg-gradient-to-br from-emerald-400/10 to-cyan-500/10 p-4 border border-emerald-400/20">
                        <HeadphonesIcon size={28} />
                      </div>
                    </div>
                    <div className="flex-1">
                      <h4 className="font-bold text-lg decode-gradient-text">Audio → Image</h4>
                      <p className="text-sm text-muted-foreground mt-1">
                        Recover original images from encrypted audio files
                      </p>
                    </div>
                    <div className="text-muted-foreground/40 group-hover:text-emerald-400 group-hover:translate-x-1 transition-all duration-300 text-xl">
                      →
                    </div>
                  </div>
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Index;
