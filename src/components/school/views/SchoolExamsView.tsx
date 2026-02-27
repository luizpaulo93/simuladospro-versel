import React, { useState, useEffect } from 'react';
import { Exam, Class, Subject, Skill } from '../../../types';
import { Plus, BarChart2, Trash2, ArrowLeft, Calendar, Users, FileText, ChevronDown, CheckCircle, ChevronRight, ChevronLeft, Edit2, Image, Upload, X, Eye } from 'lucide-react';
import { Modal } from '../../ui/Modal';
import { SelectionCard } from '../../ui/SelectionCard';
import { Input } from '../../ui/Input';

interface SchoolExamsViewProps {
  exams: Exam[];
  classes: Class[];
  schoolId: string;
  subjects: Subject[];
  skills: Skill[];
  onAdd: (data: Omit<Exam, 'id'>) => void;
  onEdit: (id: string, data: Partial<Exam>) => void;
  onDelete: (id: string) => void;
  onBack: () => void;
  onSelectExam?: (id: string) => void;
  options?: any;
  editingExamId?: string | null;
  editingExamMode?: 'basic' | 'topics' | null;
  onClearEditingExamId?: () => void;
  onEditComplete?: () => void;
}

const handleSaveCurrentTopicGlobal = (
  isEditing: boolean,
  editingId: string | null,
  formData: Partial<Exam>,
  onEdit: (id: string, data: Partial<Exam>) => void
) => {
  if (isEditing && editingId) {
    onEdit(editingId, { questionTopics: formData.questionTopics });
  }
};

const EXAM_TYPES = [
  { id: 'CN', label: 'Ciências da Natureza', badge: 'CN', color: 'bg-green-100 text-green-700' },
  { id: 'CH', label: 'Ciências Humanas', badge: 'CH', color: 'bg-orange-100 text-orange-700' },
  { id: 'LI', label: 'Linguagens', badge: 'LI', color: 'bg-yellow-100 text-yellow-700' },
  { id: 'MA', label: 'Matemática', badge: 'MA', color: 'bg-blue-100 text-blue-700' },
  { id: 'ENEM1', label: '1º Dia ENEM', badge: 'EN', color: 'bg-purple-100 text-purple-700' },
  { id: 'ENEM2', label: '2º Dia ENEM', badge: 'EN', color: 'bg-indigo-100 text-indigo-700' },
  { id: 'CESUPA', label: 'CESUPA', badge: 'CE', color: 'bg-pink-100 text-pink-700' },
  { id: 'LIVRE', label: 'Simulado Livre', badge: 'LI', color: 'bg-gray-100 text-gray-700' },
];

