import React, { useState, useMemo } from 'react';
import { Exam, Student, ExamSubmission } from '../../types';
import { ArrowLeft, CheckCircle, BarChart2, Trophy, HelpCircle, ArrowUpDown, Filter, Clock, AlertCircle, BookOpen, Timer, Gauge } from 'lucide-react';

const formatTimeSecs = (totalSeconds: number): string => {
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = totalSeconds % 60;
    if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`;
    if (m > 0) return `${m}m ${String(s).padStart(2, '0')}s`;
    return `${s}s`;
};
import { recalculateAllScores, calculateExamStatistics } from '../../utils/tri/calculateTRI';
import { QuestionDetailsModal } from '../shared/QuestionDetailsModal';
import { CoerenceGauge } from '../ui/CoerenceGauge';

interface StudentExamReportViewProps {
    exam: Exam;
    student: Student;
    submissions: ExamSubmission[];
    subjects: import('../../types').Subject[];
    skills: import('../../types').Skill[];
    onBack: () => void;
}

const StudentExamReportView: React.FC<StudentExamReportViewProps> = ({ exam, student, submissions, subjects, skills, onBack }) => {
    const [sortMode, setSortMode] = useState<'normal' | 'difficulty'>('normal');
    const [selectedQuestionNum, setSelectedQuestionNum] = useState<number | null>(null);
    const isExamClosed = exam.status === 'closed';

    // 1. Calcular o resultado deste aluno baseado nas estatísticas globais
    const studentResultData = useMemo(() => {
        const mySubmission = submissions.find(s => s.examId === exam.id && s.studentId === student.id);
        const stats = isExamClosed ? calculateExamStatistics(exam, submissions) : {} as any;
        let myProcessedResult = null;
        if (isExamClosed && mySubmission) {
            const allResults = recalculateAllScores(exam, submissions);
            myProcessedResult = allResults.find(r => r.studentId === student.id) || null;
        }

        return {
            submission: mySubmission,
            result: myProcessedResult,
            stats
        };
    }, [exam, student, submissions, isExamClosed]);

    // 2. Prepara dados para exibição (questões)
    const displayedQuestions = useMemo(() => {
        if (!studentResultData.submission) return [];

        const questionsDisplay = [];
        const { submission, stats } = studentResultData;

        for (let i = 1; i <= exam.questionCount; i++) {
            const studentAnswer = submission.answers[i] || '-';
            const isCorrect = exam.answerKey ? studentAnswer === exam.answerKey[i] : false;

            const qStat = stats ? stats[i] : null;
            const hitRate = qStat ? Math.round(qStat.hitRate) : 0;
            const difficulty = qStat ? qStat.difficultyLabel : 'MÉDIA';

            questionsDisplay.push({
                qNum: i,
                correctAnswer: exam.answerKey ? exam.answerKey[i] : '-',
                studentAnswer,
                isCorrect,
                generalAccuracy: hitRate,
                difficultyLabel: difficulty
            });
        }

        if (sortMode === 'normal') {
            return questionsDisplay.sort((a, b) => a.qNum - b.qNum);
        } else {
            return questionsDisplay.sort((a, b) => b.generalAccuracy - a.generalAccuracy);
        }
    }, [studentResultData, sortMode, isExamClosed, exam]);

    // Rank real
    const rankPosition = useMemo(() => {
        if (!isExamClosed) return '-';
        const allResults = recalculateAllScores(exam, submissions);
        const sorted = [...allResults].sort((a, b) => {
            const scoreA = parseFloat(String(a.triScore).replace(',', '.')) || 0;
            const scoreB = parseFloat(String(b.triScore).replace(',', '.')) || 0;
            return scoreB - scoreA;
        });
        const myPos = sorted.findIndex(r => r.studentId === student.id);
        return myPos >= 0 ? myPos + 1 : '-';
    }, [exam, submissions, student.id, isExamClosed]);

    // Assuntos por questão errada (sem dedup — uma linha por questão)
    const missedTopics = useMemo(() => {
        if (!studentResultData.submission || !exam.questionTopics) return [];

        const { submission } = studentResultData;
        const result: { label: string; qNum: number; discipline?: string; studentAnswer: string; correctAnswer: string }[] = [];

        for (let i = 1; i <= exam.questionCount; i++) {
            const studentAnswer = submission.answers[i];
            const correctAnswer = exam.answerKey?.[i];
            if (!studentAnswer || !correctAnswer || studentAnswer === correctAnswer) continue;

            const topic = exam.questionTopics[i];
            if (!topic) continue;

            let label: string | undefined;
            if (topic.customSubject) {
                label = topic.customSubject;
            } else if (topic.subjectId) {
                const found = subjects.find(s => s.id === topic.subjectId);
                label = found?.name || topic.subjectId;
            }

            if (!label) continue;

            result.push({
                label,
                qNum: i,
                discipline: topic.disciplines?.[0],
                studentAnswer,
                correctAnswer
            });
        }

        return result;
    }, [studentResultData, exam, subjects]);

    // Se não houver submissão, mostra mensagem
    if (!studentResultData.submission) {
        if (isExamClosed) {
            return (
                <div className="min-h-screen bg-gray-50 flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <header className="bg-white border-b border-gray-200">
                        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                            <button onClick={onBack} className="flex items-center gap-2 text-gray-500 hover:text-gray-900 transition-colors font-medium">
                                <ArrowLeft className="w-5 h-5" />
                                Voltar ao Painel
                            </button>
                        </div>
                    </header>
                    <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex items-center justify-center">
                        <div className="bg-white rounded-[2rem] shadow-xl overflow-hidden border-t-[8px] border-t-red-500 p-8 md:p-12 text-center flex flex-col items-center w-full max-w-lg">
                            <div className="w-24 h-24 bg-red-50 rounded-full flex items-center justify-center text-red-500 mb-4 outline outline-8 outline-red-50/50">
                                <AlertCircle className="w-12 h-12" />
                            </div>
                            <h2 className="text-3xl font-bold text-gray-900 mb-2">Simulado Encerrado</h2>
                            <p className="text-gray-500 text-lg mb-8">
                                Você não participou deste simulado. Como o prazo de entrega foi finalizado pela escola, não é mais possível responder ou visualizar estatísticas individuais.
                            </p>
                            <button onClick={onBack} className="px-8 py-3 bg-gray-900 hover:bg-gray-800 text-white font-bold rounded-xl shadow-lg transition-colors overflow-hidden relative group">
                                <span className="relative z-10">Voltar ao Painel</span>
                            </button>
                        </div>
                    </main>
                </div>
            );
        }

        return (
            <div className="p-8 text-center flex flex-col items-center justify-center min-h-[50vh]">
                <h2 className="text-xl font-bold text-gray-800 mb-2">Simulado não realizado</h2>
                <button onClick={onBack} className="mt-4 px-6 py-2 bg-primary text-white font-bold rounded-xl shadow-lg">Voltar</button>
            </div>
        );
    }

    const { result, submission } = studentResultData;
    const usesTRI = exam.type !== 'LIVRE' && exam.type !== 'CESUPA';
    const triScore = result ? result.triScore : "---";

    let rawCorrect = 0;
    if (submission && exam.answerKey) {
        Object.entries(submission.answers).forEach(([q, a]) => {
            if (a === exam.answerKey[parseInt(q)]) rawCorrect++;
        });
    }

    const correctCount = result ? result.rawScore : rawCorrect;
    const accuracyPercentage = Math.round((correctCount / exam.questionCount) * 100) || 0;

    const getDifficultyBadge = (diff: string) => {
        switch (diff) {
            case 'FÁCIL': return 'bg-green-100 text-green-700 border-green-200';
            case 'MÉDIA': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
            case 'DIFÍCIL': return 'bg-red-100 text-red-700 border-red-200';
            default: return 'bg-gray-100 text-gray-700';
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Header */}
            <header className="bg-white border-b border-gray-200">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                    <button onClick={onBack} className="flex items-center gap-2 text-gray-500 hover:text-gray-900 transition-colors font-medium">
                        <ArrowLeft className="w-5 h-5" />
                        Voltar ao Painel
                    </button>
                    {!isExamClosed && (
                        <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5">
                            <Clock className="w-4 h-4" />
                            Em andamento
                        </div>
                    )}
                </div>
            </header>

            <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">

                {!isExamClosed ? (
                    // Aguardando liberação de resultados
                    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <div className="bg-yellow-50 border border-yellow-200 rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                            <div>
                                <h1 className="text-2xl font-bold text-yellow-900 mb-1">Simulado em Correção</h1>
                                <p className="text-sm text-yellow-800">
                                    O gabarito detalhado, nota TRI e ranking serão liberados quando a escola finalizar o simulado.
                                </p>
                            </div>
                            <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center text-yellow-600 shrink-0">
                                <Clock className="w-6 h-6" />
                            </div>
                        </div>

                        {/* Partial Stats Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Acertos */}
                            <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-start gap-4">
                                <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 shrink-0">
                                    <BarChart2 className="w-6 h-6" />
                                </div>
                                <div>
                                    <p className="text-sm font-bold text-gray-700">Seus Acertos</p>
                                    <div className="flex items-baseline gap-2 mt-1">
                                        <h3 className="text-3xl font-bold text-blue-600">{correctCount}</h3>
                                        <span className="text-lg font-medium text-gray-400">/ {exam.questionCount}</span>
                                    </div>
                                    <p className="text-xs text-gray-400">Total bruto de respostas corretas</p>
                                </div>
                            </div>

                            {/* Aproveitamento */}
                            <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-start gap-4">
                                <div className="w-12 h-12 bg-green-50 rounded-xl flex items-center justify-center text-green-600 shrink-0">
                                    <CheckCircle className="w-6 h-6" />
                                </div>
                                <div>
                                    <p className="text-sm font-bold text-gray-700">Aproveitamento</p>
                                    <div className="flex items-baseline gap-2 mt-1">
                                        <h3 className="text-3xl font-bold text-green-600">{accuracyPercentage}%</h3>
                                    </div>
                                    <p className="text-xs text-gray-400">Percentual de acertos na prova</p>
                                </div>
                            </div>
                        </div>

                        {/* Time Cards (only when chronometer was used) */}
                        {submission.totalTimeSeconds != null && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="bg-white p-6 rounded-2xl border border-blue-100 shadow-sm flex items-start gap-4">
                                    <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 shrink-0">
                                        <Timer className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-gray-700">Tempo de Prova</p>
                                        <h3 className="text-2xl font-bold text-blue-600 mt-1 font-mono">{formatTimeSecs(submission.totalTimeSeconds)}</h3>
                                        <p className="text-xs text-gray-400">Duração total registrada</p>
                                    </div>
                                </div>
                                <div className="bg-white p-6 rounded-2xl border border-indigo-100 shadow-sm flex items-start gap-4">
                                    <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 shrink-0">
                                        <Gauge className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-gray-700">Tempo por Questão</p>
                                        <h3 className="text-2xl font-bold text-indigo-600 mt-1 font-mono">
                                            {formatTimeSecs(Math.round(submission.totalTimeSeconds / exam.questionCount))}
                                        </h3>
                                        <p className="text-xs text-gray-400">Média por questão</p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Matriz Parcial */}
                        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                            <div className="mb-6 flex items-center gap-2">
                                <HelpCircle className="w-5 h-5 text-gray-400" />
                                <h3 className="font-bold text-lg text-gray-900">Suas Respostas</h3>
                            </div>
                            <div className="grid grid-cols-3 xs:grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-2">
                                {displayedQuestions.map((q) => (
                                    <div
                                        key={q.qNum}
                                        className={`
                                            border rounded-lg p-2 flex flex-col items-center justify-center aspect-square transition-all 
                                            ${q.isCorrect ? 'border-green-200 bg-green-50/50' : 'border-red-200 bg-red-50/50'}
                                        `}
                                    >
                                        <span className="text-[10px] font-bold text-gray-400 mb-1">#{q.qNum}</span>
                                        <span className={`text-base font-bold ${q.isCorrect ? 'text-green-600' : 'text-red-500'}`}>
                                            {q.studentAnswer}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                ) : (
                    // Resultados Liberados (Identico layout visual da escola)
                    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-800 mb-1">{exam.title}</h1>
                            <p className="text-sm text-gray-500">Relatório de Desempenho Oficial</p>
                        </div>

                        {/* Stats Cards */}
                        <div className={`grid grid-cols-1 md:grid-cols-${usesTRI ? '3' : '2'} gap-6`}>
                            {/* Nota TRI - only for TRI-based exams */}
                            {usesTRI && (
                                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-start gap-4 hover:shadow-md transition-shadow">
                                    <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 bg-green-50 text-green-600">
                                        <Trophy className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-gray-700">Sua Nota TRI</p>
                                        <h3 className="text-3xl font-bold text-green-600 mt-1">{triScore}</h3>
                                        <p className="text-xs text-gray-400">Pontuação oficial</p>
                                    </div>
                                </div>
                            )}

                            {/* Acertos */}
                            <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-start gap-4 hover:shadow-md transition-shadow">
                                <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 shrink-0">
                                    <BarChart2 className="w-6 h-6" />
                                </div>
                                <div>
                                    <p className="text-sm font-bold text-gray-700">Seus Acertos</p>
                                    <div className="flex items-baseline gap-2 mt-1">
                                        <h3 className="text-3xl font-bold text-blue-600">{correctCount}</h3>
                                        <span className="text-lg font-medium text-gray-400">/ {exam.questionCount}</span>
                                    </div>
                                    <p className="text-xs text-gray-400">{accuracyPercentage}% de aproveitamento</p>
                                </div>
                            </div>

                            {/* Ranking */}
                            <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-start gap-4 hover:shadow-md transition-shadow">
                                <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 bg-yellow-50 text-yellow-600">
                                    <Trophy className="w-6 h-6" />
                                </div>
                                <div>
                                    <p className="text-sm font-bold text-gray-700">Ranking na Turma</p>
                                    <h3 className="text-3xl font-bold text-yellow-600 mt-1">{rankPosition}º</h3>
                                    <p className="text-xs text-gray-400">Posição geral</p>
                                </div>
                            </div>
                        </div>

                        {/* Time Cards (only when chronometer was used) */}
                        {submission.totalTimeSeconds != null && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="bg-white p-6 rounded-2xl border border-blue-100 shadow-sm flex items-start gap-4 hover:shadow-md transition-shadow">
                                    <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 shrink-0">
                                        <Timer className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-gray-700">Tempo de Prova</p>
                                        <h3 className="text-2xl font-bold text-blue-600 mt-1 font-mono">{formatTimeSecs(submission.totalTimeSeconds)}</h3>
                                        <p className="text-xs text-gray-400">Duração total registrada</p>
                                    </div>
                                </div>
                                <div className="bg-white p-6 rounded-2xl border border-indigo-100 shadow-sm flex items-start gap-4 hover:shadow-md transition-shadow">
                                    <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 shrink-0">
                                        <Gauge className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-bold text-gray-700">Tempo por Questão</p>
                                        <h3 className="text-2xl font-bold text-indigo-600 mt-1 font-mono">
                                            {formatTimeSecs(Math.round(submission.totalTimeSeconds / exam.questionCount))}
                                        </h3>
                                        <p className="text-xs text-gray-400">Média por questão ({exam.questionCount} questões)</p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Análise de Alternativas */}
                        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
                                <div className="flex items-center gap-2">
                                    <HelpCircle className="w-5 h-5 text-primary" />
                                    <h3 className="font-bold text-lg text-gray-900">Análise de Questões (Individual)</h3>
                                </div>

                                {/* Slider / Toggle de Ordenação */}
                                <div className="bg-gray-100 p-1 rounded-xl flex items-center relative w-fit">
                                    {/* Background Slider Animation */}
                                    <div
                                        className={`absolute top-1 bottom-1 w-[140px] bg-white rounded-lg shadow-sm transition-all duration-300 ease-in-out ${sortMode === 'normal' ? 'left-1' : 'left-[145px]'
                                            }`}
                                    ></div>

                                    <button
                                        onClick={() => setSortMode('normal')}
                                        className={`relative z-10 flex items-center justify-center gap-2 px-4 py-2 text-sm font-bold rounded-lg transition-colors w-[140px] ${sortMode === 'normal' ? 'text-gray-800' : 'text-gray-500 hover:text-gray-700'
                                            }`}
                                    >
                                        <ArrowUpDown className="w-4 h-4" />
                                        Ordem Prova
                                    </button>
                                    <button
                                        onClick={() => setSortMode('difficulty')}
                                        className={`relative z-10 flex items-center justify-center gap-2 px-4 py-2 text-sm font-bold rounded-lg transition-colors w-[140px] ${sortMode === 'difficulty' ? 'text-gray-800' : 'text-gray-500 hover:text-gray-700'
                                            }`}
                                    >
                                        <Filter className="w-4 h-4" />
                                        Por Dificuldade
                                    </button>
                                </div>
                            </div>

                            {/* Grid */}
                            <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 gap-3">
                                {displayedQuestions.map((q) => (
                                    <div
                                        key={q.qNum}
                                        onClick={() => setSelectedQuestionNum(q.qNum)}
                                        className={`
                                            border-2 rounded-xl p-3 flex flex-col items-center justify-between h-28 shadow-sm transition-all relative group bg-white cursor-pointer hover:scale-105
                                            ${q.isCorrect ? 'border-green-500' : 'border-red-500'}
                                            hover:shadow-md
                                        `}
                                    >
                                        <div className="w-full flex justify-between items-start">
                                            <span className="text-[10px] font-bold text-gray-400 bg-gray-50 border border-gray-100 px-1.5 rounded">#{q.qNum}</span>
                                            {!q.isCorrect && (
                                                <div className="flex flex-col items-end">
                                                    {q.studentAnswer !== 'NULL' && q.studentAnswer !== 'INVALID' && (
                                                        <span className="text-[10px] font-bold text-red-400 line-through decoration-red-400/50 leading-none">{q.studentAnswer}</span>
                                                    )}
                                                    <span className="text-xs font-bold text-green-600 leading-none mt-0.5">{q.correctAnswer}</span>
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex flex-col items-center">
                                            {q.studentAnswer === 'NULL' ? (
                                                <span className="text-lg font-semibold text-gray-300">—</span>
                                            ) : q.studentAnswer === 'INVALID' ? (
                                                <span className="text-[10px] font-bold text-gray-400 bg-gray-100 border border-gray-200 px-1.5 py-0.5 rounded leading-none tracking-wide">rasura</span>
                                            ) : (
                                                <span className={`text-2xl font-bold ${q.isCorrect ? 'text-green-700' : 'text-red-600'}`}>
                                                    {q.studentAnswer}
                                                </span>
                                            )}
                                            <span className="text-[9px] text-gray-400 font-medium uppercase tracking-tighter">Sua Resposta</span>
                                        </div>

                                        <div className="w-full text-center">
                                            <span className={`text-[9px] font-bold px-2 py-0.5 rounded border block w-full uppercase tracking-wide ${getDifficultyBadge(q.difficultyLabel)}`}>
                                                {q.generalAccuracy}%
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Coherence Analysis */}
                        {usesTRI && (
                            <div className="flex justify-center mt-8">
                                <CoerenceGauge value={result?.pedagogicalCoherence || 0} />
                            </div>
                        )}

                        {/* ── Coerência na Prática: Fácil → Difícil ─────────────── */}
                        {usesTRI && isExamClosed && (() => {
                            // Build the sorted list with subject info — only show if any question has a subject
                            const questionsWithSubject = displayedQuestions
                                .map(q => {
                                    const topic = exam.questionTopics?.[q.qNum];
                                    let subjectLabel: string | undefined;
                                    let disciplineLabel: string | undefined;
                                    if (topic) {
                                        if (topic.customSubject) subjectLabel = topic.customSubject;
                                        else if (topic.subjectId) {
                                            const found = subjects.find(s => s.id === topic.subjectId);
                                            subjectLabel = found?.name;
                                        }
                                        disciplineLabel = topic.disciplines?.[0];
                                    }
                                    return { ...q, subjectLabel, disciplineLabel };
                                })
                                .filter(q => !!q.subjectLabel);

                            if (questionsWithSubject.length === 0) return null;

                            // Sort from easiest (highest hit rate) to hardest
                            const sorted = [...questionsWithSubject].sort((a, b) => b.generalAccuracy - a.generalAccuracy);

                            return (
                                <div className="mt-8 bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                                    <div className="flex items-center gap-2 mb-1">
                                        <Gauge className="w-5 h-5 text-primary" />
                                        <h3 className="font-bold text-gray-900 text-lg">Coerência na Prática</h3>
                                    </div>
                                    <p className="text-sm text-gray-400 mb-5">
                                        Questões ordenadas da mais fácil para a mais difícil. Verifique se está acertando o que a maioria acerta e errando só as questões difíceis.
                                    </p>
                                    <div className="space-y-2">
                                        {sorted.map((q, idx) => {
                                            const isEasy = q.generalAccuracy >= 60;
                                            const isMedium = q.generalAccuracy >= 35 && q.generalAccuracy < 60;
                                            const isHard = q.generalAccuracy < 35;
                                            const barColor = isEasy ? 'bg-green-500' : isMedium ? 'bg-yellow-400' : 'bg-red-500';
                                            const diffLabel = isEasy ? 'Fácil' : isMedium ? 'Média' : 'Difícil';
                                            const diffBg = isEasy ? 'bg-green-50 text-green-700 border-green-200' : isMedium ? 'bg-yellow-50 text-yellow-700 border-yellow-200' : 'bg-red-50 text-red-700 border-red-200';

                                            return (
                                                <div key={q.qNum} className={`flex items-center gap-3 px-3 py-2.5 rounded-xl border ${q.isCorrect ? 'bg-green-50/50 border-green-100' : 'bg-red-50/40 border-red-100'}`}>
                                                    {/* Rank */}
                                                    <span className="text-[11px] font-bold text-gray-300 w-5 text-center shrink-0">{idx + 1}</span>

                                                    {/* Question number */}
                                                    <span className="text-[11px] font-bold text-gray-500 bg-white border border-gray-200 px-1.5 py-0.5 rounded shrink-0">Q{q.qNum}</span>

                                                    {/* Subject + discipline */}
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-xs font-semibold text-gray-700 truncate leading-tight">{q.subjectLabel}</p>
                                                        {q.disciplineLabel && <p className="text-[10px] text-gray-400 truncate">{q.disciplineLabel}</p>}
                                                    </div>

                                                    {/* Accuracy bar */}
                                                    <div className="hidden sm:flex flex-col items-end gap-0.5 shrink-0 w-24">
                                                        <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                                            <div className={`h-full ${barColor} rounded-full transition-all`} style={{ width: `${q.generalAccuracy}%` }} />
                                                        </div>
                                                        <span className="text-[10px] text-gray-400">{q.generalAccuracy}% acertaram</span>
                                                    </div>

                                                    {/* Difficulty label */}
                                                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border shrink-0 hidden sm:inline ${diffBg}`}>{diffLabel}</span>

                                                    {/* Student hit/miss */}
                                                    <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 font-bold text-xs ${q.isCorrect ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                                                        {q.isCorrect ? '✓' : '✗'}
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        })()}


                        {/* Missed Topics Section */}
                        {isExamClosed && missedTopics.length > 0 && (
                            <div className="mt-8 pb-8">
                                <div className="flex items-center gap-2 mb-4">
                                    <BookOpen className="w-5 h-5 text-orange-500" />
                                    <h3 className="font-bold text-gray-900 text-lg">Assuntos para Revisar</h3>
                                    <span className="ml-1 bg-orange-100 text-orange-700 text-xs font-bold px-2 py-0.5 rounded-full border border-orange-200">
                                        {missedTopics.length} {missedTopics.length === 1 ? 'assunto' : 'assuntos'}
                                    </span>
                                </div>
                                <p className="text-sm text-gray-400 mb-4">
                                    Estes são os objetos de conhecimento das questões que você errou. Use como guia de estudo.
                                </p>
                                <div className="space-y-2">
                                    {missedTopics.map((t, idx) => (
                                        <div
                                            key={idx}
                                            className="flex items-center gap-3 bg-white border border-orange-100 rounded-xl px-4 py-3 shadow-sm"
                                        >
                                            {/* Question badge */}
                                            <div className="w-10 h-10 bg-orange-50 border border-orange-200 rounded-xl flex items-center justify-center shrink-0 font-bold text-orange-600 text-xs">
                                                Q{t.qNum}
                                            </div>

                                            {/* Subject info */}
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-semibold text-gray-800 leading-snug">{t.label}</p>
                                                {t.discipline && (
                                                    <p className="text-xs text-gray-400 mt-0.5">{t.discipline}</p>
                                                )}
                                            </div>

                                            {/* Wrong / Correct answers */}
                                            <div className="flex items-center gap-1.5 shrink-0">
                                                <span className="text-xs font-bold text-red-500 bg-red-50 border border-red-100 rounded-lg w-7 h-7 flex items-center justify-center line-through decoration-red-400">{t.studentAnswer}</span>
                                                <span className="text-[10px] text-gray-300">→</span>
                                                <span className="text-xs font-bold text-green-600 bg-green-50 border border-green-100 rounded-lg w-7 h-7 flex items-center justify-center">{t.correctAnswer}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        <QuestionDetailsModal
                            isOpen={selectedQuestionNum !== null}
                            onClose={() => setSelectedQuestionNum(null)}
                            exam={exam}
                            questionNumber={selectedQuestionNum || 0}
                            questionStats={studentResultData.stats}
                            studentSubmission={studentResultData.submission}
                            subjects={subjects}
                            skills={skills}
                        />
                    </div>
                )}
            </main>
        </div>
    );
};

export default StudentExamReportView;
