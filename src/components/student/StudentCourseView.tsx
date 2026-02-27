import React, { useState, useMemo, useEffect } from 'react';
import { Student, School, Class, Exam, ExamSubmission } from '../../types';
import { ArrowLeft, FileText, CheckCircle, Clock, AlertCircle, ChevronRight, PlayCircle, BarChart2 } from 'lucide-react';
import { recalculateAllScores } from '../../utils/tri/calculateTRI';
import StudentExamReportView from './StudentExamReportView';
import StudentExamTakingView from './StudentExamTakingView';

interface StudentCourseViewProps {
    student: Student;
    school: School;
    cls: Class;
    exams: Exam[];
    submissions: ExamSubmission[];
    subjects: import('../../types').Subject[];
    skills: import('../../types').Skill[];
    onBack: () => void;
    onTakeExam: (examId: string, answers: Record<number, string>, startedAt: string, totalTimeSeconds: number) => void;
}

const StudentCourseView: React.FC<StudentCourseViewProps> = ({ student, school, cls, exams, submissions, subjects, skills, onBack, onTakeExam }) => {
    const [selectedExamId, setSelectedExamId] = useState<string | null>(null);
    const [viewMode, setViewMode] = useState<'list' | 'taking' | 'report' | 'missed'>('list');

    // Filter exams for this class
    const classExams = exams
        .filter(e => e.classIds.includes(cls.id))
        .sort((a, b) => {
            const hasSubA = submissions.some(s => s.examId === a.id && s.studentId === student.id);
            const hasSubB = submissions.some(s => s.examId === b.id && s.studentId === student.id);

            const isPriorityA = a.status === 'active' && !hasSubA;
            const isPriorityB = b.status === 'active' && !hasSubB;

            if (isPriorityA && !isPriorityB) return -1;
            if (!isPriorityA && isPriorityB) return 1;

            if (a.status === 'active' && b.status === 'closed') return -1;
            if (a.status === 'closed' && b.status === 'active') return 1;

            return 0;
        });

    const handleExamClick = (examId: string) => {
        const exam = exams.find(e => e.id === examId);
        if (!exam) return;

        const submission = submissions.find(s => s.examId === examId && s.studentId === student.id);
        setSelectedExamId(examId);

        if (submission) {
            setViewMode('report');
        } else if (exam.status === 'closed') {
            setViewMode('missed');
        } else {
            setViewMode('taking');
        }
    };

    useEffect(() => {
        const autoExamId = localStorage.getItem('scannedExamId');
        if (autoExamId) {
            handleExamClick(autoExamId);
            localStorage.removeItem('scannedExamId');
        }
    }, [exams, submissions, student.id]);

    const handleSubmitExam = (answers: Record<number, string>, startedAt: string, totalTimeSeconds: number) => {
        if (selectedExamId) {
            onTakeExam(selectedExamId, answers, startedAt, totalTimeSeconds);
            setViewMode('report');
        }
    };

    if (viewMode === 'missed' && selectedExamId) {
        const exam = exams.find(e => e.id === selectedExamId);
        if (!exam) return null;

        return (
            <div className="min-h-screen bg-gray-50 flex flex-col">
                <header className="bg-white border-b border-gray-100 sticky top-0 z-10">
                    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center">
                        <button onClick={() => { setViewMode('list'); setSelectedExamId(null); }} className="text-gray-400 hover:text-gray-600 transition-colors">
                            <ArrowLeft className="w-5 h-5" />
                        </button>
                    </div>
                </header>
                <main className="flex-1 flex items-center justify-center px-4 py-12">
                    <div className="bg-white rounded-3xl shadow-xl border-t-4 border-red-400 p-10 text-center flex flex-col items-center w-full max-w-md">
                        <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center text-5xl mb-5">
                            😔
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 mb-2">Você perdeu este simulado</h2>
                        <p className="text-gray-500 text-sm mb-2">
                            O prazo para responder <span className="font-semibold text-gray-700">{exam.title}</span> foi encerrado e não encontramos sua entrega.
                        </p>
                        <p className="text-gray-400 text-xs mb-6">Não perca o próximo! Fique atento aos prazos de entrega.</p>
                        <button
                            onClick={() => { setViewMode('list'); setSelectedExamId(null); }}
                            className="px-8 py-3 bg-gray-900 hover:bg-gray-800 text-white font-bold rounded-xl transition-colors"
                        >
                            Voltar ao Painel
                        </button>
                    </div>
                </main>
            </div>
        );
    }

    if (viewMode === 'report' && selectedExamId) {
        const exam = exams.find(e => e.id === selectedExamId);
        if (!exam) return null;

        return (
            <StudentExamReportView
                exam={exam}
                student={student}
                submissions={submissions}
                subjects={subjects}
                skills={skills}
                onBack={() => {
                    setViewMode('list');
                    setSelectedExamId(null);
                }}
            />
        );
    }

    if (viewMode === 'taking' && selectedExamId) {
        const exam = exams.find(e => e.id === selectedExamId);
        if (!exam) return null;

        return (
            <StudentExamTakingView
                exam={exam}
                student={student}
                onSubmit={handleSubmitExam}
                onBack={() => {
                    setViewMode('list');
                    setSelectedExamId(null);
                }}
            />
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col">
            {/* Header */}
            <header className="bg-white border-b border-gray-100 sticky top-0 z-10">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={onBack}
                            className="text-gray-400 hover:text-gray-600 transition-colors shrink-0"
                        >
                            <ArrowLeft className="w-5 h-5" />
                        </button>
                        <div className="flex items-center gap-3 overflow-hidden">
                            <div className="w-10 h-10 bg-white rounded-lg border border-gray-100 flex items-center justify-center shrink-0 overflow-hidden">
                                {school.logo ? (
                                    <img src={school.logo} alt={school.name} className="w-full h-full object-contain p-0.5" />
                                ) : (
                                    <FileText className="w-5 h-5 text-primary" />
                                )}
                            </div>
                            <div className="truncate">
                                <h1 className="text-lg font-bold text-gray-900 leading-tight truncate">{school.name}</h1>
                                <p className="text-xs text-gray-500 font-medium">{cls.name} • {student.name}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </header>

            <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
                <div className="mb-8">
                    <h2 className="text-2xl font-bold text-gray-900">Simulados Disponíveis</h2>
                    <p className="text-gray-500 mt-1">Acompanhe seus simulados e resultados.</p>
                </div>

                <div className="space-y-4">
                    {classExams.map(exam => {
                        const submission = submissions.find(s => s.examId === exam.id && s.studentId === student.id);
                        const isDone = !!submission;

                        let scoreInfo = null;
                        if (isDone) {
                            let correct = 0;
                            Object.entries(submission.answers).forEach(([q, a]) => {
                                if (exam.answerKey && a === exam.answerKey[parseInt(q)]) correct++;
                            });
                            const acc = Math.round((correct / exam.questionCount) * 100);
                            scoreInfo = { acc };
                        }

                        const showReportState = isDone || exam.status === 'closed';

                        return (
                            <div
                                key={exam.id}
                                onClick={() => handleExamClick(exam.id)}
                                className={`
                                    bg-white rounded-[1rem] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer transition-all group
                                    ${showReportState ? 'border border-green-100 hover:shadow-md' : 'border border-gray-100 hover:shadow-md'}
                                `}
                            >
                                <div className="flex items-center gap-5">
                                    <div className={`
                                        w-12 h-12 rounded-[0.8rem] flex items-center justify-center shrink-0
                                        ${showReportState ? 'bg-green-50 text-green-500 border border-green-100/50' : 'bg-blue-50 text-blue-500 border border-blue-100/50'}
                                    `}>
                                        <FileText className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-[#1a202c] text-lg group-hover:text-blue-600 transition-colors leading-tight">
                                            {exam.title}
                                        </h3>
                                        <div className="flex items-center gap-2 mt-1.5 text-sm text-gray-500 font-medium tracking-tight">
                                            <span className="flex items-center gap-1">
                                                <Clock className="w-3.5 h-3.5" />
                                                {new Date(exam.date).toLocaleDateString('pt-BR')}
                                            </span>
                                            <span>•</span>
                                            <span>{exam.questionCount} Questões</span>
                                            <span>•</span>
                                            <span className="text-gray-800">{exam.type}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center justify-end gap-4 w-full sm:w-auto pl-[3.25rem] sm:pl-0">
                                    {showReportState ? (
                                        <div className="flex items-center gap-6">
                                            {isDone && scoreInfo ? (
                                                <div className="flex flex-col items-center justify-center">
                                                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest leading-none mb-1">Acertos</span>
                                                    <span className="text-xl font-bold text-blue-600 leading-none">{scoreInfo.acc}%</span>
                                                </div>
                                            ) : (
                                                <div className="flex flex-col items-center justify-center">
                                                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest leading-none mb-1">Status</span>
                                                    <span className="text-sm font-bold text-red-500 leading-none">Perdido</span>
                                                </div>
                                            )}
                                            <div className="flex items-center gap-1 text-[15px] font-medium text-gray-400 group-hover:text-blue-600 transition-colors">
                                                Ver Relatório <ChevronRight className="w-4 h-4 ml-0.5" />
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-2 text-blue-600 font-medium bg-blue-50/80 px-5 py-2.5 rounded-xl group-hover:bg-blue-100 transition-colors">
                                            <PlayCircle className="w-[18px] h-[18px]" />
                                            <span className="text-[15px]">Responder Agora</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}

                    {classExams.length === 0 && (
                        <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-200">
                            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-300">
                                <FileText className="w-8 h-8" />
                            </div>
                            <h3 className="text-lg font-medium text-gray-900">Nenhum simulado disponível</h3>
                            <p className="text-gray-500 mt-1">Você não possui simulados pendentes ou realizados nesta turma.</p>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
};

export default StudentCourseView;
