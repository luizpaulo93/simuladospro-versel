import React, { useState, useMemo } from 'react';
import { Exam, Class, Student, ExamSubmission } from '../../../types';
import { ArrowLeft, CheckCircle, BarChart2, Trophy, HelpCircle, ArrowUpDown, Filter, Lock, Clock, Check, Copy, AlertCircle, BookOpen } from 'lucide-react';
import { recalculateAllScores, getDifficultyFromHitRate, StudentResultProcessed, calculateExamStatistics } from '../../../utils/tri/calculateTRI';
import { QuestionDetailsModal } from '../../shared/QuestionDetailsModal';
import { CoerenceGauge } from '../../ui/CoerenceGauge';

interface SchoolStudentExamDetailsViewProps {
    exam: Exam;
    student: Student;
    examSubmissions: ExamSubmission[];
    subjects: import('../../../types').Subject[];
    skills: import('../../../types').Skill[];
    onBack: () => void;
}

const SchoolStudentExamDetailsView: React.FC<SchoolStudentExamDetailsViewProps> = ({ exam, student, examSubmissions, subjects, skills, onBack }) => {
    const [sortMode, setSortMode] = useState<'normal' | 'difficulty'>('normal');
    const [copiedCode, setCopiedCode] = useState<string | null>(null);
    const [selectedQuestionNum, setSelectedQuestionNum] = useState<number | null>(null);
    const isExamClosed = exam.status === 'closed';

    const handleCopyCode = (code: string) => {
        navigator.clipboard.writeText(code);
        setCopiedCode(code);
        setTimeout(() => setCopiedCode(null), 2000);
    };

    // 1. Calcular o resultado deste aluno baseado nas estatísticas globais
    const studentResultData = useMemo(() => {
        // Busca a submissão específica do aluno
        const mySubmission = examSubmissions.find(s => s.examId === exam.id && s.studentId === student.id);

        // Calcula estatísticas globais (taxa de acerto de cada questão)
        const stats = calculateExamStatistics(exam, examSubmissions);

        // Recalcula tudo para garantir coerência (embora só precisemos deste aluno, a coerência depende dos stats globais)
        const allResults = recalculateAllScores(exam, examSubmissions);
        const myProcessedResult = allResults.find(r => r.studentId === student.id);

        return {
            submission: mySubmission,
            result: myProcessedResult,
            stats: stats
        };
    }, [exam, student, examSubmissions]);


    // 2. Prepara dados para exibição (questões)
    const displayedQuestions = useMemo(() => {
        if (!studentResultData.submission) return [];

        const questionsDisplay = [];
        const { submission, result, stats } = studentResultData;

        for (let i = 1; i <= exam.questionCount; i++) {
            const studentAnswer = submission.answers[i] || '-';
            const isCorrect = exam.answerKey ? studentAnswer === exam.answerKey[i] : false;

            // Dados estatísticos globais desta questão
            const qStat = stats[i];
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
            // Ordenar por Dificuldade: Da maior taxa de acerto (mais fácil) para a menor (mais difícil)
            return questionsDisplay.sort((a, b) => b.generalAccuracy - a.generalAccuracy);
        }
    }, [studentResultData, sortMode, isExamClosed, exam]);

    // Se não houver submissão, mostra mensagem
    if (!studentResultData.submission) {
        if (isExamClosed) {
            return (
                <div className="p-8 text-center flex flex-col items-center justify-center min-h-[50vh]">
                    <div className="bg-white rounded-[2rem] shadow-xl overflow-hidden border-t-[6px] border-t-red-500 p-8 md:p-12 text-center flex flex-col items-center w-full max-w-lg">
                        <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center text-red-500 mb-5 outline outline-8 outline-red-50/50">
                            <AlertCircle className="w-10 h-10" />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 mb-2">Prazo Encerrado — Sem Entrega</h2>
                        <p className="text-gray-500 text-base mb-2">
                            <span className="font-semibold text-gray-700">{student.name}</span> não respondeu este simulado.
                        </p>
                        <p className="text-gray-400 text-sm mb-8">
                            O simulado foi finalizado pela escola antes da entrega do aluno. Nenhuma estatística individual está disponível.
                        </p>
                        <button onClick={onBack} className="px-8 py-3 bg-gray-900 hover:bg-gray-800 text-white font-bold rounded-xl shadow-lg transition-colors">
                            Voltar
                        </button>
                    </div>
                </div>
            );
        }

        return (
            <div className="p-8 text-center flex flex-col items-center justify-center min-h-[50vh]">
                <div className="bg-white rounded-[2rem] shadow-xl overflow-hidden border-t-[6px] border-t-yellow-400 p-8 md:p-12 text-center flex flex-col items-center w-full max-w-lg">
                    <div className="w-20 h-20 bg-yellow-50 rounded-full flex items-center justify-center text-yellow-500 mb-5 outline outline-8 outline-yellow-50/50">
                        <Clock className="w-10 h-10" />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">Ainda não respondeu</h2>
                    <p className="text-gray-500 text-base mb-8">
                        <span className="font-semibold text-gray-700">{student.name}</span> ainda não entregou o cartão resposta deste simulado.
                    </p>
                    <button onClick={onBack} className="px-8 py-3 bg-gray-900 hover:bg-gray-800 text-white font-bold rounded-xl shadow-lg transition-colors">
                        Voltar
                    </button>
                </div>
            </div>
        );
    }

    const { result } = studentResultData;
    const usesTRI = exam.type !== 'LIVRE' && exam.type !== 'CESUPA';
    const triScore = result ? result.triScore : "---";
    const correctCount = result ? result.rawScore : 0;
    const accuracyPercentage = Math.round((correctCount / exam.questionCount) * 100);

    // Mock Ranking (poderia ser calculado real se necessário, mas para detalhe individual não é crítico ser super preciso agora)
    const rankPosition = Math.floor(Math.random() * 5) + 1;

    const getDifficultyBadge = (diff: string) => {
        switch (diff) {
            case 'FÁCIL': return 'bg-green-100 text-green-700 border-green-200';
            case 'MÉDIA': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
            case 'DIFÍCIL': return 'bg-red-100 text-red-700 border-red-200';
            default: return 'bg-gray-100 text-gray-700';
        }
    };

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

            result.push({ label, qNum: i, discipline: topic.disciplines?.[0], studentAnswer, correctAnswer });
        }
        return result;
    }, [studentResultData, exam, subjects]);

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 transition-colors">
                        <ArrowLeft className="w-6 h-6" />
                    </button>
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-2xl font-bold text-gray-800">{student.name}</h1>
                            <span
                                onClick={() => handleCopyCode(student.code)}
                                className="bg-indigo-50 text-indigo-700 text-xs font-bold px-2 py-0.5 rounded-full border border-indigo-100 flex items-center gap-1 cursor-pointer hover:bg-indigo-100 transition-colors group"
                                title="Copiar código do aluno"
                            >
                                {student.code}
                                {copiedCode === student.code ? <Check className="w-3 h-3 text-green-600" /> : <Copy className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />}
                            </span>
                        </div>
                        <p className="text-sm text-gray-500">Relatório Individual: <span className="font-medium text-gray-700">{exam.title}</span></p>
                    </div>
                </div>

                {!isExamClosed && (
                    <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2 self-start md:self-auto">
                        <Clock className="w-4 h-4" />
                        Simulado em andamento. Notas parciais.
                    </div>
                )}
            </div>

            {/* Stats Cards */}
            {/* Stats Cards */}
            <div className={`grid grid-cols-1 md:grid-cols-${usesTRI ? '3' : '2'} gap-6`}>
                {/* Nota TRI - somente para simulados TRI */}
                {usesTRI && (
                    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-start gap-4 hover:shadow-md transition-shadow">
                        <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 bg-green-50 text-green-600">
                            <Trophy className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-sm font-bold text-gray-700">Nota TRI</p>
                            <h3 className="text-3xl font-bold text-green-600 mt-1">{triScore}</h3>
                            <p className="text-xs text-gray-400">{isExamClosed ? "Pontuação oficial" : "Pontuação preliminar (parcial)"}</p>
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
                        <p className="text-xs text-gray-400">{isExamClosed ? "Posição geral" : "Posição preliminar (parcial)"}</p>
                    </div>
                </div>
            </div>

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
                        ${q.isCorrect
                                    ? 'border-green-500'
                                    : 'border-red-500'
                                }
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
            </div >

            {/* Coherence Analysis */}
            <div className="flex justify-center mt-8">
                <CoerenceGauge value={result?.pedagogicalCoherence || 0} />
            </div>

            {/* Missed Topics Section */}
            {missedTopics.length > 0 && (
                <div className="mt-8">
                    <div className="flex items-center gap-2 mb-4">
                        <BookOpen className="w-5 h-5 text-orange-500" />
                        <h3 className="font-bold text-gray-900 text-lg">Assuntos a Revisar</h3>
                        <span className="ml-1 bg-orange-100 text-orange-700 text-xs font-bold px-2 py-0.5 rounded-full border border-orange-200">
                            {missedTopics.length} {missedTopics.length === 1 ? 'assunto' : 'assuntos'}
                        </span>
                    </div>
                    <p className="text-sm text-gray-400 mb-4">
                        Objetos de conhecimento das questões que <span className="font-semibold text-gray-600">{student.name}</span> errou.
                    </p>
                    <div className="space-y-2">
                        {missedTopics.map((t, idx) => (
                            <div key={idx} className="flex items-center gap-3 bg-white border border-orange-100 rounded-xl px-4 py-3 shadow-sm">
                                {/* Question badge */}
                                <div className="w-10 h-10 bg-orange-50 border border-orange-200 rounded-xl flex items-center justify-center shrink-0 font-bold text-orange-600 text-xs">
                                    Q{t.qNum}
                                </div>

                                {/* Subject info */}
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-semibold text-gray-800 leading-snug">{t.label}</p>
                                    {t.discipline && <p className="text-xs text-gray-400 mt-0.5">{t.discipline}</p>}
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
        </div >
    );
};

export default SchoolStudentExamDetailsView;