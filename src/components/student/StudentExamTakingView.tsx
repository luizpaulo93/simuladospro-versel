import React, { useState, useEffect, useRef } from 'react';
import { Exam, Student } from '../../types';
import { ArrowLeft, CheckCircle, AlertTriangle, Lock, ClipboardList, Timer, Play, Eye, X } from 'lucide-react';

interface StudentExamTakingViewProps {
    exam: Exam;
    student: Student;
    onSubmit: (answers: Record<number, string>, startedAt: string, totalTimeSeconds: number) => void;
    onBack: () => void;
}

const formatTime = (totalSeconds: number): string => {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    return [h, m, s].map(v => String(v).padStart(2, '0')).join(':');
};

const TIMER_KEY = (examId: string, studentId: string) =>
    `exam_timer_start_${examId}_${studentId}`;

const StudentExamTakingView: React.FC<StudentExamTakingViewProps> = ({ exam, student, onSubmit, onBack }) => {
    const [answers, setAnswers] = useState<Record<number, string[]>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [viewingImages, setViewingImages] = useState<string[] | null>(null);

    const [examStartTime, setExamStartTime] = useState<Date | null>(() => {
        const saved = localStorage.getItem(TIMER_KEY(exam.id, student.id));
        return saved ? new Date(saved) : null;
    });

    const [elapsedSeconds, setElapsedSeconds] = useState<number>(() => {
        const saved = localStorage.getItem(TIMER_KEY(exam.id, student.id));
        if (!saved) return 0;
        return Math.floor((Date.now() - new Date(saved).getTime()) / 1000);
    });

    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

    const isExamClosed = exam.status === 'closed';
    const isStarted = examStartTime !== null;

    useEffect(() => {
        if (!isStarted) return;
        intervalRef.current = setInterval(() => {
            setElapsedSeconds(Math.floor((Date.now() - examStartTime.getTime()) / 1000));
        }, 1000);
        return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
    }, [isStarted, examStartTime]);

    const handleStartTimer = () => {
        const now = new Date();
        localStorage.setItem(TIMER_KEY(exam.id, student.id), now.toISOString());
        setExamStartTime(now);
    };

    const handleOptionSelect = (qNum: number, option: string) => {
        if (isExamClosed || !isStarted) return;
        setAnswers(prev => {
            const current = prev[qNum] || [];
            if (current.includes(option)) {
                return { ...prev, [qNum]: current.filter(o => o !== option) };
            }
            return { ...prev, [qNum]: [...current, option] };
        });
    };

    const handleConfirmSubmit = () => {
        if (!examStartTime) return;
        if (intervalRef.current) clearInterval(intervalRef.current);
        localStorage.removeItem(TIMER_KEY(exam.id, student.id));
        setIsSubmitting(true);
        setTimeout(() => {
            const processedAnswers: Record<number, string> = {};
            for (let i = 1; i <= exam.questionCount; i++) {
                const selections = answers[i] || [];
                if (selections.length === 0) processedAnswers[i] = 'NULL';
                else if (selections.length > 1) processedAnswers[i] = 'INVALID';
                else processedAnswers[i] = selections[0];
            }
            onSubmit(processedAnswers, examStartTime.toISOString(), elapsedSeconds);
            setIsSubmitting(false);
        }, 1000);
    };

    const answeredCount = Object.values(answers).filter(arr => (arr as string[]).length > 0).length;
    const progress = Math.round((answeredCount / exam.questionCount) * 100);
    const isComplete = answeredCount === exam.questionCount;
    const options = exam.type === 'CESUPA' ? ['A', 'B', 'C', 'D'] : ['A', 'B', 'C', 'D', 'E'];

    // --- Closed exam ---
    if (isExamClosed) {
        return (
            <div className="min-h-screen bg-gray-50 flex flex-col">
                <header className="bg-white border-b border-gray-100 sticky top-0 z-20">
                    <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center">
                        <button onClick={onBack} className="flex items-center gap-2 text-gray-400 hover:text-gray-700 font-medium transition-colors">
                            <ArrowLeft className="w-4 h-4" /> Voltar
                        </button>
                    </div>
                </header>
                <main className="flex-1 flex items-center justify-center px-4 py-12">
                    <div className="bg-white rounded-3xl shadow-xl border-t-4 border-red-500 p-10 text-center flex flex-col items-center w-full max-w-md">
                        <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center text-red-500 mb-5">
                            <Lock className="w-10 h-10" />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 mb-2">Simulado Encerrado</h2>
                        <p className="text-gray-500 text-sm mb-6">
                            O prazo para responder <span className="font-semibold text-gray-700">{exam.title}</span> foi encerrado.
                        </p>
                        <button onClick={onBack} className="px-8 py-3 bg-gray-900 hover:bg-gray-800 text-white font-bold rounded-xl transition-colors">
                            Voltar ao Painel
                        </button>
                    </div>
                </main>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col">

            {/* ── Header ── */}
            <header className="bg-white border-b border-gray-100 sticky top-0 z-20 shadow-sm">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">

                    {/* Left: back + title */}
                    <div className="flex items-center gap-3 min-w-0">
                        <button onClick={onBack} className="shrink-0 text-gray-400 hover:text-gray-700 transition-colors p-1 rounded-lg hover:bg-gray-50">
                            <ArrowLeft className="w-5 h-5" />
                        </button>
                        <div className="h-6 w-px bg-gray-200 shrink-0 hidden sm:block" />
                        <div className="min-w-0">
                            <h1 className="text-sm font-bold text-gray-900 truncate leading-tight">{exam.title}</h1>
                            <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
                                <ClipboardList className="w-3 h-3 shrink-0" />
                                {exam.questionCount} questões · {exam.type}
                            </p>
                        </div>
                    </div>

                    {/* Right: timer + progress + submit */}
                    <div className="flex items-center gap-3 shrink-0">

                        {/* Cronômetro or live clock */}
                        {!isStarted ? (
                            <button
                                onClick={handleStartTimer}
                                className="flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-white text-xs bg-blue-600 hover:bg-blue-700 shadow shadow-blue-500/30 transition-all hover:-translate-y-0.5 active:translate-y-0 whitespace-nowrap"
                            >
                                <Play className="w-3.5 h-3.5" />
                                Iniciar Cronômetro
                            </button>
                        ) : (
                            <div className="flex items-center gap-1.5 bg-blue-50 border border-blue-200 px-3 py-1.5 rounded-xl">
                                <Timer className="w-3.5 h-3.5 text-blue-600 animate-pulse shrink-0" />
                                <span className="text-blue-700 font-mono font-bold text-sm tabular-nums">{formatTime(elapsedSeconds)}</span>
                            </div>
                        )}

                        {/* Progress (desktop only) */}
                        {isStarted && (
                            <div className="hidden md:flex items-center gap-2 bg-gray-50 border border-gray-100 rounded-xl px-3 py-1.5">
                                <div className="w-20 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                                    <div className="h-full bg-primary rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
                                </div>
                                <span className="text-xs font-bold text-gray-500 tabular-nums">{answeredCount}/{exam.questionCount}</span>
                            </div>
                        )}

                        {/* Submit button */}
                        <button
                            onClick={() => setShowConfirm(true)}
                            disabled={isSubmitting || !isStarted}
                            className={`
                                flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-white text-xs transition-all shadow whitespace-nowrap
                                ${isComplete && isStarted ? 'bg-green-500 hover:bg-green-600 shadow-green-400/30' : 'bg-primary hover:bg-primary-dark shadow-primary/20'}
                                ${(isSubmitting || !isStarted) ? 'opacity-40 cursor-not-allowed' : 'hover:-translate-y-0.5 active:translate-y-0'}
                            `}
                        >
                            <CheckCircle className="w-3.5 h-3.5" />
                            {isSubmitting ? 'Enviando...' : (isComplete && isStarted ? 'Finalizar' : 'Entregar')}
                        </button>
                    </div>
                </div>
            </header>

            {/* ── Main ── */}
            <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-6">

                {/* Lock banner */}
                {!isStarted && (
                    <div className="mb-5 flex items-center gap-3 bg-blue-50 border border-blue-100 rounded-2xl px-4 py-3.5 animate-in fade-in duration-300">
                        <div className="w-9 h-9 bg-blue-100 rounded-xl flex items-center justify-center shrink-0">
                            <Lock className="w-4 h-4 text-blue-600" />
                        </div>
                        <div>
                            <p className="font-bold text-blue-900 text-sm">Prova bloqueada</p>
                            <p className="text-blue-700 text-xs mt-0.5">Clique em <strong>Iniciar Cronômetro</strong> no cabeçalho para começar a prova e desbloquear as alternativas.</p>
                        </div>
                    </div>
                )}

                {/* Card */}
                <div className={`bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden transition-opacity duration-300 ${!isStarted ? 'opacity-40 pointer-events-none select-none' : ''}`}>

                    {/* Card header row */}
                    <div className="flex items-center justify-between px-5 py-3.5 bg-gray-50 border-b border-gray-100">
                        <h2 className="text-sm font-bold text-gray-700 flex items-center gap-2">
                            <ClipboardList className="w-4 h-4 text-gray-400" />
                            Cartão Resposta
                        </h2>
                        {isStarted && (
                            <span className="text-xs font-bold text-gray-500">
                                <span className="text-primary">{answeredCount}</span>
                                <span className="text-gray-300"> / </span>
                                <span>{exam.questionCount}</span>
                                <span className="text-gray-400 font-normal ml-1">respondidas</span>
                            </span>
                        )}
                    </div>

                    {/* Column labels */}
                    <div
                        className="grid px-5 py-2 bg-white border-b border-gray-50"
                        style={{ gridTemplateColumns: '3rem 1fr' }}
                    >
                        <span className="text-[10px] font-bold text-gray-300 uppercase tracking-widest">Nº</span>
                        <div className="flex justify-around">
                            {options.map(o => (
                                <span key={o} className="text-[10px] font-bold text-gray-400 uppercase tracking-widest w-10 text-center">{o}</span>
                            ))}
                        </div>
                    </div>

                    {/* Question rows */}
                    <div className="divide-y divide-gray-50">
                        {Array.from({ length: exam.questionCount }, (_, i) => i + 1).map(qNum => {
                            const selections = answers[qNum] || [];
                            const answered = selections.length > 0;
                            const isMultiple = selections.length > 1;

                            return (
                                <div
                                    key={qNum}
                                    className={`grid px-5 py-2.5 transition-colors ${answered ? 'bg-primary/[0.025]' : 'hover:bg-gray-50/60'}`}
                                    style={{ gridTemplateColumns: '4.5rem 1fr' }}
                                >
                                    {/* Question number and Image Icon */}
                                    <div className="flex items-center gap-2">
                                        <span className={`text-xs font-bold tabular-nums ${answered ? 'text-primary' : 'text-gray-400'}`}>
                                            {qNum}
                                        </span>
                                        {exam.questionTopics?.[qNum]?.imageUrls && exam.questionTopics[qNum].imageUrls!.length > 0 && (
                                            <button
                                                onClick={() => setViewingImages(exam.questionTopics![qNum].imageUrls!)}
                                                className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors"
                                                title="Ver imagens da questão"
                                            >
                                                <Eye className="w-3.5 h-3.5" />
                                            </button>
                                        )}
                                    </div>

                                    {/* Bubbles */}
                                    <div className="flex justify-around items-center">
                                        {options.map(opt => {
                                            const isSelected = selections.includes(opt);
                                            return (
                                                <button
                                                    key={opt}
                                                    onClick={() => handleOptionSelect(qNum, opt)}
                                                    disabled={!isStarted}
                                                    title={opt}
                                                    className={`
                                                        w-9 h-9 rounded-full text-sm font-bold transition-all duration-150 flex items-center justify-center shrink-0
                                                        ${isSelected
                                                            ? isMultiple
                                                                ? 'bg-amber-400 text-white shadow scale-110 ring-4 ring-amber-400/20'
                                                                : 'bg-primary text-white shadow scale-110 ring-4 ring-primary/15'
                                                            : 'bg-gray-50 text-gray-400 border border-gray-200 hover:border-primary/40 hover:text-primary hover:bg-primary/5 hover:scale-105'
                                                        }
                                                        ${!isStarted ? 'cursor-not-allowed' : 'cursor-pointer'}
                                                    `}
                                                >
                                                    {opt}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Bottom action bar */}
                <div className="mt-5 flex items-center justify-between gap-4">
                    {/* Mobile progress */}
                    {isStarted && (
                        <div className="flex items-center gap-2 md:hidden">
                            <div className="w-24 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                                <div className="h-full bg-primary rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
                            </div>
                            <span className="text-xs font-bold text-gray-500">{progress}%</span>
                        </div>
                    )}
                    <div className="flex-1" />
                    <button
                        onClick={() => setShowConfirm(true)}
                        disabled={isSubmitting || !isStarted}
                        className={`
                            flex items-center gap-2 px-7 py-3 rounded-xl font-bold text-white transition-all shadow-md text-sm
                            ${isComplete && isStarted ? 'bg-green-500 hover:bg-green-600 shadow-green-400/25' : 'bg-primary hover:bg-primary-dark shadow-primary/20'}
                            ${(isSubmitting || !isStarted) ? 'opacity-40 cursor-not-allowed shadow-none' : 'hover:-translate-y-0.5 active:translate-y-0'}
                        `}
                    >
                        <CheckCircle className="w-4 h-4" />
                        {isSubmitting ? 'Enviando...' : (isComplete && isStarted ? 'Finalizar e Entregar Prova' : 'Entregar Respostas')}
                    </button>
                </div>
            </main>

            {/* ── Confirm Modal ── */}
            {showConfirm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-in fade-in duration-150">
                    <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-7 animate-in zoom-in-95 duration-200 border border-gray-100">

                        <div className="w-14 h-14 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-5 text-amber-500">
                            <AlertTriangle className="w-7 h-7" />
                        </div>

                        <h3 className="text-xl font-bold text-center text-gray-900 mb-1">Confirmar Entrega?</h3>

                        <p className="text-center text-gray-500 text-sm mb-3">
                            Você respondeu <strong className="text-gray-800">{answeredCount}</strong> de <strong className="text-gray-800">{exam.questionCount}</strong> questões.
                        </p>

                        {/* Timer summary */}
                        <div className="flex items-center justify-center gap-1.5 mb-3">
                            <Timer className="w-3.5 h-3.5 text-blue-500" />
                            <span className="text-sm font-bold text-blue-700 font-mono">{formatTime(elapsedSeconds)}</span>
                            <span className="text-xs text-gray-400">de prova</span>
                        </div>

                        {!isComplete && (
                            <p className="text-center text-red-500 text-xs font-semibold bg-red-50 py-2 px-4 rounded-xl border border-red-100 mb-4">
                                ⚠️ {exam.questionCount - answeredCount} questões sem resposta!
                            </p>
                        )}

                        <div className="flex gap-2 mt-5">
                            <button
                                onClick={() => setShowConfirm(false)}
                                className="flex-1 py-3 text-gray-600 font-bold hover:bg-gray-50 rounded-xl border border-gray-200 transition-colors text-sm"
                            >
                                Revisar
                            </button>
                            <button
                                onClick={handleConfirmSubmit}
                                disabled={isSubmitting}
                                className="flex-1 py-3 bg-primary text-white font-bold hover:bg-primary-dark rounded-xl shadow-lg shadow-primary/20 transition-all hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center gap-2 disabled:opacity-50 text-sm"
                            >
                                {isSubmitting ? 'Enviando...' : 'Entregar Prova'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Image Viewer Modal ── */}
            {viewingImages && (
                <div className="fixed inset-0 z-[60] flex flex-col bg-black/95 backdrop-blur-md animate-in fade-in duration-200">
                    {/* Header */}
                    <div className="flex items-center justify-between p-4 bg-black/20 text-white">
                        <h3 className="text-lg font-bold">Imagens da Questão</h3>
                        <button
                            onClick={() => setViewingImages(null)}
                            className="w-10 h-10 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition-colors"
                        >
                            <X className="w-6 h-6" />
                        </button>
                    </div>

                    {/* Content - Scrollable Stack of Images */}
                    <div className="flex-1 overflow-y-auto p-4 flex flex-col items-center gap-4 custom-scrollbar">
                        {viewingImages.map((url, idx) => (
                            <img
                                key={idx}
                                src={url}
                                alt={`Imagem ${idx + 1}`}
                                className="max-w-full rounded-lg shadow-2xl"
                                style={{ display: 'block' }}
                            />
                        ))}
                    </div>

                    {/* Footer / Hint */}
                    <div className="p-4 text-center text-white/50 text-sm bg-black/20">
                        {viewingImages.length} {viewingImages.length === 1 ? 'imagem' : 'imagens'} registradas
                    </div>
                </div>
            )}
        </div>
    );
};

export default StudentExamTakingView;
