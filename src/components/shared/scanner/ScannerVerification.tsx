import React from 'react';
import { CheckCircle, XCircle, AlertTriangle, ArrowLeft, Send, User, BookOpen } from 'lucide-react';
import type { ScannerResult } from './types';
import { Student, Exam } from '../../../types';

interface ScannerVerificationProps {
    result: ScannerResult;
    onConfirm: (result: ScannerResult) => void;
    onRetry: () => void;
    students?: Student[];
    exams?: Exam[];
}

export const ScannerVerification: React.FC<ScannerVerificationProps> = ({ result, onConfirm, onRetry, students, exams }) => {
    const [answers, setAnswers] = React.useState(result.answers);

    // Resolve student & exam from the scanned code
    const code = result.code || '';
    const parts = code.split('|');
    const examId = parts.length >= 3 ? parts[2] : null;
    const studentCode = parts.length >= 4 ? parts[3] : null;

    const student = students?.find(s => s.code === studentCode);
    const exam = exams?.find(e => e.id === examId);

    const studentName = student?.name || studentCode || 'Aluno não identificado';
    const examTitle = exam?.title || examId || 'Simulado não identificado';

    const totalQuestions = answers.length;
    const validAnswers = answers.filter(a => a.selected !== 'NULL' && a.selected !== 'INVALID').length;

    const handleOptionSelect = (questionNumber: number, option: 'A' | 'B' | 'C' | 'D' | 'E' | 'NULL' | 'INVALID') => {
        setAnswers(prev => prev.map(a =>
            a.questionNumber === questionNumber ? { ...a, selected: option } : a
        ));
    };

    const handleSave = () => {
        // Pass the modified result back to the parent
        onConfirm({
            ...result,
            answers
        });
    };

    return (
        <div className="fixed inset-0 bg-gray-50 z-50 flex flex-col overflow-hidden">
            {/* Header */}
            <div className="bg-white border-b border-gray-200 px-4 h-16 flex items-center justify-between shrink-0">
                <button onClick={onRetry} className="flex items-center gap-2 text-gray-600 hover:text-gray-900">
                    <ArrowLeft size={20} />
                    <span>Voltar ao Scanner</span>
                </button>
                <h2 className="text-lg font-bold text-gray-900">Verificação do Cartão</h2>
                <div className="w-20" />
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto w-full">

                {/* ── Identity Banner ─────────────────────────────── */}
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm mb-4 overflow-hidden">
                    <div className="bg-primary px-5 py-3">
                        <p className="text-white/80 text-xs font-semibold uppercase tracking-wider">Cartão Identificado</p>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-0 divide-y sm:divide-y-0 sm:divide-x divide-gray-100">
                        <div className="flex items-center gap-3 px-5 py-4 flex-1">
                            <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                                <User size={18} className="text-primary" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-xs text-gray-500 font-medium">Aluno</p>
                                <p className="font-bold text-gray-900 truncate">{studentName}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3 px-5 py-4 flex-1">
                            <div className="w-9 h-9 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
                                <BookOpen size={18} className="text-blue-600" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-xs text-gray-500 font-medium">Simulado</p>
                                <p className="font-bold text-gray-900 truncate">{examTitle}</p>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 mb-6">
                    <h3 className="text-xl font-bold mb-4">Resumo da Leitura</h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                        <div className="p-4 bg-primary/5 rounded-xl border border-primary/10">
                            <p className="text-sm text-gray-500 font-medium">Situação da Leitura</p>
                            <p className="text-2xl font-bold text-primary mt-1">
                                {validAnswers === totalQuestions ? 'Completo ✓' : `${validAnswers} de ${totalQuestions} Marcadas`}
                            </p>
                        </div>
                    </div>


                    <h3 className="text-lg font-bold mb-4">Revisar e Editar Gabarito</h3>
                    <div className="flex flex-col gap-2">
                        {answers.map(ans => (
                            <div key={`ans-${ans.questionNumber}`} className="flex flex-col sm:flex-row items-start sm:items-center justify-between py-3 border-b border-gray-100 last:border-0">
                                <div className="flex items-center gap-2 mb-2 sm:mb-0 w-full sm:w-auto">
                                    <span className="font-bold text-gray-700 w-8 text-lg">{ans.questionNumber}.</span>
                                    {ans.selected === 'INVALID' && (
                                        <span className="text-xs font-bold px-2 py-1 bg-red-100 text-red-600 rounded-md">Anulada</span>
                                    )}
                                    {ans.selected === 'NULL' && (
                                        <span className="text-xs font-bold px-2 py-1 bg-gray-100 text-gray-500 rounded-md">Em Branco</span>
                                    )}
                                </div>

                                <div className="flex-1 flex flex-wrap gap-2 sm:justify-end">
                                    {['A', 'B', 'C', 'D', 'E'].map(opt => (
                                        <button
                                            key={opt}
                                            onClick={() => handleOptionSelect(ans.questionNumber, opt as any)}
                                            className={`w-10 h-10 rounded-full border-2 flex items-center justify-center font-bold transition-colors ${ans.selected === opt
                                                ? 'bg-primary text-white border-primary shadow-md'
                                                : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                                                }`}
                                        >
                                            {opt}
                                        </button>
                                    ))}
                                    <button
                                        onClick={() => handleOptionSelect(ans.questionNumber, 'NULL')}
                                        className={`px-3 h-10 rounded-lg border-2 flex items-center justify-center text-sm font-bold transition-colors ml-1 sm:ml-4 ${ans.selected === 'NULL'
                                            ? 'bg-gray-50 text-gray-400 border-gray-200'
                                            : 'bg-white text-gray-500 border-gray-300 hover:bg-gray-50'
                                            }`}
                                    >
                                        Limpar
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="bg-white border-t border-gray-200 p-4 shrink-0 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
                <div className="max-w-5xl mx-auto flex flex-col sm:flex-row gap-4 justify-between items-center">
                    <button
                        onClick={onRetry}
                        className="px-6 py-3 rounded-xl border border-gray-300 text-gray-700 font-bold hover:bg-gray-50 flex-1 sm:flex-none w-full sm:w-auto"
                    >
                        Ler Novamente
                    </button>
                    <button
                        onClick={handleSave}
                        className="px-6 py-3 rounded-xl bg-primary text-white font-bold hover:bg-primary-dark transition-colors flex items-center justify-center gap-2 flex-1 sm:flex-none w-full sm:w-auto shadow-lg shadow-primary/30"
                    >
                        <Send size={20} />
                        Confirmar e Salvar Respostas
                    </button>
                </div>
            </div>
        </div >
    );
};
