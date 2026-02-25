import React, { useMemo, useState } from 'react';
import { Exam, Class, Student, ExamSubmission } from '../../../types';
import { ArrowLeft, CheckCircle, BarChart2, Trophy, ChevronRight, ToggleLeft, ToggleRight, HelpCircle, ArrowUpDown, Filter, Lock, X, Check, Copy, Edit2 } from 'lucide-react';
import { calculateClassTRIAverage, calculateExamStatistics, recalculateAllScores } from '../../../utils/tri/calculateTRI';
import { QuestionDetailsModal } from '../../shared/QuestionDetailsModal';
import { Modal } from '../../ui/Modal';
import { AnswerSheetGenerator } from '../scanner/AnswerSheetGenerator';

interface SchoolExamDetailsViewProps {
    exam: Exam;
    classes: Class[];
    students: Student[];
    examSubmissions: ExamSubmission[];
    subjects: import('../../../types').Subject[];
    skills: import('../../../types').Skill[];
    school: import('../../../types').School;
    onBack: () => void;
    onUpdateStatus: (status: 'active' | 'closed') => void;
    onNavigateToStudentExamReport?: (studentId: string) => void;
    onEditExamRequest?: (mode: 'basic' | 'topics') => void;
}

const SchoolExamDetailsView: React.FC<SchoolExamDetailsViewProps> = ({ exam, classes, students, examSubmissions, subjects, skills, school, onBack, onUpdateStatus, onNavigateToStudentExamReport, onEditExamRequest }) => {
    const [sortMode, setSortMode] = useState<'normal' | 'difficulty'>('normal');
    const [showRankingModal, setShowRankingModal] = useState(false);
    const [rankingClassFilter, setRankingClassFilter] = useState<string | null>(null);
    const [viewingClassId, setViewingClassId] = useState<string | null>(null);
    const [copiedCode, setCopiedCode] = useState<string | null>(null);
    const [selectedQuestionNum, setSelectedQuestionNum] = useState<number | null>(null);

    const handleCopyCode = (e: React.MouseEvent, code: string) => {
        e.stopPropagation();
        navigator.clipboard.writeText(code);
        setCopiedCode(code);
        setTimeout(() => setCopiedCode(null), 2000);
    };
    const participatingClasses = classes.filter(c => exam.classIds.includes(c.id));
    const isExamClosed = exam.status === 'closed';

    const filteredSubmissions = useMemo(() => {
        if (!viewingClassId) return examSubmissions;
        const classStudentIds = students.filter(s => s.classId === viewingClassId).map(s => s.id);
        return examSubmissions.filter(sub => classStudentIds.includes(sub.studentId));
    }, [examSubmissions, viewingClassId, students]);

    // Calcula estatísticas (taxa de acerto de cada questão) based on filtered submissions
    const stats = useMemo(() => calculateExamStatistics(exam, filteredSubmissions), [exam, filteredSubmissions]);

    // Calcula a média TRI dinâmica e ranking
    const { averageTRIScore, averageAccuracy, ranking, totalDeliveries } = useMemo(() => {
        let allResults;
        if (!viewingClassId) {
            allResults = recalculateAllScores(exam, examSubmissions);
        } else {
            // To keep TRI scores globally consistent, calculate globally, then filter!
            const globalResults = recalculateAllScores(exam, examSubmissions);
            const classStudentIds = students.filter(s => s.classId === viewingClassId).map(s => s.id);
            allResults = globalResults.filter((r: any) => classStudentIds.includes(r.studentId));
        }

        const sorted = [...allResults].sort((a: any, b: any) => parseFloat(String(b.triScore).replace(',', '.')) - parseFloat(String(a.triScore).replace(',', '.')));

        const validScores = sorted.map((r: any) => parseFloat(String(r.triScore).replace(',', '.')));
        const avg = validScores.length > 0 ? (validScores.reduce((acc, val) => acc + val, 0) / validScores.length).toFixed(1) : '---';

        const totalQuestions = exam.questionCount * allResults.length;
        let totalCorrect = 0;
        allResults.forEach((res: any) => {
            const sub = examSubmissions.find(s => s.studentId === res.studentId && s.examId === exam.id);
            if (sub) {
                Object.entries(sub.answers).forEach(([q, a]) => {
                    if (exam.answerKey && a === exam.answerKey[parseInt(q)]) totalCorrect++;
                });
            }
        });
        const acc = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;

        return { averageTRIScore: avg, averageAccuracy: acc, ranking: sorted, totalDeliveries: sorted.length };
    }, [exam, examSubmissions, viewingClassId, students]);

    // Prepara dados para exibição (questões)
    const displayedQuestions = useMemo(() => {
        const questionsDisplay = [];

        for (let i = 1; i <= exam.questionCount; i++) {
            // Dados estatísticos globais desta questão
            const qStat = stats[i];
            const hitRate = qStat ? Math.round(qStat.hitRate) : 0;
            const difficulty = qStat ? qStat.difficultyLabel : 'MÉDIA';

            questionsDisplay.push({
                qNum: i,
                correctAnswer: exam.answerKey ? exam.answerKey[i] : '-',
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
    }, [stats, sortMode, isExamClosed, exam]);

    const getDifficultyBadge = (diff: string) => {
        switch (diff) {
            case 'FÁCIL': return 'bg-green-100 text-green-700 border-green-200';
            case 'MÉDIA': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
            case 'DIFÍCIL': return 'bg-red-100 text-red-700 border-red-200';
            default: return 'bg-gray-100 text-gray-700';
        }
    };

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-12">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <button onClick={() => {
                        if (viewingClassId) setViewingClassId(null);
                        else onBack();
                    }} className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 transition-colors">
                        <ArrowLeft className="w-6 h-6" />
                    </button>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-800">
                            {viewingClassId ? `Relatório da Turma: ${classes.find(c => c.id === viewingClassId)?.name}` : exam.title}
                        </h1>
                        <p className="text-sm text-gray-500">
                            {viewingClassId ? exam.title : 'Relatório Geral de Desempenho'}
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                    <AnswerSheetGenerator
                        exam={exam}
                        classes={participatingClasses}
                        students={students}
                        school={school}
                    />
                    {onEditExamRequest && (
                        <>
                            <button
                                onClick={() => onEditExamRequest('topics')}
                                className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-[#F0F5FF] text-[#2563EB] px-4 py-2 rounded-xl text-sm font-bold border border-[#DBEAFE] hover:bg-blue-100 transition-colors"
                            >
                                <Edit2 className="w-4 h-4" /> Editar Assuntos
                            </button>
                            <button
                                onClick={() => onEditExamRequest('basic')}
                                className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-[#FFF8F1] text-[#EA580C] px-4 py-2 rounded-xl text-sm font-bold border border-[#FFEDD5] hover:bg-orange-100 transition-colors"
                            >
                                <Edit2 className="w-4 h-4" /> Editar Simulado
                            </button>
                        </>
                    )}
                    <div className="w-full md:w-auto flex items-center justify-between md:justify-center gap-3 bg-white px-4 py-2 rounded-xl border border-gray-100 shadow-sm mt-2 md:mt-0">
                        <button
                            onClick={() => onUpdateStatus(exam.status === 'active' ? 'closed' : 'active')}
                            className={`flex items-center gap-2 text-xs font-bold transition-colors uppercase tracking-wider ${exam.status === 'active' ? 'text-green-600' : 'text-gray-400'}`}
                        >
                            {exam.status === 'active' ? 'EM ANDAMENTO' : 'FINALIZADO'}
                            {exam.status === 'active'
                                ? <ToggleRight className="w-10 h-10 text-green-500 fill-green-500/20" />
                                : <ToggleLeft className="w-10 h-10" />
                            }
                        </button>
                        {exam.status === 'closed' && <span className="text-xs font-bold text-gray-400">FINALIZADO</span>}
                    </div>
                </div>
            </div>

            {/* Top Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div
                    onClick={() => {
                        setRankingClassFilter(viewingClassId); // Filter Ranking exactly to what we are viewing
                        setShowRankingModal(true);
                    }}
                    className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-start gap-4 hover:shadow-md transition-shadow cursor-pointer tracking-wider"
                >
                    <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 shrink-0">
                        <CheckCircle className="w-6 h-6" />
                    </div>
                    <div>
                        <p className="text-sm font-bold text-gray-700">Participação</p>
                        <h3 className="text-3xl font-bold text-gray-900 mt-1">{totalDeliveries}</h3>
                        <p className="text-xs text-gray-400">Total de entregas</p>
                    </div>
                </div>

                {exam.type === 'ENEM' && (
                    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-start gap-4 hover:shadow-md transition-shadow">
                        <div className="w-12 h-12 bg-green-50 rounded-xl flex items-center justify-center text-green-600 shrink-0">
                            <Trophy className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-sm font-bold text-gray-700">Média TRI</p>
                            <h3 className="text-3xl font-bold text-green-600 mt-1">{averageTRIScore}</h3>
                            <p className="text-xs text-gray-400">Pontuação média calculada</p>
                        </div>
                    </div>
                )}

                <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-start gap-4 hover:shadow-md transition-shadow">
                    <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 shrink-0">
                        <BarChart2 className="w-6 h-6" />
                    </div>
                    <div>
                        <p className="text-sm font-bold text-gray-700">Média de Acertos</p>
                        <h3 className="text-3xl font-bold text-blue-600 mt-1">{averageAccuracy}%</h3>
                        <p className="text-xs text-gray-400">Porcentagem média</p>
                    </div>
                </div>
            </div>

            {/* Análise de Alternativas */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
                    <div className="flex items-center gap-2">
                        <HelpCircle className="w-5 h-5 text-primary" />
                        <h3 className="font-bold text-lg text-gray-900">Análise de Questões (Geral)</h3>
                    </div>

                    {/* Slider / Toggle de Ordenação */}
                    <div className="bg-gray-100 p-1 rounded-xl flex items-center relative w-fit">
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
                            className="border border-gray-100 rounded-xl p-3 flex flex-col items-center justify-between h-28 shadow-sm transition-all bg-white cursor-pointer hover:shadow-md hover:scale-105"
                        >
                            <div className="w-full flex justify-between items-start">
                                <span className="text-[10px] font-bold text-gray-400 bg-gray-50 border border-gray-100 px-1.5 rounded">#{q.qNum}</span>
                                <span className="text-xs font-bold text-primary">{q.correctAnswer}</span>
                            </div>

                            <div className="flex flex-col items-center">
                                <span className="text-xl font-bold text-gray-800">
                                    {q.generalAccuracy}%
                                </span>
                            </div>

                            <div className="w-full">
                                <span className={`text-[9px] font-bold px-2 py-0.5 rounded border block w-full text-center uppercase tracking-wide ${getDifficultyBadge(q.difficultyLabel)}`}>
                                    {q.difficultyLabel}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Desempenho por Turma (Hide if viewing specific class) */}
            {
                !viewingClassId && (
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                        <div className="p-6 border-b border-gray-100">
                            <h3 className="font-bold text-lg text-gray-900">Desempenho por Turma</h3>
                            <p className="text-sm text-gray-500">Clique na turma para ver o relatório específico e ranking.</p>
                        </div>
                        <div className="divide-y divide-gray-100">
                            {participatingClasses.map(cls => {
                                // Calculate specific class average
                                const cStudents = students.filter(s => s.classId === cls.id).map(s => s.id);
                                const cResults = recalculateAllScores(exam, examSubmissions).filter((r: any) => cStudents.includes(r.studentId));
                                const cScores = cResults.map((r: any) => parseFloat(String(r.triScore).replace(',', '.')));
                                const cAvg = cScores.length > 0 ? (cScores.reduce((a, b) => a + b, 0) / cScores.length).toFixed(1) : '---';

                                return (
                                    <div
                                        key={cls.id}
                                        onClick={() => {
                                            setViewingClassId(cls.id);
                                        }}
                                        className="p-4 hover:bg-gray-50 flex items-center justify-between transition-colors cursor-pointer group"
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 bg-purple-50 rounded-lg flex items-center justify-center text-purple-600 font-bold text-sm">
                                                {cls.name.charAt(0)}
                                            </div>
                                            <div>
                                                <p className="font-bold text-gray-900 group-hover:text-primary transition-colors">{cls.name}</p>
                                                <p className="text-xs text-gray-500">{cls.studentCount} Alunos Matriculados</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-6">
                                            <div className="text-right">
                                                <span className="block text-sm font-bold text-green-600">{cAvg}</span>
                                                <span className="text-[10px] text-gray-400 uppercase">Média TRI</span>
                                            </div>
                                            <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-primary transition-colors" />
                                        </div>
                                    </div>
                                );
                            })}
                            {participatingClasses.length === 0 && (
                                <div className="p-8 text-center text-gray-400">
                                    Nenhuma turma vinculada a este simulado.
                                </div>
                            )}
                        </div>
                    </div>
                )
            }

            <Modal
                isOpen={showRankingModal}
                onClose={() => setShowRankingModal(false)}
                title={rankingClassFilter
                    ? `Relatório da Turma: ${classes.find(c => c.id === rankingClassFilter)?.name}`
                    : 'Participações & Ranking Geral'}
            >
                <div className="space-y-3">
                    {(() => {
                        const filteredRanking = ranking.filter((res: any) => {
                            if (!rankingClassFilter) return true;
                            const studentObj = students.find(s => s.id === res.studentId);
                            return studentObj && studentObj.classId === rankingClassFilter;
                        });

                        if (filteredRanking.length === 0) {
                            return (
                                <div className="text-center text-gray-500 py-8">
                                    Nenhuma participação registrada para esta visualização.
                                </div>
                            );
                        }

                        return filteredRanking.map((res: any, index: number) => {
                            const studentObj = students.find(s => s.id === res.studentId);
                            return (
                                <div
                                    key={res.studentId}
                                    onClick={() => {
                                        if (onNavigateToStudentExamReport) {
                                            onNavigateToStudentExamReport(res.studentId);
                                        }
                                    }}
                                    className="flex items-center justify-between p-4 bg-gray-50 hover:bg-indigo-50/50 border border-gray-100 rounded-xl cursor-pointer transition-colors group"
                                >
                                    <div className="flex items-center gap-4">
                                        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm ${index === 0 ? 'bg-yellow-100 text-yellow-700' : index === 1 ? 'bg-gray-200 text-gray-700' : index === 2 ? 'bg-orange-100 text-orange-700' : 'bg-white border text-gray-600'}`}>
                                            {index + 1}º
                                        </div>
                                        <div>
                                            <p className="font-bold text-gray-900 group-hover:text-indigo-700 transition-colors">{studentObj?.name || 'Aluno Desconhecido'}</p>
                                            <p
                                                onClick={(e) => handleCopyCode(e, studentObj?.code || res.studentId)}
                                                className="text-xs text-gray-500 font-mono flex items-center gap-1 cursor-pointer hover:text-indigo-600 transition-colors w-fit group/code"
                                                title="Copiar código"
                                            >
                                                {studentObj?.code || res.studentId}
                                                {copiedCode === (studentObj?.code || res.studentId) ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3 opacity-0 group-hover/code:opacity-100 transition-opacity" />}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="text-right flex items-center gap-6">
                                        {exam.type === 'ENEM' ? (
                                            <div>
                                                <span className="block text-lg font-bold text-green-600">{res.triScore}</span>
                                                <span className="text-[10px] text-gray-400 uppercase tracking-wider">Nota TRI</span>
                                            </div>
                                        ) : (
                                            <div>
                                                <span className="block text-lg font-bold text-blue-600">{Math.round((res.correctCount / exam.questionCount) * 100)}%</span>
                                                <span className="text-[10px] text-gray-400 uppercase tracking-wider">Acertos</span>
                                            </div>
                                        )}
                                        <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-indigo-500 transition-colors" />
                                    </div>
                                </div>
                            );
                        });
                    })()}
                </div>
            </Modal>
            <QuestionDetailsModal
                isOpen={selectedQuestionNum !== null}
                onClose={() => setSelectedQuestionNum(null)}
                exam={exam}
                questionNumber={selectedQuestionNum || 0}
                questionStats={stats}
                subjects={subjects}
                skills={skills}
            />
        </div >
    );
};

export default SchoolExamDetailsView;