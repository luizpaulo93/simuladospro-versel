import React, { useMemo } from 'react';
import { Modal } from '../ui/Modal';
import { Exam, ExamSubmission } from '../../types';
import { QuestionStatistic, calculateStudentScoreWithStats } from '../../utils/tri/calculateTRI';
import { Activity, BookOpen, AlertCircle, BarChart2 } from 'lucide-react';

interface QuestionDetailsModalProps {
    isOpen: boolean;
    onClose: () => void;
    exam: Exam;
    questionNumber: number;
    questionStats: Record<number, QuestionStatistic>;
    studentSubmission?: ExamSubmission; // Passed if we are in an individual student report context
    subjects: import('../../types').Subject[];
    skills: import('../../types').Skill[];
}

export const QuestionDetailsModal: React.FC<QuestionDetailsModalProps> = ({
    isOpen,
    onClose,
    exam,
    questionNumber,
    questionStats,
    studentSubmission,
    subjects,
    skills
}) => {

    const stat = questionNumber ? questionStats[questionNumber] : null;
    const topic = questionNumber ? exam.questionTopics?.[questionNumber] : null;
    const correctAnswer = questionNumber ? exam.answerKey?.[questionNumber] : null;

    const studentAnswer = (studentSubmission && questionNumber) ? studentSubmission.answers[questionNumber] : null;
    const isStudentWrong = !!(studentAnswer && studentAnswer !== correctAnswer);

    const subjectName = useMemo(() => subjects.find(s => s.id === topic?.subjectId)?.name || topic?.subjectId, [topic, subjects]);
    const skillName = useMemo(() => {
        const s = skills.find(sk => sk.id === topic?.skillId);
        return s ? `${s.code} - ${s.description}` : topic?.skillId;
    }, [topic, skills]);

    // MUST be before any conditional return — Rules of Hooks
    const simulatedTriScore = useMemo(() => {
        if (!isStudentWrong || !studentSubmission || !correctAnswer) return null;
        if (exam.type === 'LIVRE' || exam.type === 'CESUPA') return null;
        const simulatedAnswers = { ...studentSubmission.answers };
        simulatedAnswers[questionNumber] = correctAnswer;
        const result = calculateStudentScoreWithStats(simulatedAnswers, exam, questionStats);
        return result.triScore;
    }, [isStudentWrong, studentSubmission, exam, questionNumber, correctAnswer, questionStats]);

    if (!questionNumber || !correctAnswer) {
        return <Modal isOpen={isOpen} onClose={onClose} title="Carregando..."><div className="h-32 flex items-center justify-center text-gray-400">Dados não disponíveis</div></Modal>;
    }

    const alternatives = ['A', 'B', 'C', 'D'];
    if (exam.type !== 'CESUPA') {
        alternatives.push('E');
    }

    const getDifficultyColor = (diff?: string) => {
        switch (diff) {
            case 'FÁCIL': return 'text-green-600 bg-green-50 border-green-200';
            case 'MÉDIA': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
            case 'DIFÍCIL': return 'text-red-600 bg-red-50 border-red-200';
            default: return 'text-gray-600 bg-gray-50 border-gray-200';
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={`Detalhes da Questão #${questionNumber}`}>
            <div className="space-y-6">

                {/* Top Info Banner */}
                <div className="flex bg-gray-50 rounded-xl p-4 border border-gray-100 items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center font-bold text-xl text-primary border border-gray-200 shadow-sm">
                            {correctAnswer}
                        </div>
                        <div>
                            <p className="text-sm text-gray-500 font-medium">Gabarito Oficial</p>
                            {stat && (
                                <span className={`text-xs font-bold px-2 py-0.5 rounded border mt-1 inline-block ${getDifficultyColor(stat?.difficultyLabel)}`}>
                                    {stat.difficultyLabel}
                                </span>
                            )}
                        </div>
                    </div>
                    {studentAnswer && (
                        <div className="flex items-center gap-3 text-right">
                            <div>
                                <p className="text-sm text-gray-500 font-medium">Sua Resposta</p>
                                <p className={`text-sm font-bold ${!isStudentWrong ? 'text-green-600' : 'text-red-600'}`}>
                                    {!isStudentWrong ? 'Correta' : 'Incorreta'}
                                </p>
                            </div>
                            <div className={`w-12 h-12 rounded-lg flex items-center justify-center font-bold text-xl border shadow-sm ${!isStudentWrong ? 'bg-green-50 text-green-600 border-green-200' : 'bg-red-50 text-red-600 border-red-200'}`}>
                                {studentAnswer}
                            </div>
                        </div>
                    )}
                </div>

                {/* Hypothetical TRI (Only shows if wrong and if ENEM) */}
                {simulatedTriScore && (
                    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100 rounded-xl p-4 flex items-start gap-4 animate-in fade-in slide-in-from-bottom-2">
                        <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center shrink-0 text-blue-600 shadow-sm">
                            <Activity className="w-5 h-5" />
                        </div>
                        <div>
                            <h4 className="font-bold text-blue-900 flex items-center gap-2">
                                Simulação de Desempenho
                                <span className="bg-blue-200 text-blue-800 text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full">Projeção</span>
                            </h4>
                            <p className="text-sm text-blue-800/80 mt-1">Se você tivesse acertado esta questão, o recálculo da sua rota de coerência geraria uma nota de:</p>
                            <p className="text-2xl font-black text-blue-700 mt-2">{simulatedTriScore}</p>
                        </div>
                    </div>
                )}

                {/* Topics Information */}
                {topic && (() => {
                    const hasArea = exam.type === 'ENEM' && topic.area;
                    const hasDiscipline = topic.disciplines && topic.disciplines.length > 0 && topic.disciplines[0];
                    const hasSubject = !!(subjectName && subjectName !== topic?.subjectId);
                    const hasCustomSubject = !!topic.customSubject;
                    const hasSkill = !!(topic.skillId && skillName && skillName !== topic.skillId);
                    const hasAnyContent = hasArea || hasDiscipline || hasSubject || hasCustomSubject || hasSkill;

                    if (!hasAnyContent) return null;

                    return (
                        <div>
                            <h4 className="flex items-center gap-2 font-bold text-gray-800 mb-3">
                                <BookOpen className="w-4 h-4 text-primary" />
                                Mapeamento Pedagógico
                            </h4>
                            <div className="bg-white border text-sm border-gray-100 rounded-xl overflow-hidden shadow-sm">
                                {hasArea && (
                                    <div className="grid grid-cols-3 border-b border-gray-50 p-3">
                                        <div className="col-span-1 border-r border-gray-100"><span className="text-gray-500 font-medium">Área</span></div>
                                        <div className="col-span-2 pl-3 font-semibold text-gray-800">{topic.area}</div>
                                    </div>
                                )}
                                {hasDiscipline && (
                                    <div className="grid grid-cols-3 border-b border-gray-50 p-3">
                                        <div className="col-span-1 border-r border-gray-100"><span className="text-gray-500 font-medium">Disciplina</span></div>
                                        <div className="col-span-2 pl-3 font-semibold text-gray-800">{topic.disciplines!.join(', ')}</div>
                                    </div>
                                )}
                                {hasSubject && (
                                    <div className={`grid grid-cols-3 p-3 bg-gray-50/50 ${(hasCustomSubject || hasSkill) ? 'border-b border-gray-50' : ''}`}>
                                        <div className="col-span-1 border-r border-gray-100"><span className="text-gray-500 font-medium">Objeto do Conhecimento</span></div>
                                        <div className="col-span-2 pl-3 font-semibold text-gray-800">{subjectName}</div>
                                    </div>
                                )}
                                {hasCustomSubject && (
                                    <div className={`grid grid-cols-3 p-3 bg-orange-50/30 ${hasSkill ? 'border-b border-gray-50' : ''}`}>
                                        <div className="col-span-1 border-r border-gray-100"><span className="text-orange-700 font-medium">Assunto Específico</span></div>
                                        <div className="col-span-2 pl-3 font-semibold text-gray-800">{topic.customSubject}</div>
                                    </div>
                                )}
                                {hasSkill && (
                                    <div className="grid grid-cols-3 p-3">
                                        <div className="col-span-1 border-r border-gray-100"><span className="text-gray-500 font-medium">Habilidade</span></div>
                                        <div className="col-span-2 pl-3 font-semibold text-gray-800">{skillName}</div>
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })()}

                {/* Alternatives Distribution */}
                {stat && stat.alternativesDistribution && (
                    <div>
                        <h4 className="flex items-center gap-2 font-bold text-gray-800 mb-3">
                            <BarChart2 className="w-4 h-4 text-primary" />
                            Distribuição de Respostas ({stat.totalAttempts} entregas)
                        </h4>
                        <div className="space-y-3 bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                            {alternatives.map(alt => {
                                const pct = stat.alternativesDistribution[alt] || 0;
                                const isCorrectAlt = alt === correctAnswer;
                                const isStudentAlt = alt === studentAnswer;

                                return (
                                    <div key={alt} className="flex items-center gap-3">
                                        <div className={`w-8 h-8 rounded shrink-0 flex items-center justify-center font-bold text-sm border 
                                    ${isCorrectAlt ? 'bg-green-50 border-green-400 text-green-700' :
                                                isStudentAlt ? 'bg-red-50 border-red-400 text-red-700' :
                                                    'bg-gray-50 border-gray-200 text-gray-600'}`
                                        }>
                                            {alt}
                                        </div>
                                        <div className="flex-1 bg-gray-100 h-3 rounded-full overflow-hidden relative">
                                            <div
                                                className={`absolute top-0 bottom-0 left-0 transition-all duration-1000 ease-out rounded-full 
                                            ${isCorrectAlt ? 'bg-green-500' : 'bg-gray-400'}
                                        `}
                                                style={{ width: `${pct}%` }}
                                            ></div>
                                        </div>
                                        <div className="w-12 text-right">
                                            <span className="text-sm font-bold text-gray-700">{pct.toFixed(1)}%</span>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                )}

                {/* Warning if no data */}
                {!stat && (
                    <div className="p-4 bg-yellow-50 text-yellow-800 rounded-lg flex items-center gap-3 text-sm">
                        <AlertCircle className="w-5 h-5" />
                        Ainda não há dados suficientes para processar as estatísticas desta questão.
                    </div>
                )}

            </div>
        </Modal>
    );
};
