import React, { useState, useMemo, useCallback } from 'react';
import { Student, School, Class, Exam, ExamSubmission, Subject, Skill } from '../../types';
import { ArrowLeft, BookOpen, CheckCircle2, Trophy, ChevronRight, Flame, Zap, Leaf, RotateCcw, Search, X, Filter, Tag, Layers, Brain, GraduationCap, FlaskConical } from 'lucide-react';
import { calculateExamStatistics } from '../../utils/tri/calculateTRI';

interface StudyPlannerBoardProps {
    student: Student;
    school: School;
    cls: Class;
    exams: Exam[];
    submissions: ExamSubmission[];
    subjects: Subject[];
    skills: Skill[];
    onBack: () => void;
}

type CardStatus = 'study' | 'review' | 'done';

interface StudyCard {
    id: string;
    examId: string;
    examTitle: string;
    examDate: string;
    schoolName: string;
    questionNumber: number;
    subjectLabel: string;
    discipline: string;
    area: string;
    skillCode?: string;
    skillName?: string;
    hitRate: number;
    priority: 'high' | 'medium' | 'low';
    status: CardStatus;
}

const STORAGE_KEY_PREFIX = 'study_planner_';

const getStorageKey = (studentId: string) => `${STORAGE_KEY_PREFIX}${studentId}`;

