import React, { useState } from 'react';
import { Class, Student, Exam, ExamSubmission } from '../../../types';
import { ArrowLeft, Plus, Users, ChevronRight, Trash2, Pencil, Trophy, BarChart2, FileText, Medal, Check, Copy } from 'lucide-react';
import { Modal } from '../../ui/Modal';
import { Input } from '../../ui/Input';
import { recalculateAllScores } from '../../../utils/tri/calculateTRI';

interface SchoolClassesViewProps {
    classes: Class[];
    students: Student[];
    exams: Exam[];
    examSubmissions: ExamSubmission[];
    schoolId: string;
    onAdd: (data: Omit<Class, 'id' | 'studentCount'>) => void;
    onEdit: (id: string, data: Partial<Class>) => void;
    onDelete: (id: string) => void;
    onBack: () => void;
    onSelectStudent?: (studentId: string) => void; // New prop
    onSelectExam?: (examId: string) => void;       // New prop
}

const SchoolClassesView: React.FC<SchoolClassesViewProps> = ({
    classes, students, exams, examSubmissions, schoolId,
    onAdd, onEdit, onDelete, onBack,
    onSelectStudent, onSelectExam
}) => {
    const [selectedClassId, setSelectedClassId] = useState<string | null>(null);

    // Modal states for CRUD
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [deleteConfirmationId, setDeleteConfirmationId] = useState<string | null>(null);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [name, setName] = useState('');
    const [copiedCode, setCopiedCode] = useState<string | null>(null);

    const handleCopyCode = (e: React.MouseEvent, code: string) => {
        e.stopPropagation();
        navigator.clipboard.writeText(code);
        setCopiedCode(code);
        setTimeout(() => setCopiedCode(null), 2000);
    };

    // --- CRUD HANDLERS ---
    const handleOpenAdd = () => {
        setEditingId(null);
        setName('');
        setIsModalOpen(true);
    };

    const handleOpenEdit = (e: React.MouseEvent, cls: Class) => {
        e.stopPropagation(); // Prevent opening details
        setEditingId(cls.id);
        setName(cls.name);
        setIsModalOpen(true);
    };

    const handleOpenDelete = (e: React.MouseEvent, id: string) => {
        e.stopPropagation(); // Prevent opening details
        setDeleteConfirmationId(id);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingId) {
            onEdit(editingId, { name });
        } else {
            onAdd({
                schoolId,
                name
            });
        }
        setName('');
        setIsModalOpen(false);
    };

    const handleConfirmDelete = () => {
        if (deleteConfirmationId) {
            onDelete(deleteConfirmationId);
            setDeleteConfirmationId(null);
            if (selectedClassId === deleteConfirmationId) {
                setSelectedClassId(null);
            }
        }
    };

    // Helper para estilo do ranking
    const getRankStyle = (index: number) => {
        switch (index) {
            case 0: return { bg: 'bg-yellow-50', border: 'border-yellow-200', text: 'text-yellow-700', icon: 'text-yellow-500', badge: 'bg-yellow-100' };
            case 1: return { bg: 'bg-slate-50', border: 'border-slate-200', text: 'text-slate-700', icon: 'text-slate-500', badge: 'bg-slate-100' };
            case 2: return { bg: 'bg-orange-50', border: 'border-orange-200', text: 'text-orange-800', icon: 'text-orange-600', badge: 'bg-orange-100' };
            default: return { bg: 'bg-white', border: 'border-gray-100', text: 'text-gray-700', icon: 'text-gray-400', badge: 'bg-gray-50' };
        }
    };

    // --- VIEW RENDERERS ---

    // 1. DETAIL VIEW (Dashboard da Turma)
    if (selectedClassId) {
        const currentClass = classes.find(c => c.id === selectedClassId);

        if (!currentClass) {
            setSelectedClassId(null);
            return null;
        }

        const classStudents = students.filter(s => s.classId === selectedClassId);

        // --- RANKING LOGIC (DYNAMIC) ---
        // Calculate average TRI score for each student in the class across all exams they took
        const studentRankData = classStudents.map(student => {
            // Find exams this student participated in
            const studentSubmissions = examSubmissions.filter(s => s.studentId === student.id);

            let totalTri = 0;
            let examCount = 0;

            // Process each submission to get the DYNAMIC TRI score
            studentSubmissions.forEach(sub => {
                const exam = exams.find(e => e.id === sub.examId);
                if (exam && exam.type === 'ENEM') {
                    // Recalculate score based on current global submissions for this exam
                    const allResults = recalculateAllScores(exam, examSubmissions);
                    const myResult = allResults.find(r => r.studentId === student.id);
                    if (myResult) {
                        totalTri += parseFloat(myResult.triScore);
                        examCount++;
                    }
                }
            });

            const avgScore = examCount > 0 ? totalTri / examCount : 0;
            return {
                ...student,
                avgScore,
                examCount
            };
        });

        // Sort by Average Score Descending
        const sortedStudents = studentRankData.sort((a, b) => b.avgScore - a.avgScore);

        const classExams = exams
            .filter(e => e.classIds.includes(selectedClassId))
            .sort((a, b) => {
                if (a.status === 'active' && b.status === 'closed') return -1;
                if (a.status === 'closed' && b.status === 'active') return 1;
                return 0;
            });

        return (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                {/* Header */}
                <div className="flex items-center gap-3 mb-6">
                    <button
                        onClick={() => setSelectedClassId(null)}
                        className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 transition-colors"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <h2 className="text-xl md:text-2xl font-bold text-gray-800">{currentClass.name}</h2>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Total Alunos */}
                    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                        <div className="flex items-start gap-4">
                            <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
                                <Users className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-gray-500">Total de Alunos</p>
                                <h3 className="text-2xl font-bold text-gray-900">{currentClass.studentCount}</h3>
                            </div>
                        </div>
                    </div>

                    {/* Média Geral TRI (Calculated) */}
                    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                        <div className="flex items-start gap-4">
                            <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center text-green-600">
                                <Trophy className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-gray-500">Média Geral TRI</p>
                                <h3 className="text-2xl font-bold text-green-600">
                                    {sortedStudents.length > 0
                                        ? (sortedStudents.reduce((acc, curr) => acc + curr.avgScore, 0) / sortedStudents.length).toFixed(1)
                                        : '---'}
                                </h3>
                                <p className="text-xs text-gray-400 mt-1">Calculada dinamicamente</p>
                            </div>
                        </div>
                    </div>

                    {/* Média Acertos */}
                    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
                        <div className="flex items-start gap-4">
                            <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
                                <BarChart2 className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-gray-500">Média de Acertos</p>
                                <h3 className="text-2xl font-bold text-blue-600">---</h3>
                                <p className="text-xs text-gray-400 mt-1">Dados indisponíveis</p>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                    {/* Ranking de Alunos */}
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex flex-col h-full min-h-[400px]">
                        <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center gap-2">
                                <Trophy className="w-5 h-5 text-yellow-500" />
                                <h3 className="font-bold text-gray-800">Ranking da Turma</h3>
                            </div>
                            <span className="text-xs font-medium text-gray-400">Ordenado por Média Geral</span>
                        </div>

                        <div className="space-y-3 flex-1 overflow-y-auto custom-scrollbar pr-2">
                            {sortedStudents.map((student, index) => {
                                const styles = getRankStyle(index);

                                return (
                                    <div
                                        key={student.id}
                                        onClick={() => onSelectStudent && onSelectStudent(student.id)}
                                        className={`flex items-center justify-between p-3 rounded-xl border transition-all ${styles.bg} ${styles.border} hover:shadow-md cursor-pointer`}
                                    >
                                        <div className="flex items-center gap-4">
                                            {/* Rank Position */}
                                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm shrink-0 ${styles.badge} ${styles.text}`}>
                                                {index < 3 ? <Medal className={`w-4 h-4 ${styles.icon}`} /> : `#${index + 1}`}
                                            </div>

                                            {/* Avatar & Name */}
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 bg-white border-2 border-white shadow-sm rounded-full flex items-center justify-center text-gray-500 text-sm font-bold shrink-0">
                                                    {student.name.charAt(0)}
                                                </div>
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <p className="text-sm font-bold text-gray-900 group-hover:text-primary transition-colors line-clamp-1">{student.name}</p>
                                                        {index === 0 && student.avgScore > 0 && <span className="text-[10px] bg-yellow-100 text-yellow-700 px-1.5 py-0.5 rounded font-bold shrink-0">Líder</span>}
                                                    </div>
                                                    <p
                                                        onClick={(e) => handleCopyCode(e, student.code)}
                                                        className="text-[10px] text-gray-400 font-mono flex items-center gap-1 cursor-pointer hover:text-indigo-600 transition-colors w-fit group/code"
                                                        title="Copiar código do aluno"
                                                    >
                                                        {student.code}
                                                        {copiedCode === student.code ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3 opacity-0 group-hover/code:opacity-100 transition-opacity" />}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Score */}
                                        <div className="text-right">
                                            <span className={`block font-bold ${index < 3 ? styles.text : 'text-gray-600'}`}>
                                                {student.avgScore > 0 ? student.avgScore.toFixed(1) : '---'}
                                            </span>
                                            <span className="text-[10px] text-gray-400">{student.examCount} Prova(s)</span>
                                        </div>
                                    </div>
                                );
                            })}
                            {sortedStudents.length === 0 && (
                                <p className="text-gray-400 text-sm text-center py-12">Nenhum aluno nesta turma para exibir no ranking.</p>
                            )}
                        </div>
                    </div>

                    {/* Simulados Atribuídos */}
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex flex-col h-full min-h-[400px]">
                        <div className="flex items-center gap-2 mb-6">
                            <FileText className="w-5 h-5 text-primary" />
                            <h3 className="font-bold text-gray-800">Simulados Atribuídos</h3>
                        </div>

                        <div className="space-y-3 flex-1 overflow-y-auto custom-scrollbar pr-2">
                            {classExams.map(exam => (
                                <div
                                    key={exam.id}
                                    onClick={() => onSelectExam && onSelectExam(exam.id)}
                                    className="flex items-center justify-between p-4 border border-gray-100 rounded-xl hover:bg-gray-50 transition-colors group cursor-pointer"
                                >
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center text-green-600 group-hover:bg-green-100 transition-colors shrink-0">
                                            <FileText className="w-5 h-5" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold text-gray-900 line-clamp-1">{exam.title}</p>
                                            <div className="flex flex-wrap items-center gap-2 mt-0.5">
                                                <span className="text-[10px] bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded font-medium">{new Date(exam.date).toLocaleDateString()}</span>
                                                <span className="text-[10px] text-gray-400">{exam.questionCount} Questões</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <div className="text-right shrink-0">
                                            <span className="block text-xs font-bold text-gray-700">{exam.deliveryCount || 0}</span>
                                            <span className="text-[10px] text-gray-400">Entregas</span>
                                        </div>
                                        <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-primary transition-colors" />
                                    </div>
                                </div>
                            ))}
                            {classExams.length === 0 && (
                                <div className="flex flex-col items-center justify-center h-48 text-gray-400 border-2 border-dashed border-gray-100 rounded-xl">
                                    <FileText className="w-8 h-8 mb-2 opacity-20" />
                                    <p className="text-sm">Nenhum simulado atribuído.</p>
                                </div>
                            )}
                        </div>
                    </div>

                </div>
            </div>
        );
    }

    // 2. LIST VIEW (Lista de Turmas)
    return (
        <div>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div className="flex items-center gap-3">
                    <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-lg text-gray-500">
                        <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div>
                        <h2 className="text-xl md:text-2xl font-bold text-gray-800">Minhas Turmas</h2>
                        <p className="text-gray-500 text-sm">Gerencie as turmas e períodos.</p>
                    </div>
                </div>
                <button
                    onClick={handleOpenAdd}
                    className="flex items-center justify-center gap-2 bg-primary hover:bg-primary-dark text-white px-4 py-2 rounded-lg font-medium shadow-sm w-full md:w-auto"
                >
                    <Plus className="w-4 h-4" /> Nova Turma
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {classes.map(cls => (
                    <div
                        key={cls.id}
                        onClick={() => setSelectedClassId(cls.id)}
                        className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm hover:shadow-md hover:border-primary/30 transition-all group relative cursor-pointer"
                    >
                        <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center mb-4 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                            <Users className="w-6 h-6" />
                        </div>
                        <h3 className="text-lg font-bold text-gray-900">{cls.name}</h3>
                        <p className="text-sm text-gray-500 mb-6">Turma Ativa</p>

                        <div className="flex items-center justify-between pt-4 border-t border-gray-50">
                            <span className="text-sm font-medium text-gray-600">{cls.studentCount} Alunos</span>
                            <button className="text-primary text-xs font-bold flex items-center hover:underline">
                                Detalhes <ChevronRight className="w-3 h-3 ml-1" />
                            </button>
                        </div>

                        {/* Actions buttons */}
                        <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                            <button onClick={(e) => handleOpenEdit(e, cls)} className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg" title="Editar Turma">
                                <Pencil className="w-4 h-4" />
                            </button>
                            <button onClick={(e) => handleOpenDelete(e, cls.id)} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg" title="Excluir Turma">
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                ))}
                {classes.length === 0 && (
                    <div className="col-span-full py-12 text-center text-gray-400 bg-white rounded-2xl border border-dashed border-gray-200">
                        Nenhuma turma encontrada.
                    </div>
                )}
            </div>

            <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? "Editar Turma" : "Nova Turma"}>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <Input
                            label="Nome da Turma"
                            required
                            type="text"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            placeholder="Ex: 3º Ano A - Manhã"
                        />
                    </div>
                    <div className="flex justify-end gap-3 pt-2">
                        <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium">Cancelar</button>
                        <button type="submit" className="px-4 py-2 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark">
                            {editingId ? "Salvar Alterações" : "Salvar"}
                        </button>
                    </div>
                </form>
            </Modal>

            {/* Delete Confirmation Modal */}
            <Modal isOpen={!!deleteConfirmationId} onClose={() => setDeleteConfirmationId(null)} title="Excluir Turma">
                <div className="space-y-4">
                    <p className="text-gray-600">
                        Tem certeza que deseja excluir esta turma? <br />
                        <span className="font-bold text-red-600">Atenção:</span> Todos os alunos vinculados a esta turma e seus dados serão afetados.
                    </p>
                    <div className="flex justify-end gap-3 pt-2">
                        <button onClick={() => setDeleteConfirmationId(null)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium">Cancelar</button>
                        <button onClick={handleConfirmDelete} className="px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 flex items-center gap-2">
                            <Trash2 className="w-4 h-4" /> Excluir
                        </button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};

export default SchoolClassesView;