const SchoolExamsView: React.FC<SchoolExamsViewProps> = ({ exams, classes, schoolId, subjects, skills, onAdd, onEdit, onDelete, onBack, onSelectExam, editingExamId, editingExamMode, onClearEditingExamId, onEditComplete }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleteConfirmationId, setDeleteConfirmationId] = useState<string | null>(null);
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState<Partial<Exam>>({
    title: '',
    type: 'ENEM1',
    date: '',
    classIds: [],
    questionCount: 90, // Default ENEM1
    answerKey: {},
    questionTopics: {}
  });

  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [currentTopicQuestion, setCurrentTopicQuestion] = useState(1);

  const resetForm = () => {
    setFormData({
      title: '',
      type: 'ENEM1',
      date: new Date().toISOString().split('T')[0],
      classIds: [],
      questionCount: 90,
      answerKey: {},
      questionTopics: {}
    });
    setStep(1);
    setCurrentTopicQuestion(1);
  };

  const handleOpenEdit = (exam: Exam, mode: 'basic' | 'topics') => {
    setFormData({
      title: exam.title,
      type: exam.type,
      date: exam.date,
      classIds: exam.classIds,
      questionCount: exam.questionCount,
      answerKey: exam.answerKey || {},
      questionTopics: exam.questionTopics || {}
    });
    setIsEditing(true);
    setEditingId(exam.id);

    if (mode === 'topics') {
      // Encontre a primeira questão sem assunto
      let firstEmptyQuestion = 1;
      for (let i = 1; i <= exam.questionCount; i++) {
        const topic = exam.questionTopics?.[i];
        if (!topic || (!topic.subjectId && !topic.customSubject)) {
          firstEmptyQuestion = i;
          break;
        }
      }
      setCurrentTopicQuestion(firstEmptyQuestion);
      setStep(3); // Vai direto para a aba de assuntos
    } else {
      setStep(1); // Vai para as configurações básicas
    }

    setIsModalOpen(true);
  };

  useEffect(() => {
    if (editingExamId && editingExamMode) {
      const examToEdit = exams.find(e => e.id === editingExamId);
      if (examToEdit) {
        handleOpenEdit(examToEdit, editingExamMode);
      }
      if (onClearEditingExamId) {
        onClearEditingExamId();
      }
    }
  }, [editingExamId, editingExamMode, exams]);

  const handleOpenAdd = () => {
    resetForm();
    setIsEditing(false);
    setEditingId(null);
    setIsModalOpen(true);
  };

  const handleTypeSelect = (type: string) => {
    let qCount = 0;
    // Definição das quantidades fixas
    if (type === 'CN' || type === 'CH' || type === 'LI' || type === 'MA') qCount = 45;
    else if (type === 'ENEM1' || type === 'ENEM2') qCount = 90;
    else if (type === 'CESUPA') qCount = 60;
    else if (type === 'LIVRE') qCount = 0; // Usuário define

    setFormData({
      ...formData,
      type: type as any,
      questionCount: qCount,
      // Limpa o gabarito se mudar o tipo para evitar inconsistências
      answerKey: {}
    });
  };

  const toggleClass = (classId: string) => {
    const current = formData.classIds || [];
    if (current.includes(classId)) {
      setFormData({ ...formData, classIds: current.filter(id => id !== classId) });
    } else {
      setFormData({ ...formData, classIds: [...current, classId] });
    }
  };

  const handleAnswerChange = (qNum: number, answer: string) => {
    const newAnswerKey = {
      ...formData.answerKey,
      [qNum]: answer
    };

    setFormData(prev => ({
      ...prev,
      answerKey: newAnswerKey
    }));

    if (isEditing && editingId) {
      onEdit(editingId, { answerKey: newAnswerKey });
    }
  };

  const handleNextStep = () => {
    const missingFields = [];

    // Validação de Título
    if (!formData.title || formData.title.trim() === '') {
      missingFields.push("Título do Simulado");
    }

    // Validação de Questões (Simulado Livre)
    if (formData.type === 'LIVRE') {
      if (!formData.questionCount || formData.questionCount <= 0) {
        missingFields.push("Quantidade de Questões");
      }
    }

    // Validação de Turma
    if (!formData.classIds || formData.classIds.length === 0) {
      missingFields.push("Seleção de Turma");
    }

    if (missingFields.length > 0) {
      alert(`Atenção! Para prosseguir para o gabarito, preencha:\n\n- ${missingFields.join('\n- ')}`);
      return;
    }

    // Auto-fill empty answers with 'A'
    const currentAnswers = { ...(formData.answerKey || {}) };
    const qCount = formData.questionCount || 45;
    let hasChanges = false;

    for (let i = 1; i <= qCount; i++) {
      if (!currentAnswers[i]) {
        currentAnswers[i] = 'A';
        hasChanges = true;
      }
    }

    if (hasChanges) {
      setFormData(prev => ({ ...prev, answerKey: currentAnswers }));
    }

    if (isEditing && editingId) {
      onEdit(editingId, {
        title: formData.title,
        type: formData.type,
        date: formData.date,
        classIds: formData.classIds,
        questionCount: formData.questionCount,
        answerKey: hasChanges ? currentAnswers : formData.answerKey
      });
    }

    setStep(2);
  };

  const handleSubmit = () => {
    if (formData.title && formData.classIds?.length) {
      if (isEditing && editingId) {
        onEdit(editingId, {
          title: formData.title,
          type: formData.type,
          date: formData.date,
          classIds: formData.classIds,
          questionCount: formData.questionCount,
          answerKey: formData.answerKey,
          questionTopics: formData.questionTopics
        });
        setIsModalOpen(false);
        if (onEditComplete) onEditComplete();
      } else {
        onAdd({
          schoolId,
          title: formData.title,
          type: formData.type as any,
          date: formData.date || new Date().toISOString(),
          classIds: formData.classIds,
          questionCount: formData.questionCount || 45,
          status: 'active',
          answerKey: formData.answerKey || {},
          questionTopics: formData.questionTopics || {},
          deliveryCount: 0
        });
        setIsModalOpen(false);
      }
    }
  };

  const handleConfirmDelete = () => {
    if (deleteConfirmationId) {
      onDelete(deleteConfirmationId);
      setDeleteConfirmationId(null);
    }
  };

  const getLabelForType = (type: string) => EXAM_TYPES.find(t => t.id === type)?.label || type;

  const getAutoArea = (qNum: number) => {
    if (formData.type === 'CN') return 'Ciências da Natureza';
    if (formData.type === 'CH') return 'Ciências Humanas';
    if (formData.type === 'LI') return 'Linguagens';
    if (formData.type === 'MA') return 'Matemática';
    if (formData.type === 'ENEM1') return qNum <= 45 ? 'Linguagens' : 'Ciências Humanas';
    if (formData.type === 'ENEM2') return qNum <= 45 ? 'Ciências da Natureza' : 'Matemática';
    return '';
  };

  const isLivreOrCesupa = formData.type === 'LIVRE' || formData.type === 'CESUPA';
  const isCesupa = formData.type === 'CESUPA' || formData.title?.toUpperCase().includes('CESUPA');

  const currentTopic = formData.questionTopics?.[currentTopicQuestion] || {
    area: isLivreOrCesupa ? '' : getAutoArea(currentTopicQuestion),
    disciplines: [],
    subjectId: '',
    customSubject: '',
    skillId: ''
  };

  // Enforce auto-area if not livre/cesupa
  if (!isLivreOrCesupa && currentTopic.area !== getAutoArea(currentTopicQuestion)) {
    currentTopic.area = getAutoArea(currentTopicQuestion);
  }

  const handleTopicChange = (field: string, value: any) => {
    const newTopic = {
      ...currentTopic,
      [field]: value,
      // Reset dependent fields
      ...(field === 'area' ? { disciplines: [], subjectId: '', skillId: '' } : {}),
      ...(field === 'disciplines' ? { subjectId: '' } : {})
    };

    const newTopics = {
      ...formData.questionTopics,
      [currentTopicQuestion]: newTopic
    };

    setFormData(prev => ({
      ...prev,
      questionTopics: newTopics
    }));

    if (isEditing && editingId) {
      onEdit(editingId, { questionTopics: newTopics });
    }
  };

  const toggleDiscipline = (disc: string) => {
    const current = currentTopic.disciplines || [];
    const updated = current.includes(disc)
      ? current.filter((d: string) => d !== disc)
      : [...current, disc];
    handleTopicChange('disciplines', updated);
  };

  const cesupaDisciplines = ['Língua Portuguesa', 'Biologia', 'Química', 'Matemática', 'Física', 'História', 'Geografia', 'Literatura', 'Inglês', 'Espanhol'];
  const livreDisciplines = [...cesupaDisciplines, 'Filosofia', 'Sociologia', 'Artes'];

  const availableAreas = Array.from(new Set(subjects.map(s => s.area))) as string[];

  let availableDisciplines: string[] = [];
  if (isCesupa) {
    availableDisciplines = cesupaDisciplines;
  } else if (formData.type === 'LIVRE') {
    availableDisciplines = livreDisciplines;
  } else {
    availableDisciplines = Array.from(new Set(subjects.filter(s => s.area === currentTopic.area).map(s => s.discipline))) as string[];
  }

  const availableSubjects = subjects.filter(s => s.area === currentTopic.area && (currentTopic.disciplines || []).includes(s.discipline));
  const availableSkills = skills.filter(s => s.area === currentTopic.area);

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 hover:text-gray-700 transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-gray-900">Gerenciar Simulados</h2>
            <p className="text-gray-500 text-sm">Crie, edite e acompanhe as provas.</p>
          </div>
        </div>
        <button
          onClick={handleOpenAdd}
          className="flex items-center justify-center gap-2 bg-primary hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium shadow-sm w-full md:w-auto transition-colors shadow-primary/20"
        >
          <Plus className="w-4 h-4" /> Novo Simulado
        </button>
      </div>

      <div className="space-y-4">
        {[...exams].sort((a, b) => {
          if (a.status === 'active' && b.status === 'closed') return -1;
          if (a.status === 'closed' && b.status === 'active') return 1;
          return 0;
        }).map(exam => (
          <div
            key={exam.id}
            onClick={() => onSelectExam && onSelectExam(exam.id)}
            className="bg-white p-4 md:p-6 rounded-2xl border border-gray-100 flex flex-col md:flex-row md:items-center justify-between shadow-sm hover:shadow-md hover:border-primary/30 transition-all gap-4 cursor-pointer group"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-green-50 rounded-xl flex items-center justify-center text-green-600 shrink-0 group-hover:bg-green-500 group-hover:text-white transition-colors">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 mb-1">
                  <h3 className="font-bold text-gray-900 text-lg group-hover:text-primary transition-colors">{exam.title}</h3>
                  <span className="w-fit px-2 py-0.5 rounded-full bg-gray-100 text-xs font-bold text-gray-600 uppercase border border-gray-200">
                    {getLabelForType(exam.type)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-500">
                  <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {new Date(exam.date).toLocaleDateString()}</span>
                  <span className="flex items-center gap-1"><FileText className="w-3 h-3" /> {exam.questionCount} Questões</span>
                  <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {exam.classIds.length} Turmas</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between md:justify-end gap-6 border-t border-gray-100 md:border-t-0 pt-4 md:pt-0">
              <div className="text-center">
                <span className="block text-2xl font-bold text-primary">{exam.deliveryCount || 0}</span>
                <span className="text-xs text-gray-500 font-bold">ENTREGAS</span>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={(e) => { e.stopPropagation(); onSelectExam && onSelectExam(exam.id); }}
                  className="p-2 border border-gray-200 rounded-lg text-gray-400 hover:text-primary hover:border-primary/30 hover:bg-primary/5 transition-colors"
                  title="Relatório Detalhado"
                >
                  <BarChart2 className="w-4 h-4" />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); setDeleteConfirmationId(exam.id); }}
                  className="p-2 border border-gray-200 rounded-lg text-gray-400 hover:text-red-500 hover:border-red-200 hover:bg-red-50 transition-colors"
                  title="Excluir"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
        {exams.length === 0 && (
          <div className="text-center py-12 bg-gray-50 rounded-2xl border border-dashed border-gray-300 text-gray-500">
            Nenhum simulado cadastrado.
          </div>
        )}
      </div>

      {/* WIZARD MODAL */}
      <Modal isOpen={isModalOpen} onClose={() => { setIsModalOpen(false); if (isEditing && onEditComplete) onEditComplete(); }} title={isEditing ? "Editar Simulado" : "Novo Simulado"}>
        <div className="w-full text-gray-700">
          <div className="mb-4 text-xs text-gray-500 font-medium uppercase tracking-wide">
            Etapa {step} de {isLivreOrCesupa ? '3' : '3'} {/* Always 3 steps now */}
          </div>

          {step === 1 && (
            <div className="space-y-6">

              {/* Exam Type Grid */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">Tipo de Prova</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {EXAM_TYPES.map(type => (
                    <SelectionCard
                      key={type.id}
                      selected={formData.type === type.id}
                      onClick={() => handleTypeSelect(type.id)}
                      title={type.label}
                      badgeText={type.badge}
                      badgeColorClass={type.color}
                    />
                  ))}
                </div>
              </div>

              {/* Inputs: Título e (Condicional) Quantidade de Questões */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className={formData.type === 'LIVRE' ? 'md:col-span-1' : 'md:col-span-2'}>
                  <Input
                    label="Título do Simulado"
                    type="text"
                    value={formData.title}
                    onChange={e => setFormData({ ...formData, title: e.target.value })}
                    placeholder="Ex: Simulado ENEM 2024 - 1º Dia"
                  />
                </div>
                {formData.type === 'LIVRE' && (
                  <div>
                    <Input
                      label="Qtd. Questões"
                      type="number"
                      min="1"
                      max="180"
                      value={formData.questionCount || ''}
                      onChange={e => setFormData({ ...formData, questionCount: parseInt(e.target.value) })}
                      placeholder="Ex: 10"
                    />
                  </div>
                )}
              </div>

              {/* Class Assignment */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">Atribuir às Turmas</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {classes.map(cls => (
                    <SelectionCard
                      key={cls.id}
                      selected={formData.classIds?.includes(cls.id) || false}
                      onClick={() => toggleClass(cls.id)}
                      title={cls.name}
                      subtitle={`${cls.studentCount} Alunos`}
                      icon={<Users className="w-5 h-5" />}
                    />
                  ))}
                  {classes.length === 0 && <p className="text-sm text-gray-500">Nenhuma turma cadastrada.</p>}
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-3 border-t border-gray-100 mt-6 md:mt-8 pt-6">
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="text-gray-500 hover:bg-gray-100 px-4 py-2 rounded-lg font-medium transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleNextStep}
                  className="bg-primary text-white px-6 py-2.5 rounded-xl font-medium hover:bg-indigo-700 transition-colors w-full sm:w-auto shadow-lg shadow-primary/20"
                >
                  Próximo: Gabarito
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div className="bg-primary/10 text-primary p-4 rounded-xl text-sm border border-primary/20 flex items-start gap-3">
                <FileText className="w-5 h-5 mt-0.5" />
                <div>
                  <p className="font-bold">Gabarito Oficial</p>
                  <p>Defina as respostas corretas para as <strong className="text-primary">{formData.questionCount}</strong> questões desta prova.</p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar">
                {Array.from({ length: formData.questionCount || 45 }).map((_, idx) => {
                  const qNum = idx + 1;
                  return (
                    <div key={qNum} className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg p-2">
                      <span className="text-xs font-bold text-gray-500 w-6">Q{qNum}</span>
                      <select
                        value={formData.answerKey?.[qNum] || ''}
                        onChange={(e) => handleAnswerChange(qNum, e.target.value)}
                        className="flex-1 bg-white border border-gray-200 rounded-md py-1 px-2 text-sm text-gray-800 font-bold focus:ring-2 focus:ring-primary/20 outline-none"
                      >
                        <option value="">-</option>
                        <option value="A">A</option>
                        <option value="B">B</option>
                        <option value="C">C</option>
                        <option value="D">D</option>
                        {!isCesupa && <option value="E">E</option>}
                      </select>
                    </div>
                  )
                })}
              </div>

              <div className="pt-4 flex justify-between gap-3 border-t border-gray-100">
                <button
                  onClick={() => setStep(1)}
                  className="text-gray-500 hover:bg-gray-100 px-4 py-2 rounded-lg font-medium transition-colors"
                >
                  Voltar
                </button>
                <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                  <button
                    onClick={handleSubmit}
                    className="bg-gray-100 text-gray-700 border border-gray-200 px-6 py-2.5 rounded-xl font-medium hover:bg-gray-200 transition-colors shadow-sm"
                  >
                    Salvar sem Assuntos
                  </button>
                  <button
                    onClick={() => {
                      if (isEditing && editingId) {
                        onEdit(editingId, formData);
                      }
                      setStep(3);
                      setCurrentTopicQuestion(1);
                    }}
                    className="bg-primary text-white px-6 py-2.5 rounded-xl font-medium hover:bg-indigo-700 transition-colors shadow-lg shadow-primary/20 flex items-center gap-2"
                  >
                    <Image className="w-4 h-4" /> Assuntos e Imagens
                  </button>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div className="bg-primary/10 text-primary p-4 rounded-xl text-sm border border-primary/20 flex items-start gap-3 justify-between">
                <div>
                  <p className="font-bold">Questão {currentTopicQuestion} de {formData.questionCount}</p>
                  <p className="text-primary/80">Defina os assuntos e habilidades desta questão.</p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="bg-white rounded-lg px-3 py-1 font-bold text-primary shadow-sm border border-gray-100 text-lg flex items-center justify-center min-w-[3rem]">
                    Q{currentTopicQuestion}
                  </div>
                  {(currentTopic.imageUrls?.length ?? 0) > 0 && (
                    <div className="bg-blue-50 text-blue-600 rounded-lg p-2 shadow-sm border border-blue-100 flex items-center justify-center cursor-help" title="Questão com imagens">
                      <Eye className="w-5 h-5" />
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-5">
                {/* Image Upload — múltiplas imagens */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-1.5">
                    <Image className="w-4 h-4 text-primary" /> Imagens da Questão
                    {(currentTopic.imageUrls?.length ?? 0) > 0 && (
                      <span className="ml-1 text-xs font-bold bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                        {currentTopic.imageUrls!.length} imagem{currentTopic.imageUrls!.length > 1 ? 'ns' : ''}
                      </span>
                    )}
                  </label>

                  {/* Grid de thumbnails existentes */}
                  {(currentTopic.imageUrls?.length ?? 0) > 0 && (
                    <div className="grid grid-cols-2 gap-2 mb-2">
                      {currentTopic.imageUrls!.map((url, idx) => (
                        <div key={idx} className="relative group rounded-xl overflow-hidden border border-gray-200 bg-gray-50">
                          <img
                            src={url}
                            alt={`Questão ${currentTopicQuestion} - Imagem ${idx + 1}`}
                            className="w-full h-32 object-contain"
                          />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors rounded-xl" />
                          <button
                            onClick={() => {
                              const updated = currentTopic.imageUrls!.filter((_, i) => i !== idx);
                              handleTopicChange('imageUrls', updated);
                            }}
                            className="absolute top-1.5 right-1.5 bg-red-500 hover:bg-red-600 text-white rounded-full p-1 shadow-md transition-all opacity-0 group-hover:opacity-100 scale-90 group-hover:scale-100"
                            title="Remover imagem"
                          >
                            <X className="w-3 h-3" />
                          </button>
                          <span className="absolute bottom-1 left-1.5 text-[10px] font-bold text-white bg-black/40 rounded px-1">
                            {idx + 1}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Botão de adicionar imagens */}
                  <label className="flex flex-col items-center justify-center gap-2 w-full border-2 border-dashed border-gray-300 rounded-xl p-4 cursor-pointer hover:border-primary hover:bg-primary/5 transition-all group">
                    <Upload className="w-5 h-5 text-gray-400 group-hover:text-primary transition-colors" />
                    <span className="text-sm text-gray-500 group-hover:text-primary font-medium transition-colors">
                      {(currentTopic.imageUrls?.length ?? 0) > 0 ? 'Adicionar mais imagens' : 'Selecionar imagens da questão'}
                    </span>
                    <span className="text-xs text-gray-400">JPG, PNG, WEBP — pode selecionar várias de uma vez</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        const files = Array.from(e.target.files || []) as File[];
                        if (!files.length) return;
                        const current = currentTopic.imageUrls || [];
                        let loaded = 0;
                        const newUrls: string[] = [...current];
                        files.forEach((file: File) => {
                          const reader = new FileReader();
                          reader.onload = (ev) => {
                            newUrls.push(ev.target?.result as string);
                            loaded++;
                            if (loaded === files.length) {
                              handleTopicChange('imageUrls', newUrls);
                            }
                          };
                          reader.readAsDataURL(file);
                        });
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>

                {/* Area selector — only for non-LIVRE, non-CESUPA exams */}

                {/* If not livre/cesupa, show locked Area */}
                {!isLivreOrCesupa && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Área (Automática)</label>
                    <div className="px-4 py-2 bg-gray-50 rounded-xl border border-gray-200 text-gray-600 font-medium">
                      {currentTopic.area}
                    </div>
                  </div>
                )}

                {/* Discipline */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Disciplinas</label>
                  <div className="flex flex-wrap gap-2">
                    {availableDisciplines.map(disc => (
                      <button
                        key={disc}
                        onClick={() => toggleDiscipline(disc)}
                        className={`px-4 py-2 text-sm font-bold rounded-xl border transition-all ${(currentTopic.disciplines || []).includes(disc)
                          ? 'bg-primary text-white border-primary shadow-sm'
                          : 'bg-white text-gray-600 border-gray-200 hover:border-primary/50 hover:text-primary'
                          }`}
                      >
                        {disc}
                      </button>
                    ))}
                    {availableDisciplines.length === 0 && (
                      <p className="text-sm text-gray-500 italic">Selecione uma área primeiro.</p>
                    )}
                  </div>
                </div>

                {/* Subject Select or Input */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {isLivreOrCesupa ? 'Assunto' : 'Objeto de Conhecimento'}
                  </label>
                  {isLivreOrCesupa ? (
                    <input
                      type="text"
                      value={currentTopic.subjectId}
                      onChange={(e) => handleTopicChange('subjectId', e.target.value)}
                      placeholder="Digite o assunto da questão..."
                      className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm disabled:bg-gray-50 disabled:text-gray-500"
                      disabled={!(currentTopic.disciplines && currentTopic.disciplines.length > 0)}
                    />
                  ) : (
                    <select
                      value={currentTopic.subjectId}
                      onChange={(e) => handleTopicChange('subjectId', e.target.value)}
                      className="w-full rounded-xl border border-gray-300 p-3 bg-white text-gray-900 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary shadow-sm disabled:bg-gray-50 disabled:text-gray-500"
                      disabled={!(currentTopic.disciplines && currentTopic.disciplines.length > 0)}
                    >
                      <option value="">Selecione o objeto de conhecimento...</option>
                      {availableSubjects.map(sub => (
                        <option key={sub.id} value={sub.id}>{sub.name}</option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Custom Subject Input (Always Visible) */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Assunto da Questão (Livre/Específico)
                  </label>
                  <input
                    type="text"
                    value={currentTopic.customSubject || ''}
                    onChange={(e) => handleTopicChange('customSubject', e.target.value)}
                    placeholder="Ex: Revolução Francesa, Probabilidade Condicional..."
                    className="w-full bg-white border border-gray-300 rounded-xl px-4 py-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all shadow-sm disabled:bg-gray-50 disabled:text-gray-500"
                    disabled={!(currentTopic.disciplines && currentTopic.disciplines.length > 0)}
                  />
                </div>

                {/* Skill Select (Disabled for Livre/Cesupa) */}
                {!isLivreOrCesupa && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Habilidade (Matriz de Referência)</label>
                    <select
                      value={currentTopic.skillId}
                      onChange={(e) => handleTopicChange('skillId', e.target.value)}
                      className="w-full rounded-xl border border-gray-300 p-3 bg-white text-gray-900 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary shadow-sm"
                    >
                      <option value="">Nenhuma / Opcional</option>
                      {availableSkills.map(skill => (
                        <option key={skill.id} value={skill.id}>{skill.code} - {skill.description.substring(0, 100)}...</option>
                      ))}
                    </select>
                    {currentTopic.skillId && availableSkills.find(s => s.id === currentTopic.skillId)?.competence && (
                      <div className="mt-2 text-sm text-gray-600 bg-gray-50 border border-gray-200 rounded-lg p-3">
                        <span className="font-bold text-gray-800">Competência vinculada: </span>
                        {availableSkills.find(s => s.id === currentTopic.skillId)?.competence}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="pt-6 mt-4 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4">
                <button
                  onClick={() => {
                    handleSaveCurrentTopicGlobal(isEditing, editingId, formData, onEdit);
                    currentTopicQuestion > 1 ? setCurrentTopicQuestion(prev => prev - 1) : setStep(2);
                  }}
                  className="flex items-center gap-2 text-gray-500 hover:bg-gray-100 px-4 py-2.5 rounded-lg font-medium transition-colors w-full sm:w-auto justify-center"
                >
                  <ChevronLeft className="w-4 h-4" /> {currentTopicQuestion > 1 ? 'Anterior' : 'Voltar ao Gabarito'}
                </button>

                {currentTopicQuestion < (formData.questionCount || 45) ? (
                  <button
                    onClick={() => {
                      handleSaveCurrentTopicGlobal(isEditing, editingId, formData, onEdit);
                      setCurrentTopicQuestion(prev => prev + 1);
                    }}
                    className="bg-primary/10 text-primary border border-primary/20 px-6 py-2.5 rounded-xl font-bold hover:bg-primary hover:text-white transition-colors flex items-center justify-center gap-2 w-full sm:w-auto"
                  >
                    Próxima Questão <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      handleSaveCurrentTopicGlobal(isEditing, editingId, formData, onEdit);
                      handleSubmit();
                    }}
                    className="bg-green-600 text-white px-6 py-2.5 rounded-xl font-bold hover:bg-green-700 transition-colors shadow-lg shadow-green-600/20 flex items-center justify-center gap-2 w-full sm:w-auto"
                  >
                    <CheckCircle className="w-4 h-4" /> Finalizar e Salvar
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal isOpen={!!deleteConfirmationId} onClose={() => setDeleteConfirmationId(null)} title="Excluir Simulado">
        <div className="space-y-4">
          <p className="text-gray-700">
            Tem certeza que deseja excluir este simulado? <br />
            <span className="font-bold text-red-600">Atenção:</span> Todos os relatórios gerados referentes ao simulado serão excluídos.
          </p>
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setDeleteConfirmationId(null)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium transition-colors">Cancelar</button>
            <button onClick={handleConfirmDelete} className="px-4 py-2 bg-red-50 border border-red-100 text-red-600 rounded-lg font-medium hover:bg-red-100 transition-colors flex items-center gap-2">
              <Trash2 className="w-4 h-4" /> Excluir
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default SchoolExamsView;