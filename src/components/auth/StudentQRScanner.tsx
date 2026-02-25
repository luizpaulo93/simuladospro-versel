import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, X, AlertCircle, Loader2 } from 'lucide-react';

interface StudentQRScannerProps {
    onScan: (qrData: string) => void;
    onClose: () => void;
}

const StudentQRScanner: React.FC<StudentQRScannerProps> = ({ onScan, onClose }) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [hasError, setHasError] = useState(false);
    const [isInitializing, setIsInitializing] = useState(true);

    useEffect(() => {
        let stream: MediaStream | null = null;
        let animationFrameId: number;

        const startCamera = async () => {
            try {
                stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: "environment", width: { ideal: 640 }, height: { ideal: 480 } }
                });

                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    videoRef.current.setAttribute("playsinline", "true"); // required to tell iOS safari we don't want fullscreen
                    await videoRef.current.play();
                    setIsInitializing(false);
                    requestAnimationFrame(tick);
                }
            } catch (err) {
                console.error("Erro ao acessar câmera:", err);
                setHasError(true);
                setIsInitializing(false);
            }
        };

        const tick = () => {
            if (videoRef.current && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
                if (canvasRef.current) {
                    const canvas = canvasRef.current;
                    const video = videoRef.current;
                    canvas.height = video.videoHeight;
                    canvas.width = video.videoWidth;

                    const ctx = canvas.getContext("2d");
                    if (ctx) {
                        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                        const code = jsQR(imageData.data, imageData.width, imageData.height, {
                            inversionAttempts: "dontInvert",
                        });

                        if (code) {
                            console.log("QR Code Encontrado", code.data);
                            onScan(code.data);
                            return; // Stop scanning once found
                        }
                    }
                }
            }
            animationFrameId = requestAnimationFrame(tick);
        };

        startCamera();

        return () => {
            if (animationFrameId) cancelAnimationFrame(animationFrameId);
            if (stream) {
                stream.getTracks().forEach(track => track.stop());
            }
        };
    }, [onScan]);

    return (
        <div className="fixed inset-0 z-50 bg-black flex flex-col items-center justify-center">
            {/* Header / Controle */}
            <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center z-10 bg-gradient-to-b from-black/80 to-transparent">
                <h3 className="text-white font-bold text-lg flex items-center gap-2">
                    <Camera className="w-5 h-5" /> Escanear Cartão
                </h3>
                <button
                    onClick={onClose}
                    className="p-2 bg-white/20 text-white rounded-full hover:bg-white/30 transition-colors"
                >
                    <X className="w-6 h-6" />
                </button>
            </div>

            {/* Viewfinder da Câmera */}
            <div className="relative w-full max-w-md aspect-[3/4] bg-gray-900 rounded-3xl overflow-hidden shadow-2xl">
                {isInitializing && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-white z-10">
                        <Loader2 className="w-8 h-8 animate-spin text-primary mb-2" />
                        <p className="font-medium animate-pulse">Iniciando câmera...</p>
                    </div>
                )}

                {hasError && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-white z-10 p-6 text-center bg-gray-900">
                        <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
                        <p className="font-bold text-lg mb-2">Câmera indisponível</p>
                        <p className="text-gray-400 text-sm">Verifique as permissões do navegador ou adicione 'https://' caso esteja acessando por ip local.</p>
                        <button onClick={onClose} className="mt-6 px-6 py-2 bg-white text-gray-900 font-bold rounded-lg">Voltar</button>
                    </div>
                )}

                <video
                    ref={videoRef}
                    className="absolute inset-0 w-full h-full object-cover"
                ></video>
                <canvas ref={canvasRef} className="hidden"></canvas>

                {/* Overlay Guideline */}
                {!hasError && !isInitializing && (
                    <div className="absolute inset-0 pointer-events-none">
                        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-64 h-64 border-2 border-primary/80 rounded-3xl z-20">
                            {/* Animação de scanner */}
                            <div className="w-full h-0.5 bg-primary/80 absolute top-0 left-0 animate-[scan_2s_ease-in-out_infinite]"></div>
                        </div>
                        <div className="absolute bottom-8 left-0 right-0 text-center z-20">
                            <p className="text-white font-medium drop-shadow-md text-sm bg-black/40 inline-block px-4 py-1.5 rounded-full">
                                Centralize o QR Code do cartão
                            </p>
                        </div>
                    </div>
                )}
            </div>

            <style>{`
                @keyframes scan {
                    0% { top: 0; }
                    50% { top: 100%; }
                    100% { top: 0; }
                }
            `}</style>
        </div>
    );
};

export default StudentQRScanner;
