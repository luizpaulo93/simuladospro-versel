import React, { useState } from 'react';
import { ScannerCamera } from './ScannerCamera';
import { ScannerVerification } from './ScannerVerification';
import type { ScannerResult } from './types';
import { Student, Exam } from '../../../types';

interface ScannerFlowProps {
    onClose: () => void;
    onComplete: (result: ScannerResult) => Promise<void>;
    students?: Student[];
    exams?: Exam[];
}

export const ScannerFlow: React.FC<ScannerFlowProps> = ({ onClose, onComplete, students, exams }) => {
    const [step, setStep] = useState<'camera' | 'verification' | 'saving'>('camera');
    const [scanResult, setScanResult] = useState<ScannerResult | null>(null);

    const handleScanSuccess = (result: ScannerResult) => {
        setScanResult(result);
        setStep('verification');
    };

    const handleRetry = () => {
        setScanResult(null);
        setStep('camera');
    };

    const handleConfirm = async (editedResult: ScannerResult) => {
        if (!editedResult) return;
        setStep('saving');
        try {
            await onComplete(editedResult);
            onClose(); // Close the flow on success
        } catch (error) {
            console.error("Failed to save scan:", error);
            alert("Erro ao salvar as respostas. Tente novamente.");
            setStep('verification'); // Go back fully so they can retry
        }
    };

    return (
        <>
            {step === 'camera' && (
                <ScannerCamera
                    onScanSuccess={handleScanSuccess}
                    onClose={onClose}
                    students={students}
                    exams={exams}
                />
            )}

            {
                (step === 'verification' || step === 'saving') && scanResult && (
                    <ScannerVerification
                        result={scanResult}
                        onConfirm={handleConfirm}
                        onRetry={handleRetry}
                        students={students}
                        exams={exams}
                    />
                )
            }

            {
                step === 'saving' && (
                    <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center backdrop-blur-sm" >
                        <div className="bg-white p-6 rounded-2xl flex flex-col items-center" >
                            <div className="w-10 h-10 border-4 border-gray-200 border-t-primary rounded-full animate-spin mb-4" />
                            <p className="text-gray-900 font-bold" > Salvando no banco de dados...</p>
                        </div>
                    </div>
                )
            }
        </>
    );
};