const StudyPlannerBoard: React.FC<StudyPlannerBoardProps> = ({
    student,
    school,
    cls,
    exams,
    submissions,
    subjects,
    skills,
    onBack
}) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [filterField, setFilterField] = useState<'all' | 'subject' | 'discipline' | 'area' | 'skill' | 'object'>('all');

    // Load saved card statuses from localStorage
    const loadSavedStatuses = useCallback((): Record<string, CardStatus> => {
        try {
            const stored = localStorage.getItem(getStorageKey(student.id));
            if (stored) return JSON.parse(stored);
        } catch (e) {
            console.error('Failed to load study planner state', e);
        }
        return {};
    }, [student.id]);

    const [cardStatuses, setCardStatuses] = useState<Record<string, CardStatus>>(loadSavedStatuses);

    // Save to localStorage whenever statuses change
    const updateCardStatus = useCallback((cardId: string, newStatus: CardStatus) => {
        setCardStatuses(prev => {
            const updated = { ...prev, [cardId]: newStatus };
            localStorage.setItem(getStorageKey(student.id), JSON.stringify(updated));
            return updated;
        });
    }, [student.id]);

    // Generate all study cards from closed exams with submissions
    const allCards: StudyCard[] = useMemo(() => {
        const cards: StudyCard[] = [];
        const closedExams = exams.filter(e =>
            e.status === 'closed' &&
            e.classIds.includes(cls.id) &&
            e.questionTopics
        );

        closedExams.forEach(exam => {
            const submission = submissions.find(s => s.examId === exam.id && s.studentId === student.id);
            if (!submission) return;

            const stats = calculateExamStatistics(exam, submissions);

            for (let qNum = 1; qNum <= exam.questionCount; qNum++) {
                const studentAnswer = submission.answers[qNum];
                const correctAnswer = exam.answerKey?.[qNum];
                if (!studentAnswer || !correctAnswer || studentAnswer === correctAnswer) continue;

                const topic = exam.questionTopics?.[qNum];
                if (!topic) continue;

                let subjectLabel: string | undefined;
                if (topic.customSubject) {
                    subjectLabel = topic.customSubject;
                } else if (topic.subjectId) {
                    const found = subjects.find(s => s.id === topic.subjectId);
                    subjectLabel = found?.name;
                }
                if (!subjectLabel) continue;

                const qStat = stats[qNum];
                const hitRate = qStat ? Math.round(qStat.hitRate) : 50;

                let priority: 'high' | 'medium' | 'low';
                if (hitRate >= 60) priority = 'high';
                else if (hitRate >= 35) priority = 'medium';
                else priority = 'low';

                const cardId = `${exam.id}_q${qNum}`;
                const skill = topic.skillId ? skills.find(s => s.id === topic.skillId) : undefined;

                cards.push({
                    id: cardId,
                    examId: exam.id,
                    examTitle: exam.title,
                    examDate: exam.date,
                    schoolName: school.name,
                    questionNumber: qNum,
                    subjectLabel,
                    discipline: topic.disciplines?.[0] || '',
                    area: topic.area || '',
                    skillCode: skill?.code,
                    skillName: skill?.description,
                    hitRate,
                    priority,
                    status: cardStatuses[cardId] || 'study'
                });
            }
        });

        // Sort by priority: high first, then medium, then low
        const priorityOrder = { high: 0, medium: 1, low: 2 };
        cards.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);

        return cards;
    }, [exams, submissions, student.id, cls.id, subjects, skills, school.name, cardStatuses]);

    // Filter cards based on search term and field
    const filteredCards = useMemo(() => {
        if (!searchTerm.trim()) return allCards;

        const lowSearch = searchTerm.toLowerCase();
        return allCards.filter(card => {
            switch (filterField) {
                case 'subject':
                    return card.subjectLabel.toLowerCase().includes(lowSearch);
                case 'object':
                    // objeto do conhecimento maps to subjectLabel (it's the topic/subject)
                    return card.subjectLabel.toLowerCase().includes(lowSearch);
                case 'discipline':
                    return card.discipline.toLowerCase().includes(lowSearch);
                case 'area':
                    return card.area.toLowerCase().includes(lowSearch);
                case 'skill':
                    return (
                        (card.skillCode?.toLowerCase().includes(lowSearch) ?? false) ||
                        (card.skillName?.toLowerCase().includes(lowSearch) ?? false)
                    );
                default:
                    return (
                        card.subjectLabel.toLowerCase().includes(lowSearch) ||
                        card.discipline.toLowerCase().includes(lowSearch) ||
                        card.area.toLowerCase().includes(lowSearch) ||
                        (card.skillCode?.toLowerCase().includes(lowSearch) ?? false) ||
                        (card.skillName?.toLowerCase().includes(lowSearch) ?? false) ||
                        card.examTitle.toLowerCase().includes(lowSearch)
                    );
            }
        });
    }, [allCards, searchTerm, filterField]);

    // Split cards by column
    const studyCards = filteredCards.filter(c => c.status === 'study');
    const reviewCards = filteredCards.filter(c => c.status === 'review');
    const doneCards = filteredCards.filter(c => c.status === 'done');

    // Progress
    const totalCards = allCards.length;
    const doneCount = doneCards.length;
    const progressPercent = totalCards > 0 ? Math.round((doneCount / totalCards) * 100) : 0;

    const handleAdvance = (card: StudyCard) => {
        if (card.status === 'study') {
            updateCardStatus(card.id, 'review');
        } else if (card.status === 'review') {
            updateCardStatus(card.id, 'done');
        }
    };

    const handleRevert = (card: StudyCard) => {
        if (card.status === 'review') {
            updateCardStatus(card.id, 'study');
        } else if (card.status === 'done') {
            updateCardStatus(card.id, 'review');
        }
    };

    const getPriorityStyles = (priority: 'high' | 'medium' | 'low') => {
        switch (priority) {
            case 'high':
                return {
                    border: 'border-l-red-500',
                    bg: 'bg-red-50/60',
                    badge: 'bg-red-100 text-red-700 border-red-200',
                    badgeLabel: 'Alta',
                    icon: <Flame className="w-3.5 h-3.5" />,
                    dot: 'bg-red-500'
                };
            case 'medium':
                return {
                    border: 'border-l-amber-400',
                    bg: 'bg-amber-50/40',
                    badge: 'bg-amber-100 text-amber-700 border-amber-200',
                    badgeLabel: 'Média',
                    icon: <Zap className="w-3.5 h-3.5" />,
                    dot: 'bg-amber-400'
                };
            case 'low':
                return {
                    border: 'border-l-emerald-400',
                    bg: 'bg-emerald-50/40',
                    badge: 'bg-emerald-100 text-emerald-700 border-emerald-200',
                    badgeLabel: 'Baixa',
                    icon: <Leaf className="w-3.5 h-3.5" />,
                    dot: 'bg-emerald-400'
                };
        }
    };

    const renderCard = (card: StudyCard) => {
        const ps = getPriorityStyles(card.priority);
        const isDone = card.status === 'done';

        return (
            <div
                key={card.id}
                className={`
          rounded-xl border border-l-4 ${ps.border} ${isDone ? 'bg-white/60 opacity-70' : 'bg-white'}
          shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden
        `}
            >
                {/* Priority bar */}
                <div className={`px-4 pt-3.5 pb-2`}>
                    <div className="flex items-start justify-between gap-2 mb-2">
                        <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${ps.badge}`}>
                            {ps.icon}
                            Prioridade {ps.badgeLabel}
                        </span>
                        <span className="text-[10px] font-medium text-gray-400">Q{card.questionNumber}</span>
                    </div>

                    {/* Subject (highlight) */}
                    <h4 className={`text-sm font-bold leading-snug mb-1.5 ${isDone ? 'text-gray-400 line-through' : 'text-gray-900'}`}>
                        {card.subjectLabel.length > 80 ? card.subjectLabel.substring(0, 80) + '...' : card.subjectLabel}
                    </h4>

                    {/* Meta info */}
                    {card.discipline && (
                        <p className="text-[11px] text-gray-400 font-medium mb-2">{card.discipline}</p>
                    )}

                    <div className="flex flex-col gap-1 text-[11px] text-gray-500">
                        {card.area && (
                            <div className="flex items-center gap-1.5">
                                <span className="px-1.5 py-0.5 bg-gray-100 text-gray-600 rounded text-[9px] font-bold uppercase tracking-wider">
                                    {card.area}
                                </span>
                            </div>
                        )}
                        {card.skillCode && (
                            <div className="flex items-start gap-1">
                                <span className="font-bold text-blue-600 shrink-0">{card.skillCode}:</span>
                                <span className="text-gray-400 italic line-clamp-1">{card.skillName}</span>
                            </div>
                        )}
                        <div className="flex items-center gap-1.5 mt-1">
                            <span className="font-semibold text-gray-600">{card.schoolName}</span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span>{card.examTitle}</span>
                            <span className="text-gray-400">{new Date(card.examDate).toLocaleDateString('pt-BR')}</span>
                        </div>
                    </div>
                </div>

                {/* Action */}
                <div className="border-t border-gray-100 px-3 py-2 flex items-center justify-between gap-2">
                    {card.status !== 'study' && (
                        <button
                            onClick={() => handleRevert(card)}
                            className="text-[11px] text-gray-400 hover:text-gray-600 transition-colors flex items-center gap-1"
                        >
                            <RotateCcw className="w-3 h-3" />
                            Voltar
                        </button>
                    )}
                    {card.status !== 'done' ? (
                        <button
                            onClick={() => handleAdvance(card)}
                            className={`
                ml-auto text-[12px] font-bold flex items-center gap-1 px-3 py-1.5 rounded-lg transition-all
                ${card.status === 'study'
                                    ? 'bg-blue-50 text-blue-600 hover:bg-blue-100 border border-blue-200'
                                    : 'bg-green-50 text-green-600 hover:bg-green-100 border border-green-200'
                                }
              `}
                        >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {card.status === 'study' ? 'Estudei' : 'Revisei'}
                        </button>
                    ) : (
                        <span className="ml-auto text-[11px] font-bold text-green-500 flex items-center gap-1">
                            <Trophy className="w-3.5 h-3.5" />
                            Concluído
                        </span>
                    )}
                </div>
            </div>
        );
    };

    const columnConfig = [
        {
            key: 'study' as const,
            title: 'Preciso Estudar',
            icon: <BookOpen className="w-5 h-5" />,
            cards: studyCards,
            headerBg: 'bg-red-50 border-red-200',
            headerText: 'text-red-700',
            countBg: 'bg-red-100 text-red-700',
            emptyText: 'Nenhum assunto pendente para estudar!'
        },
        {
            key: 'review' as const,
            title: 'Preciso Revisar',
            icon: <ChevronRight className="w-5 h-5" />,
            cards: reviewCards,
            headerBg: 'bg-amber-50 border-amber-200',
            headerText: 'text-amber-700',
            countBg: 'bg-amber-100 text-amber-700',
            emptyText: 'Marque "Estudei" para mover cards aqui.'
        },
        {
            key: 'done' as const,
            title: 'Missão Cumprida',
            icon: <Trophy className="w-5 h-5" />,
            cards: doneCards,
            headerBg: 'bg-green-50 border-green-200',
            headerText: 'text-green-700',
            countBg: 'bg-green-100 text-green-700',
            emptyText: 'Complete seus estudos e revisões!'
        }
    ];

    // Filter chip definitions
    type FilterChip = { key: typeof filterField; label: string; icon: React.ReactNode; placeholder: string; color: string; activeColor: string };
    const filterChips: FilterChip[] = [
        { key: 'all', label: 'Geral', icon: <Search className="w-3.5 h-3.5" />, placeholder: 'Buscar em tudo...', color: 'bg-gray-100 text-gray-600 border-gray-200 hover:bg-gray-200', activeColor: 'bg-gray-800 text-white border-gray-800' },
        { key: 'subject', label: 'Assunto', icon: <Tag className="w-3.5 h-3.5" />, placeholder: 'Ex: Funções do 2º grau...', color: 'bg-blue-50 text-blue-600 border-blue-200 hover:bg-blue-100', activeColor: 'bg-blue-600 text-white border-blue-600' },
        { key: 'object', label: 'Obj. Conhecimento', icon: <Layers className="w-3.5 h-3.5" />, placeholder: 'Ex: Geometria plana...', color: 'bg-indigo-50 text-indigo-600 border-indigo-200 hover:bg-indigo-100', activeColor: 'bg-indigo-600 text-white border-indigo-600' },
        { key: 'skill', label: 'Habilidade', icon: <Brain className="w-3.5 h-3.5" />, placeholder: 'Ex: EF09MA13 ou descrição...', color: 'bg-violet-50 text-violet-600 border-violet-200 hover:bg-violet-100', activeColor: 'bg-violet-600 text-white border-violet-600' },
        { key: 'discipline', label: 'Disciplina', icon: <GraduationCap className="w-3.5 h-3.5" />, placeholder: 'Ex: Matemática...', color: 'bg-amber-50 text-amber-600 border-amber-200 hover:bg-amber-100', activeColor: 'bg-amber-500 text-white border-amber-500' },
        { key: 'area', label: 'Área do Conhecimento', icon: <FlaskConical className="w-3.5 h-3.5" />, placeholder: 'Ex: Ciências da Natureza...', color: 'bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100', activeColor: 'bg-emerald-600 text-white border-emerald-600' },
    ];

    const activeChip = filterChips.find(c => c.key === filterField) ?? filterChips[0];
    const hasActiveFilter = searchTerm.trim().length > 0;

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col">
            {/* Header */}
            <header className="bg-white border-b border-gray-100 sticky top-0 z-20">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={onBack}
                            className="text-gray-400 hover:text-gray-600 transition-colors"
                        >
                            <ArrowLeft className="w-5 h-5" />
                        </button>
                        <div>
                            <h1 className="text-lg font-bold text-gray-900 leading-tight flex items-center gap-2">
                                <BookOpen className="w-5 h-5 text-blue-600" />
                                Planner de Estudos
                            </h1>
                            <p className="text-xs text-gray-400">{school.name} • {cls.name}</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 sm:gap-4">
                        {/* Progress */}
                        {totalCards > 0 && (
                            <div className="hidden sm:flex items-center gap-3">
                                <div className="text-right">
                                    <span className="text-xs font-bold text-gray-500">Progresso</span>
                                    <div className="flex items-baseline gap-1">
                                        <span className="text-lg font-bold text-green-600">{progressPercent}%</span>
                                        <span className="text-[10px] text-gray-400">{doneCount}/{totalCards}</span>
                                    </div>
                                </div>
                                <div className="w-24 h-2.5 bg-gray-100 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-gradient-to-r from-green-400 to-emerald-500 rounded-full transition-all duration-500"
                                        style={{ width: `${progressPercent}%` }}
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Search & Filter Bar */}
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-3 pt-1 space-y-2">
                    {/* Search input */}
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                            type="text"
                            placeholder={activeChip.placeholder}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full h-10 pl-9 pr-10 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                        />
                        {hasActiveFilter && (
                            <button
                                onClick={() => setSearchTerm('')}
                                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 hover:bg-gray-200 rounded-full text-gray-400 transition-colors"
                                title="Limpar busca"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        )}
                    </div>

                    {/* Filter chips */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1 shrink-0">
                            <Filter className="w-3 h-3" />
                            Filtrar por:
                        </span>
                        {filterChips.map(chip => (
                            <button
                                key={chip.key}
                                onClick={() => {
                                    setFilterField(chip.key);
                                    setSearchTerm('');
                                }}
                                className={`
                                    inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full border transition-all duration-150
                                    ${filterField === chip.key ? chip.activeColor : chip.color}
                                `}
                            >
                                {chip.icon}
                                {chip.label}
                            </button>
                        ))}
                        {hasActiveFilter && (
                            <span className="ml-auto text-[10px] font-bold text-blue-600 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full">
                                {filteredCards.length} resultado{filteredCards.length !== 1 ? 's' : ''}
                            </span>
                        )}
                    </div>
                </div>

                {/* Mobile progress bar */}
                {totalCards > 0 && (
                    <div className="sm:hidden px-4 pb-3">
                        <div className="flex items-center justify-between text-xs mb-1">
                            <span className="font-bold text-gray-500">Progresso geral</span>
                            <span className="font-bold text-green-600">{progressPercent}% ({doneCount}/{totalCards})</span>
                        </div>
                        <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-gradient-to-r from-green-400 to-emerald-500 rounded-full transition-all duration-500"
                                style={{ width: `${progressPercent}%` }}
                            />
                        </div>
                    </div>
                )}
            </header>

            {/* Board */}
            <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full">
                {totalCards === 0 ? (
                    <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-gray-200">
                        <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4 text-green-400">
                            <Trophy className="w-10 h-10" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 mb-2">Nenhum assunto pendente!</h3>
                        <p className="text-gray-500 max-w-md mx-auto">
                            Quando simulados forem encerrados, os assuntos das questões que você errar aparecerão aqui como cards de estudo.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                        {columnConfig.map(col => (
                            <div key={col.key} className="flex flex-col">
                                {/* Column header */}
                                <div className={`flex items-center justify-between px-4 py-3 rounded-xl border mb-3 ${col.headerBg}`}>
                                    <div className={`flex items-center gap-2 font-bold text-sm ${col.headerText}`}>
                                        {col.icon}
                                        {col.title}
                                    </div>
                                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${col.countBg}`}>
                                        {col.cards.length}
                                    </span>
                                </div>

                                {/* Cards */}
                                <div className="space-y-3 flex-1">
                                    {col.cards.length === 0 ? (
                                        <div className="text-center py-10 bg-white border border-dashed border-gray-200 rounded-xl">
                                            <p className="text-sm text-gray-400">{col.emptyText}</p>
                                        </div>
                                    ) : (
                                        col.cards.map(card => renderCard(card))
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
};

export default StudyPlannerBoard;
