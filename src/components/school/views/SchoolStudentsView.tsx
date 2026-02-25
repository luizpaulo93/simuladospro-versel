import React, { useState, useEffect } from 'react';
import { Student, Class, Exam, ExamSubmission } from '../../../types';
import { ArrowLeft, Plus, Search, Pencil, Trash2, Users, FileText, Trophy, BarChart2, CheckCircle, ChevronRight, Copy, Check, Upload, Phone } from 'lucide-react';
import { Modal } from '../../ui/Modal';
import { SelectionCard } from '../../ui/SelectionCard';
import { Input } from '../../ui/Input';
import { recalculateAllScores } from '../../../utils/tri/calculateTRI';
import SchoolMassRegistrationView from './SchoolMassRegistrationView';

interface SchoolStudentsViewProps {
    students: Student[];
    classes: Class[];
    exams: Exam[];
    examSubmissions?: ExamSubmission[];
    schoolId: string;
    onAdd: (data: Omit<Student, 'id' | 'code' | 'createdAt'>) => void;
    onEdit: (id: string, data: Partial<Student>) => void;
    onDelete: (id: string) => void;
    onBack: () => void;
    initialStudentId?: string | null;
    onSelectStudent?: (id: string | null) => void;
    onSelectExam?: (id: string) => void;
}

