import React, { useRef, useEffect, useState, useCallback } from 'react';
import jsQR from 'jsqr';
import { Camera, RefreshCw, CheckCircle, AlertCircle, X, Zap, ZapOff } from 'lucide-react';
import type { ScannerResult, ScannerStatus } from './types';
import { Student, Exam } from '../../../types';

// Web worker reference for OpenCV tasks
let cvWorker: Worker | null = null;

interface ScannerCameraProps {
    onScanSuccess: (result: ScannerResult) => void;
    onClose: () => void;
    students?: Student[];
    exams?: Exam[];
}

export const ScannerCamera: React.FC<ScannerCameraProps> = ({ onScanSuccess, onClose, students, exams }) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const workCanvasRef = useRef<HTMLCanvasElement>(null);
    const [hasPermission, setHasPermission] = useState<boolean>(false);
    const [status, setStatus] = useState<ScannerStatus>('idle');
    const [scannedCode, setScannedCode] = useState<string | null>(null);
    const [isAligned, setIsAligned] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const qrMissCountRef = useRef(0);

    // Flash/Torch states
    const [isFlashOn, setIsFlashOn] = useState(false);
    const [hasFlash, setHasFlash] = useState(false);
    const videoTrackRef = useRef<MediaStreamTrack | null>(null);

    // Initialize Web Worker
    useEffect(() => {
        cvWorker = new Worker(new URL('./worker/omrWorker.ts', import.meta.url), { type: 'module' });

        cvWorker.onmessage = (e) => {
            const { type, payload, error } = e.data;
            if (type === 'ALIGNMENT_SUCCESS') {
                setIsAligned(true);
            } else if (type === 'ALIGNMENT_FAILED') {
                setIsAligned(false);
            } else if (type === 'PROCESSING_SUCCESS') {
                setStatus('success');
                // If QR code was already scanned, payload.code already set.
                // If only barcode was read, resolve the identity from barcodePayload.
                const finalPayload = { ...payload };
                if (!finalPayload.code && payload.barcodeSyncOk && payload.barcodePayload !== null) {
                    const bp: number = payload.barcodePayload;
                    let foundStudent: Student | null = null;
                    let foundExam: Exam | null = null;

                    const hashFn = (str: string): number => {
                        let h = 0x811c9dc5;
                        for (let i = 0; i < str.length; i++) {
                            h ^= str.charCodeAt(i);
                            h = (h * 0x01000193) >>> 0;
                        }
                        return h;
                    };

                    // Search for matching hash pair
                    if (students && exams) {
                        for (const student of students) {
                            for (const exam of exams) {
                                if (hashFn(`${student.id}|${exam.id}`) === bp) {
                                    foundStudent = student;
                                    foundExam = exam;
                                    break;
                                }
                            }
                            if (foundStudent) break;
                        }
                    }

                    if (foundStudent && foundExam) {
                        // Reproduce the same format as QR Code: school.id|classId|exam.id|student.code
                        finalPayload.code = `${foundStudent.schoolId}|${foundStudent.classId}|${foundExam.id}|${foundStudent.code}`;
                    }
                }
                onScanSuccess(finalPayload);
            } else if (type === 'PROCESSING_ERROR') {
                console.error('OpenCV Worker Error:', error);
                setErrorMsg(error);
                setStatus('error');
            }
        };

        return () => {
            cvWorker?.terminate();
        };
    }, [onScanSuccess, students, exams]);

    // Start Camera
    useEffect(() => {
        let stream: MediaStream | null = null;
        const startCamera = async () => {
            try {
                // Tenta resolucao HD e camera traseira
                stream = await navigator.mediaDevices.getUserMedia({
                    video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }
                });
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                }
                setHasPermission(true);
                setStatus('scanning_qr');

                // Check for flash (torch) capabilities
                const track = stream.getVideoTracks()[0];
                videoTrackRef.current = track;
                const capabilities = track.getCapabilities();
                if (capabilities && (capabilities as any).torch) {
                    setHasFlash(true);
                }

            } catch (err) {
                console.warn('First camera attempt failed, trying fallback...', err);
                try {
                    // Fallback para qualquer resolucao na camera traseira
                    stream = await navigator.mediaDevices.getUserMedia({
                        video: { facingMode: 'environment' }
                    });
                    if (videoRef.current) {
                        videoRef.current.srcObject = stream;
                    }
                    setHasPermission(true);
                    setStatus('scanning_qr');

                    // Check for flash (torch) capabilities
                    const track = stream.getVideoTracks()[0];
                    videoTrackRef.current = track;
                    const capabilities = track.getCapabilities();
                    if (capabilities && (capabilities as any).torch) {
                        setHasFlash(true);
                    }

                } catch (fallbackErr) {
                    console.error('Error accessing fallback camera', fallbackErr);
                    setHasPermission(false);
                    setStatus('error');
                }
            }
        };
        startCamera();
        return () => {
            if (stream) {
                stream.getTracks().forEach(track => track.stop());
            }
        };
    }, []);

    const toggleFlash = useCallback(async () => {
        const track = videoTrackRef.current;
        if (track) {
            try {
                const newFlashState = !isFlashOn;
                await track.applyConstraints({
                    advanced: [{ torch: newFlashState }] as any
                });
                setIsFlashOn(newFlashState);
            } catch (error) {
                console.error("Failed to toggle flash", error);
            }
        }
    }, [isFlashOn]);

    // Frame Processing Loop (QR Code & Alignment Detection)
    useEffect(() => {
        let animationFrameId: number;
        let lastProcessTime = 0;

        const processFrame = (time: number) => {
            if (!videoRef.current || !canvasRef.current || !workCanvasRef.current || videoRef.current.readyState !== videoRef.current.HAVE_ENOUGH_DATA) {
                animationFrameId = requestAnimationFrame(processFrame);
                return;
            }

            // Throttle processing to ~10 FPS to save battery
            if (time - lastProcessTime < 100) {
                animationFrameId = requestAnimationFrame(processFrame);
                return;
            }
            lastProcessTime = time;

            const video = videoRef.current;
            const workCanvas = workCanvasRef.current;
            const workCtx = workCanvas.getContext('2d', { willReadFrequently: true });
            if (!workCtx) return;

            // Downscale to max 800px width for fast processing
            const scale = Math.min(1, 800 / video.videoWidth);
            workCanvas.width = video.videoWidth * scale;
            workCanvas.height = video.videoHeight * scale;

            workCtx.drawImage(video, 0, 0, workCanvas.width, workCanvas.height);
            const workImageData = workCtx.getImageData(0, 0, workCanvas.width, workCanvas.height);

            // 1. Scan for QR Code if we haven't found one yet
            if (!scannedCode) {
                const qrCode = jsQR(workImageData.data, workImageData.width, workImageData.height, {
                    inversionAttempts: "dontInvert",
                });

                if (qrCode) {
                    console.log("Found QR Code: ", qrCode.data);
                    // Expected format: escolaId-turmaId-simuladoId-alunoId
                    setScannedCode(qrCode.data);
                }
            }

            // 2. Check Alignment using Web Worker (Fast check on downscaled image)
            if (cvWorker && status === 'scanning_qr') {
                cvWorker.postMessage({
                    imageData: workImageData,
                    width: workCanvas.width,
                    height: workCanvas.height,
                    detectMarkersOnly: true
                });
            }

            // 3. Auto-Capture if Aligned (Wait 3 frames for QR fallback)
            if (isAligned && status === 'scanning_qr') {
                if (scannedCode) {
                    setStatus('processing');
                    setTimeout(() => triggerFullCapture(), 500);
                } else {
                    qrMissCountRef.current += 1;
                    if (qrMissCountRef.current > 3) {
                        setStatus('processing');
                        setTimeout(() => triggerFullCapture(), 500);
                    } else {
                        animationFrameId = requestAnimationFrame(processFrame);
                    }
                }
            } else {
                if (!isAligned) qrMissCountRef.current = 0;
                animationFrameId = requestAnimationFrame(processFrame);
            }
        };

        if (status === 'scanning_qr' || status === 'aligning') {
            animationFrameId = requestAnimationFrame(processFrame);
        }

        return () => cancelAnimationFrame(animationFrameId);
    }, [scannedCode, isAligned, status]);

    const triggerFullCapture = useCallback(() => {
        if (!canvasRef.current || !videoRef.current) return;
        setStatus('processing');

        const ctx = canvasRef.current.getContext('2d');
        if (!ctx) return;

        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        ctx.drawImage(videoRef.current, 0, 0, canvasRef.current.width, canvasRef.current.height);

        const imageData = ctx.getImageData(0, 0, canvasRef.current.width, canvasRef.current.height);

        // Try QR as final fallback
        let finalCode = scannedCode;
        if (!finalCode) {
            const qrCode = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: "dontInvert" });
            if (qrCode) {
                finalCode = qrCode.data;
                setScannedCode(qrCode.data);
            }
        }

        // Determine questionCount from exam if known via QR
        let questionCount = 90;
        if (finalCode && exams) {
            const parts = finalCode.split('|');
            const examId = parts.length >= 3 ? parts[2] : null;
            const exam = exams.find(e => e.id === examId);
            if (exam?.questionCount) questionCount = exam.questionCount;
        }

        cvWorker?.postMessage({
            imageData,
            width: canvasRef.current.width,
            height: canvasRef.current.height,
            detectMarkersOnly: false,
            code: finalCode,
            questionCount: questionCount,
        });
    }, [scannedCode, exams]);

    return (
        <div className="fixed inset-0 bg-black z-50 flex flex-col">
            {/* Header */}
            <div className="absolute top-0 inset-x-0 p-4 flex justify-between items-center z-10 bg-gradient-to-b from-black/70 to-transparent">
                <h2 className="text-white font-medium text-lg">Scanner de Cartão</h2>

                <div className="flex items-center gap-3">
                    {hasFlash && (
                        <button
                            onClick={toggleFlash}
                            className={`p-2 rounded-full transition-colors ${isFlashOn ? 'bg-yellow-400 text-black hover:bg-yellow-500' : 'bg-white/20 hover:bg-white/30 text-white'}`}
                            aria-label="Alternar Flash"
                        >
                            {isFlashOn ? <Zap size={24} /> : <ZapOff size={24} />}
                        </button>
                    )}

                    <button onClick={onClose} className="p-2 bg-white/20 rounded-full hover:bg-white/30 text-white transition-colors">
                        <X size={24} />
                    </button>
                </div>
            </div>

            {/* Main Camera View */}
            <div className="relative flex-1 bg-gray-900 overflow-hidden">
                {!hasPermission && status !== 'error' && (
                    <div className="absolute inset-0 flex items-center justify-center text-white">
                        Solicitando acesso à câmera...
                    </div>
                )}

                {status === 'error' && (
                    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/80 text-white p-6 text-center">
                        <AlertCircle size={48} className="text-red-500 mb-4" />
                        <p className="text-lg font-bold mb-2">Erro no Escaneamento</p>
                        <p className="text-base text-gray-300 font-medium mb-6">{errorMsg || "Verifique as permissões da câmera."}</p>

                        <button
                            onClick={() => {
                                setStatus('scanning_qr');
                                setErrorMsg(null);
                            }}
                            className="px-6 py-3 bg-white text-black font-bold rounded-lg"
                        >
                            Tentar Novamente
                        </button>
                    </div>
                )}

                <video
                    ref={videoRef}
                    className="absolute inset-0 w-full h-full object-cover"
                    autoPlay
                    playsInline
                    muted
                    {...({ 'webkit-playsinline': "true" } as any)}
                />
                <canvas ref={canvasRef} className="hidden" />
                <canvas ref={workCanvasRef} className="hidden" />

                {/* ZipGrade Style Overlay Grid (The Mask) */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    {/* Outer dark mask */}
                    <div className="absolute inset-0 bg-black/40" />

                    {/* The clear "window" for the paper */}
                    {(() => {
                        let borderColorClass = 'border-red-500';
                        if (status === 'success') borderColorClass = 'border-green-500';
                        else if (status === 'processing') borderColorClass = 'border-yellow-500';
                        else if (isAligned) borderColorClass = 'border-green-500';

                        return (
                            <div
                                className={`relative w-11/12 max-w-md aspect-[1/1.414] border-2 shadow-[0_0_0_100vw_rgba(0,0,0,0.6)] rounded-sm transition-colors duration-300 ${borderColorClass}`}
                            >
                                {/* 8 Targets (Corners + Midpoints) */}
                                <div className={`absolute -top-1 -left-1 w-8 h-8 border-t-4 border-l-4 transition-colors ${borderColorClass}`} />
                                <div className={`absolute -top-1 left-1/2 -translate-x-1/2 w-8 h-4 border-t-4 transition-colors ${borderColorClass}`} />
                                <div className={`absolute -top-1 -right-1 w-8 h-8 border-t-4 border-r-4 transition-colors ${borderColorClass}`} />

                                <div className={`absolute top-1/2 -translate-y-1/2 -left-1 w-4 h-8 border-l-4 transition-colors ${borderColorClass}`} />
                                <div className={`absolute top-1/2 -translate-y-1/2 -right-1 w-4 h-8 border-r-4 transition-colors ${borderColorClass}`} />

                                <div className={`absolute -bottom-1 -left-1 w-8 h-8 border-b-4 border-l-4 transition-colors ${borderColorClass}`} />
                                <div className={`absolute -bottom-1 left-1/2 -translate-x-1/2 w-8 h-4 border-b-4 transition-colors ${borderColorClass}`} />
                                <div className={`absolute -bottom-1 -right-1 w-8 h-8 border-b-4 border-r-4 transition-colors ${borderColorClass}`} />

                                {/* Guidance Text */}
                                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center shadow-inner">
                                    <div className="bg-black/60 backdrop-blur-sm px-4 py-2 rounded-xl mb-4 max-w-[260px]">
                                        <p className="text-white text-sm font-semibold">📄 Enquadre os 8 blocos pretos</p>
                                        <p className="text-white/60 text-xs mt-0.5">A captura ocorre automaticamente</p>
                                    </div>

                                    {/* QR Data Display */}
                                    {scannedCode && (
                                        (() => {
                                            const parts = scannedCode.split('-');
                                            const examId = parts.length >= 3 ? parts[2] : null;
                                            const studentId = parts.length >= 4 ? parts[3] : null;

                                            const studentName = students?.find(s => s.id === studentId)?.name;
                                            const examTitle = exams?.find(e => e.id === examId)?.title;

                                            return (
                                                <div className="bg-black/80 border border-primary/50 backdrop-blur-md px-6 py-4 rounded-2xl mb-6 shadow-xl w-64 transform scale-100 transition-transform">
                                                    <div className="flex flex-col items-center gap-1">
                                                        <div className="w-12 h-12 bg-primary/20 rounded-full flex items-center justify-center mb-2">
                                                            <CheckCircle className="w-6 h-6 text-primary" />
                                                        </div>
                                                        {studentName ? (
                                                            <p className="text-white font-bold text-lg leading-tight truncate w-full text-center" title={studentName}>
                                                                {studentName}
                                                            </p>
                                                        ) : (
                                                            <p className="text-white/70 font-medium text-sm">Aluno {studentId || 'não encontrado'}</p>
                                                        )}
                                                        {examTitle ? (
                                                            <p className="text-primary/80 font-medium text-sm truncate w-full text-center" title={examTitle}>
                                                                {examTitle}
                                                            </p>
                                                        ) : (
                                                            <p className="text-primary/50 text-xs">Simulado {examId || 'não encontrado'}</p>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })()
                                    )}

                                    {/* Status Indicators */}
                                    <div className="flex gap-3 flex-wrap justify-center">
                                        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold ${isAligned ? 'bg-green-500/30 text-green-300 border border-green-500/40' : (status === 'processing' ? 'bg-yellow-500/30 text-yellow-300 border border-yellow-500/40' : 'bg-red-500/30 text-red-300 border border-red-500/40')
                                            }`}>
                                            {isAligned ? <CheckCircle size={13} /> : <RefreshCw size={13} className="animate-spin" />}
                                            {status === 'processing' ? 'Processando...' : (isAligned ? 'Alinhado ✓' : 'Alinhando...')}
                                        </div>
                                        {scannedCode && (
                                            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold bg-green-500/30 text-green-300 border border-green-500/40">
                                                <CheckCircle size={13} />
                                                QR Lido
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })()}
                </div>
            </div>

            {/* Footer / Processing State */}
            <div className="bg-black h-32 flex items-center justify-center px-6 border-t border-gray-800">
                {status === 'processing' ? (
                    <div className="flex flex-col items-center text-white">
                        <RefreshCw size={32} className="animate-spin text-primary mb-2" />
                        <p className="font-medium">Processando respostas...</p>
                        <p className="text-xs text-gray-400">IA analisando o cartão</p>
                    </div>
                ) : (
                    <button
                        onClick={triggerFullCapture}
                        className={`w-16 h-16 rounded-full border-4 flex items-center justify-center transition-all border-white bg-white/20 active:scale-95 hover:bg-white/30`}
                    >
                        <div className={`w-12 h-12 rounded-full bg-white`} />
                    </button>
                )}
            </div>
        </div>
    );
};
