import { useRef, useEffect } from "react";

interface SpectrogramVisualizerProps {
    audioData: Float32Array | null;
    sampleRate: number;
    className?: string;
}

export function SpectrogramVisualizer({
    audioData,
    sampleRate,
    className = "",
}: SpectrogramVisualizerProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || !audioData || audioData.length === 0) return;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        ctx.scale(dpr, dpr);

        const width = rect.width;
        const height = rect.height;

        // Clear canvas
        ctx.fillStyle = "rgba(0, 0, 0, 0)";
        ctx.clearRect(0, 0, width, height);

        // Draw waveform
        drawWaveform(ctx, audioData, width, height);

        // Draw frequency bars overlay
        drawFrequencyBars(ctx, audioData, sampleRate, width, height);
    }, [audioData, sampleRate]);

    return (
        <div className={`relative rounded-2xl glass-panel overflow-hidden ${className}`}>
            <div className="absolute inset-0 bg-gradient-to-br from-cyan-950/50 via-purple-950/30 to-teal-950/50" />
            <canvas
                ref={canvasRef}
                className="relative z-10 w-full"
                style={{ height: "200px" }}
            />
            {/* Animated scan line */}
            {audioData && audioData.length > 0 && (
                <div className="absolute inset-0 z-20 pointer-events-none overflow-hidden">
                    <div className="w-px h-full bg-gradient-to-b from-transparent via-cyan-400 to-transparent animate-spectrogram-scan opacity-60" />
                </div>
            )}
            {/* Grid lines */}
            <div className="absolute inset-0 z-5 pointer-events-none">
                <div className="h-full w-full" style={{
                    backgroundImage: `
            linear-gradient(to right, rgba(6, 182, 212, 0.05) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(6, 182, 212, 0.05) 1px, transparent 1px)
          `,
                    backgroundSize: "10% 25%",
                }} />
            </div>
        </div>
    );
}

function drawWaveform(
    ctx: CanvasRenderingContext2D,
    data: Float32Array,
    width: number,
    height: number
) {
    const step = Math.max(1, Math.floor(data.length / width));
    const midY = height / 2;

    // Draw filled waveform
    ctx.beginPath();
    ctx.moveTo(0, midY);

    for (let x = 0; x < width; x++) {
        const dataIdx = Math.floor((x / width) * data.length);
        let min = Infinity;
        let max = -Infinity;

        for (let j = 0; j < step && dataIdx + j < data.length; j++) {
            const sample = data[dataIdx + j];
            if (sample < min) min = sample;
            if (sample > max) max = sample;
        }

        const yTop = midY + min * midY * 0.85;
        ctx.lineTo(x, yTop);
    }

    for (let x = width - 1; x >= 0; x--) {
        const dataIdx = Math.floor((x / width) * data.length);
        let max = -Infinity;

        for (let j = 0; j < step && dataIdx + j < data.length; j++) {
            const sample = data[dataIdx + j];
            if (sample > max) max = sample;
        }

        const yBottom = midY + max * midY * 0.85;
        ctx.lineTo(x, yBottom);
    }

    ctx.closePath();

    // Gradient fill
    const gradient = ctx.createLinearGradient(0, 0, width, 0);
    gradient.addColorStop(0, "rgba(6, 182, 212, 0.4)");
    gradient.addColorStop(0.5, "rgba(139, 92, 246, 0.4)");
    gradient.addColorStop(1, "rgba(20, 184, 166, 0.4)");
    ctx.fillStyle = gradient;
    ctx.fill();

    // Center line
    ctx.beginPath();
    ctx.moveTo(0, midY);
    for (let x = 0; x < width; x++) {
        const dataIdx = Math.floor((x / width) * data.length);
        let sum = 0;
        let count = 0;
        for (let j = 0; j < step && dataIdx + j < data.length; j++) {
            sum += data[dataIdx + j];
            count++;
        }
        const avg = count > 0 ? sum / count : 0;
        ctx.lineTo(x, midY + avg * midY * 0.85);
    }

    const lineGradient = ctx.createLinearGradient(0, 0, width, 0);
    lineGradient.addColorStop(0, "#06B6D4");
    lineGradient.addColorStop(0.5, "#8B5CF6");
    lineGradient.addColorStop(1, "#14B8A6");
    ctx.strokeStyle = lineGradient;
    ctx.lineWidth = 1.5;
    ctx.stroke();
}

function drawFrequencyBars(
    ctx: CanvasRenderingContext2D,
    data: Float32Array,
    _sampleRate: number,
    width: number,
    height: number
) {
    // Simple RMS-based energy bars
    const numBars = 64;
    const barWidth = width / numBars;
    const samplesPerBar = Math.floor(data.length / numBars);

    for (let i = 0; i < numBars; i++) {
        let rms = 0;
        const start = i * samplesPerBar;
        for (let j = 0; j < samplesPerBar && start + j < data.length; j++) {
            rms += data[start + j] ** 2;
        }
        rms = Math.sqrt(rms / samplesPerBar);

        const barHeight = rms * height * 2;
        const x = i * barWidth;
        const y = height - barHeight;

        const gradient = ctx.createLinearGradient(x, height, x, y);
        gradient.addColorStop(0, "rgba(6, 182, 212, 0.15)");
        gradient.addColorStop(1, "rgba(139, 92, 246, 0.05)");
        ctx.fillStyle = gradient;
        ctx.fillRect(x + 1, y, barWidth - 2, barHeight);
    }
}