const SchoolStudentsView: React.FC<SchoolStudentsViewProps> = ({ students, classes, exams, examSubmissions = [], schoolId, onAdd, onEdit, onDelete, onBack, initialStudentId, onSelectStudent, onSelectExam }) => {
    const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [copiedCode, setCopiedCode] = useState<string | null>(null);
    const [showMassRegistration, setShowMassRegistration] = useState(false);

    const handleCopyCode = (code: string) => {
        navigator.clipboard.writeText(code);
        setCopiedCode(code);
        setTimeout(() => setCopiedCode(null), 2000);
    };

    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [deleteConfirmationId, setDeleteConfirmationId] = useState<string | null>(null);
    const [formData, setFormData] = useState({
        name: '',
        cpf: '',
        phone: '',
        birthDate: '',
        classId: ''
    });

    useEffect(() => {
        if (initialStudentId) {
            setSelectedStudentId(initialStudentId);
        }
    }, [initialStudentId]);

    // Scroll to top whenever the visible view changes
    useEffect(() => {
        window.scrollTo({ top: 0, behavior: 'instant' });
    }, [selectedStudentId, showMassRegistration]);

    const handleStudentSelect = (id: string | null) => {
        setSelectedStudentId(id);
        if (onSelectStudent) {
            onSelectStudent(id);
        }
    };

    const filtered = students.filter(s =>
        s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.code.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const getClassName = (classId: string) => classes.find(c => c.id === classId)?.name || 'N/A';

    // --- CRUD Handlers ---
    const handleOpenAdd = () => {
        setEditingId(null);
        setFormData({ name: '', cpf: '', phone: '', birthDate: '', classId: '' });
        setIsModalOpen(true);
    };

    const handleOpenEdit = (e: React.MouseEvent, student: Student) => {
        e.stopPropagation();
        setEditingId(student.id);
        setFormData({
            name: student.name,
            cpf: student.cpf || '',
            phone: student.phone || '',
            birthDate: student.birthDate || '',
            classId: student.classId
        });
        setIsModalOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (formData.classId && formData.name) {
            if (editingId) {
                onEdit(editingId, {
                    name: formData.name,
                    cpf: formData.cpf || undefined,
                    phone: formData.phone || undefined,
                    birthDate: formData.birthDate || undefined,
                    classId: formData.classId
                });
            } else {
                onAdd({
                    schoolId,
                    name: formData.name,
                    cpf: formData.cpf || undefined,
                    phone: formData.phone || undefined,
                    birthDate: formData.birthDate || undefined,
                    classId: formData.classId
                });
            }
            setFormData({ name: '', cpf: '', phone: '', birthDate: '', classId: '' });
            setIsModalOpen(false);
        }
    };

    const handleConfirmDelete = () => {
        if (deleteConfirmationId) {
            onDelete(deleteConfirmationId);
            setDeleteConfirmationId(null);
            if (selectedStudentId === deleteConfirmationId) {
                handleStudentSelect(null);
            }
        }
    };

    const handleDeleteClick = (e: React.MouseEvent, id: string) => {
        e.stopPropagation();
        setDeleteConfirmationId(id);
    };

    // --- DETAIL VIEW ---
    if (selectedStudentId) {
        const student = students.find(s => s.id === selectedStudentId);
        if (!student) {
            handleStudentSelect(null);
            return null;
        }

        // Filter exams taken by the student
        const studentSubmissions = examSubmissions.filter(s => s.studentId === student.id);
        const takenExamIds = studentSubmissions.map(s => s.examId);
        const studentExams = exams
            .filter(e => takenExamIds.includes(e.id))
            .sort((a, b) => {
                if (a.status === 'active' && b.status === 'closed') return -1;
                if (a.status === 'closed' && b.status === 'active') return 1;
                return 0;
            });

        // Calculate Stats
        const examsTakenCount = studentExams.length;

        // Calculate Average Accuracy and TRI
        let totalQuestions = 0;
        let totalCorrect = 0;
        let totalTri = 0;
        let triCount = 0;

        studentSubmissions.forEach(sub => {
            const exam = exams.find(e => e.id === sub.examId);
            if (exam) {
                totalQuestions += exam.questionCount;
                Object.entries(sub.answers).forEach(([qNum, ans]) => {
                    if (exam.answerKey && ans === exam.answerKey[parseInt(qNum)]) {
                        totalCorrect++;
                    }
                });

                // Calculate real TRI for this student in this exam
                const allResults = recalculateAllScores(exam, examSubmissions);
                const myResult = allResults.find(r => r.studentId === student.id);
                if (myResult) {
                    totalTri += parseFloat(myResult.triScore);
                    triCount++;
                }
            }
        });

        const accuracyAverage = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
        const triAverage = triCount > 0 ? (totalTri / triCount).toFixed(1) : '---';

        // Calculate Class Ranking
        const classStudents = students.filter(s => s.classId === student.classId);

        const studentScores = classStudents.map(s => {
            const sSubmissions = examSubmissions.filter(sub => sub.studentId === s.id);
            let sTotalTri = 0;
            let sTriCount = 0;

            sSubmissions.forEach(sub => {
                const exam = exams.find(e => e.id === sub.examId);
                if (exam) {
                    const allResults = recalculateAllScores(exam, examSubmissions);
                    const myResult = allResults.find(r => r.studentId === s.id);
                    if (myResult) {
                        sTotalTri += parseFloat(myResult.triScore);
                        sTriCount++;
                    }
                }
            });

            const avg = sTriCount > 0 ? sTotalTri / sTriCount : 0;
            return { studentId: s.id, avg };
        });

        // Sort descending by average score
        studentScores.sort((a, b) => b.avg - a.avg);
        const rankIndex = studentScores.findIndex(item => item.studentId === student.id);
        const rank = rankIndex !== -1 ? rankIndex + 1 : '-';
        const totalClassStudents = classStudents.length;

        return (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-6">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => handleStudentSelect(null)}
                            className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 transition-colors"
                        >
                            <ArrowLeft className="w-5 h-5" />
                        </button>
                        <div>
                            <h2 className="text-xl md:text-2xl font-bold text-gray-800">{student.name}</h2>
                            <div className="flex items-center gap-2 text-sm text-gray-500 mt-1">
                                <button
                                    onClick={() => handleCopyCode(student.code)}
                                    className="flex items-center gap-1.5 hover:bg-gray-100 px-2 py-0.5 rounded-md transition-colors group"
                                    title="Clique para copiar o código"
                                >
                                    <span className="font-mono font-medium text-gray-700 group-hover:text-primary transition-colors">
                                        {student.code}
                                    </span>
                                    {copiedCode === student.code ? (
                                        <Check className="w-3.5 h-3.5 text-green-500" />
                                    ) : (
                                        <Copy className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 text-gray-400 transition-opacity" />
                                    )}
                                </button>
                                <span>•</span>
                                <span>{getClassName(student.classId)}</span>
                            </div>
                        </div>
                    </div>
                    {/* WhatsApp button - only shown if student has phone */}
                    {student.phone && (
                        <a
                            href={`https://wa.me/${student.phone}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={`Enviar WhatsApp para ${student.name}`}
                            className="ml-auto flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-xl font-bold transition-colors shadow-sm"
                        >
                            <Phone className="w-4 h-4" />
                            WhatsApp
                        </a>
                    )}
                </div>

                {/* Top Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Ranking Card */}
                    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-start gap-4">
                        <div className="w-12 h-12 bg-yellow-50 rounded-xl flex items-center justify-center text-yellow-600 shrink-0">
                            <Trophy className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-sm font-bold text-gray-700">Ranking na Turma</p>
                            <div className="flex items-baseline gap-1 mt-1">
                                <h3 className="text-3xl font-bold text-yellow-600">{rank}º</h3>
                                <span className="text-sm text-gray-400 font-medium">de {totalClassStudents}</span>
                            </div>
                            <p className="text-xs text-gray-400">Posição geral</p>
                        </div>
                    </div>

                    {/* Accuracy Card */}
                    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-start gap-4">
                        <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 shrink-0">
                            <BarChart2 className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-sm font-bold text-gray-700">Média de Acertos</p>
                            <h3 className="text-3xl font-bold text-blue-600 mt-1">{accuracyAverage}%</h3>
                            <p className="text-xs text-gray-400">Aproveitamento total</p>
                        </div>
                    </div>

                    {/* TRI Average Card */}
                    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-start gap-4">
                        <div className="w-12 h-12 bg-green-50 rounded-xl flex items-center justify-center text-green-600 shrink-0">
                            <FileText className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-sm font-bold text-gray-700">Média TRI</p>
                            <h3 className="text-3xl font-bold text-green-600 mt-1">{triAverage}</h3>
                            <p className="text-xs text-gray-400">Nota média calculada</p>
                        </div>
                    </div>
                </div>

                {/* Performance History */}
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                    <h3 className="font-bold text-gray-800 text-lg mb-6">Simulados Realizados</h3>

                    <div className="space-y-4">
                        {studentExams.map((exam) => {
                            const sub = studentSubmissions.find(s => s.examId === exam.id);
                            let correct = 0;
                            if (sub) {
                                Object.entries(sub.answers).forEach(([q, a]) => {
                                    if (exam.answerKey && a === exam.answerKey[parseInt(q)]) correct++;
                                });
                            }
                            const acc = Math.round((correct / exam.questionCount) * 100);

                            // Calculate real TRI for this student in this exam
                            const allResults = recalculateAllScores(exam, examSubmissions);
                            const myResult = allResults.find(r => r.studentId === student.id);
                            const triScore = myResult ? myResult.triScore : '---';

                            return (
                                <div
                                    key={exam.id}
                                    onClick={() => onSelectExam && onSelectExam(exam.id)}
                                    className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border border-gray-100 rounded-2xl hover:bg-gray-50 transition-colors group cursor-pointer gap-4"
                                >
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 bg-green-50 rounded-xl flex items-center justify-center text-green-600 shrink-0 group-hover:bg-green-100 transition-colors">
                                            <FileText className="w-6 h-6" />
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-gray-900 text-base group-hover:text-primary transition-colors">{exam.title}</h4>
                                            <p className="text-xs text-gray-500 mt-1">Entregue em: {sub ? new Date(sub.submittedAt).toLocaleDateString() : '-'}</p>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-8 justify-between sm:justify-end w-full sm:w-auto pl-16 sm:pl-0">
                                        <div className="text-right">
                                            <span className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">NOTA TRI</span>
                                            <span className="text-lg font-bold text-green-600">
                                                {triScore}
                                            </span>
                                        </div>
                                        <div className="text-right">
                                            <span className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">ACERTOS</span>
                                            <span className="text-lg font-bold text-blue-600">
                                                {acc}%
                                            </span>
                                        </div>
                                        <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-primary transition-colors hidden sm:block" />
                                    </div>
                                </div>
                            )
                        })}

                        {studentExams.length === 0 && (
                            <div className="text-center py-12 text-gray-400">
                                Nenhum simulado realizado por este aluno ainda.
                            </div>
                        )}
                    </div>
                </div>
            </div >
        );
    }

    // --- LIST VIEW ---
    return (
        <div className="min-h-full">
            {showMassRegistration ? (
                <SchoolMassRegistrationView
                    classes={classes}
                    students={students}
                    schoolId={schoolId}
                    onBack={() => setShowMassRegistration(false)}
                    onAddStudent={onAdd}
                />
            ) : (
                <div className="animate-in fade-in duration-500">
                    {/* Header row: title + back */}
                    <div className="flex items-center gap-3 mb-4">
                        <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-lg text-gray-500">
                            <ArrowLeft className="w-5 h-5" />
                        </button>
                        <div>
                            <h2 className="text-xl md:text-2xl font-bold text-gray-800">Alunos Matriculados</h2>
                            <p className="text-gray-500 text-sm">Lista geral de estudantes.</p>
                        </div>
                    </div>

                    {/* Controls row: search + buttons */}
                    <div className="flex flex-col gap-3 mb-6 md:flex-row md:items-center md:justify-end">
                        {/* Search — full width on mobile */}
                        <div className="relative w-full md:w-64">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Buscar aluno..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 w-full bg-white text-gray-900"
                            />
                        </div>
                        {/* Buttons: side-by-side on mobile (50/50), inline on desktop */}
                        <div className="grid grid-cols-2 gap-3 md:flex md:gap-3">
                            <button
                                onClick={() => setShowMassRegistration(true)}
                                className="flex items-center justify-center gap-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-4 py-2 rounded-lg font-medium shadow-sm transition-colors border border-indigo-100 text-sm"
                            >
                                <Upload className="w-4 h-4 shrink-0" /> Cadastro em Massa
                            </button>
                            <button
                                onClick={handleOpenAdd}
                                className="flex items-center justify-center gap-2 bg-primary hover:bg-primary-dark text-white px-4 py-2 rounded-lg font-medium shadow-sm transition-colors text-sm"
                            >
                                <Plus className="w-4 h-4 shrink-0" /> Novo Aluno
                            </button>
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left min-w-[600px]">
                                <thead className="bg-gray-50 border-b border-gray-100">
                                    <tr>
                                        <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Nome</th>
                                        <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Matrícula (Código)</th>
                                        <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Turma</th>
                                        <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase text-right">Ações</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {filtered.map(student => (
                                        <tr
                                            key={student.id}
                                            onClick={() => handleStudentSelect(student.id)}
                                            className="hover:bg-gray-50 transition-colors cursor-pointer group"
                                            title="Clique para ver detalhes do aluno"
                                        >
                                            <td className="px-6 py-4 font-medium text-gray-900 group-hover:text-primary transition-colors">{student.name}</td>
                                            <td className="px-6 py-4" onClick={(e) => { e.stopPropagation(); handleCopyCode(student.code); }}>
                                                <div className="flex items-center gap-2 cursor-pointer hover:text-indigo-600 transition-colors w-fit group/code text-gray-600" title="Copiar código">
                                                    <span className="font-mono text-sm">{student.code}</span>
                                                    {copiedCode === student.code ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3 opacity-0 group-hover/code:opacity-100 transition-opacity" />}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded-md text-xs font-bold">
                                                    {getClassName(student.classId)}
                                                </span>
                                            </td>
                                            {/* Prevent click propagation on actions */}
                                            <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                                                <div className="flex items-center justify-end gap-2">
                                                    {student.phone && (
                                                        <a
                                                            href={`https://wa.me/${student.phone}`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            title="WhatsApp do aluno"
                                                            className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg"
                                                        >
                                                            <Phone className="w-4 h-4" />
                                                        </a>
                                                    )}
                                                    <button onClick={(e) => handleOpenEdit(e, student)} className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg">
                                                        <Pencil className="w-4 h-4" />
                                                    </button>
                                                    <button onClick={(e) => handleDeleteClick(e, student.id)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg">
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                    {filtered.length === 0 && (
                                        <tr>
                                            <td colSpan={4} className="px-6 py-12 text-center text-gray-400">Nenhum aluno encontrado.</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? "Editar Aluno" : "Novo Aluno"}>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <Input
                                    label="Nome Completo"
                                    required
                                    type="text"
                                    value={formData.name}
                                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                                />
                            </div>
                            <div>
                                <Input
                                    label="CPF (Apenas números) — Opcional"
                                    type="text"
                                    value={formData.cpf}
                                    onChange={e => setFormData({ ...formData, cpf: e.target.value })}
                                    placeholder="00000000000"
                                />
                                <p className="text-xs text-gray-400 mt-1">Usado para login do aluno.</p>
                            </div>
                            <div>
                                <Input
                                    label="Data de Nascimento — Opcional"
                                    type="text"
                                    value={formData.birthDate}
                                    onChange={e => setFormData({ ...formData, birthDate: e.target.value })}
                                    placeholder="DD/MM/AAAA"
                                />
                            </div>
                            <div>
                                <Input
                                    label="WhatsApp — Opcional"
                                    type="text"
                                    value={formData.phone}
                                    onChange={e => setFormData({ ...formData, phone: e.target.value.replace(/\D/g, '') })}
                                    placeholder="05591980461223"
                                />
                                <p className="text-xs text-gray-400 mt-1">Formato: código do país + DDD + número (14 dígitos). Ex: 05591980461223</p>
                            </div>

                            {/* Class Selection using Grid */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-3">Selecione a Turma</label>
                                <div className="grid grid-cols-2 gap-3 max-h-48 overflow-y-auto custom-scrollbar p-1">
                                    {classes.map(c => (
                                        <SelectionCard
                                            key={c.id}
                                            selected={formData.classId === c.id}
                                            onClick={() => setFormData({ ...formData, classId: c.id })}
                                            title={c.name}
                                            subtitle={`${c.studentCount} Alunos`}
                                            icon={<Users className="w-5 h-5" />}
                                        />
                                    ))}
                                    {classes.length === 0 && <p className="text-sm text-gray-400 col-span-2 text-center py-4">Nenhuma turma cadastrada.</p>}
                                </div>
                                {editingId && <p className="text-xs text-blue-500 mt-2">Nota: Mudar a turma não exclui o histórico de relatórios do aluno.</p>}
                            </div>

                            <div className="flex justify-end gap-3 pt-4">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium">Cancelar</button>
                                <button type="submit" className="px-4 py-2 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark">
                                    {editingId ? "Salvar Alterações" : "Matricular"}
                                </button>
                            </div>
                        </form>
                    </Modal>

                    {/* Delete Confirmation Modal */}
                    <Modal isOpen={!!deleteConfirmationId} onClose={() => setDeleteConfirmationId(null)} title="Excluir Aluno">
                        <div className="space-y-4">
                            <p className="text-gray-600">
                                Tem certeza que deseja excluir este aluno? Esta ação removerá o aluno e todos os dados relacionados permanentemente do sistema.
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
            )}
        </div>
    );
};

export default SchoolStudentsView;