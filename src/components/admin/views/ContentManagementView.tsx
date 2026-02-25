import React, { useState } from 'react';
import { Subject, Skill } from '../../../types';
import { Search, Plus, Trash2, Pencil, BookOpen, Target, ArrowLeft } from 'lucide-react';
import { Modal } from '../../ui/Modal';

interface ContentManagementViewProps {
  subjects: Subject[];
  skills: Skill[];
  onAddSubject: (s: Omit<Subject, 'id'>) => void;
  onEditSubject: (id: string, s: Omit<Subject, 'id'>) => void;
  onDeleteSubject: (id: string) => void;
  onAddSkill: (s: Omit<Skill, 'id'>) => void;
  onEditSkill: (id: string, s: Omit<Skill, 'id'>) => void;
  onDeleteSkill: (id: string) => void;
  onBack: () => void;
}

// Mapeamento de Áreas para Disciplinas
const KNOWLEDGE_AREAS: Record<string, string[]> = {
  "Matemática e suas Tecnologias": ["Matemática"],
  "Linguagens, Códigos e suas Tecnologias": ["Língua Portuguesa", "Literatura", "Inglês", "Espanhol", "Artes", "Educação Física", "Redação"],
  "Ciências da Natureza e suas Tecnologias": ["Biologia", "Física", "Química"],
  "Ciências Humanas e suas Tecnologias": ["História", "Geografia", "Filosofia", "Sociologia"],
};

const ContentManagementView: React.FC<ContentManagementViewProps> = ({
  subjects,
  skills,
  onAddSubject,
  onEditSubject,
  onDeleteSubject,
  onAddSkill,
  onEditSkill,
  onDeleteSkill,
  onBack
}) => {
  const [activeTab, setActiveTab] = useState<'subjects' | 'skills'>('subjects');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // Forms
  const [subjectForm, setSubjectForm] = useState({ name: '', area: '', discipline: '' });
  const [skillForm, setSkillForm] = useState({ code: '', description: '', area: '' });

  // Confirmation Delete
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // Filtering
  const filteredSubjects = subjects.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.area.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.discipline.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredSkills = skills.filter(s => 
    s.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.area.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleOpenAdd = () => {
    setEditingId(null);
    setSubjectForm({ name: '', area: '', discipline: '' });
    setSkillForm({ code: '', description: '', area: '' });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: any) => {
    setEditingId(item.id);
    if (activeTab === 'subjects') {
      setSubjectForm({ name: item.name, area: item.area, discipline: item.discipline || '' });
    } else {
      setSkillForm({ code: item.code, description: item.description, area: item.area || '' });
    }
    setIsModalOpen(true);
  };

  const handleAreaChange = (newArea: string) => {
    setSubjectForm(prev => ({
      ...prev,
      area: newArea,
      discipline: '' // Reset discipline when area changes
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeTab === 'subjects') {
      if (editingId) {
        onEditSubject(editingId, subjectForm);
      } else {
        onAddSubject(subjectForm);
      }
    } else {
      if (editingId) {
        onEditSkill(editingId, skillForm);
      } else {
        onAddSkill(skillForm);
      }
    }
    setIsModalOpen(false);
  };

  const handleConfirmDelete = () => {
    if (deleteId) {
      if (activeTab === 'subjects') {
        onDeleteSubject(deleteId);
      } else {
        onDeleteSkill(deleteId);
      }
      setDeleteId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
           <button 
             onClick={onBack}
             className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors md:hidden"
             title="Voltar"
           >
             <ArrowLeft className="w-5 h-5" />
           </button>
           <div>
             <h1 className="text-xl md:text-2xl font-bold text-gray-800">Assuntos & Habilidades</h1>
             <p className="text-sm text-gray-500">Gerencie a matriz de referência do sistema.</p>
           </div>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input 
              type="text" 
              placeholder={activeTab === 'subjects' ? "Buscar assunto, disciplina..." : "Buscar habilidade..."}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 w-full sm:w-64 bg-white text-gray-900 placeholder-gray-400"
            />
          </div>
          <button 
            onClick={handleOpenAdd}
            className="flex items-center justify-center gap-2 bg-primary hover:bg-primary-dark text-white px-4 py-2 rounded-lg font-medium transition-colors shadow-sm shadow-primary/30"
          >
            <Plus className="w-4 h-4" />
            <span>Adicionar {activeTab === 'subjects' ? 'Assunto' : 'Habilidade'}</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 overflow-x-auto">
        <button
          onClick={() => { setActiveTab('subjects'); setSearchTerm(''); }}
          className={`flex items-center gap-2 px-6 py-3 font-medium text-sm transition-colors relative whitespace-nowrap ${
            activeTab === 'subjects' ? 'text-primary' : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          Assuntos
          {activeTab === 'subjects' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-t-full" />}
        </button>
        <button
          onClick={() => { setActiveTab('skills'); setSearchTerm(''); }}
          className={`flex items-center gap-2 px-6 py-3 font-medium text-sm transition-colors relative whitespace-nowrap ${
            activeTab === 'skills' ? 'text-primary' : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <Target className="w-4 h-4" />
          Habilidades
          {activeTab === 'skills' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-t-full" />}
        </button>
      </div>

      {/* Content */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
        {activeTab === 'subjects' ? (
          <table className="w-full text-left min-w-[600px]">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Assunto</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Disciplina</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Área do Conhecimento</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredSubjects.map((subject) => (
                <tr key={subject.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 text-gray-900 font-medium">{subject.name}</td>
                  <td className="px-6 py-4 text-gray-800">
                    <span className="bg-gray-100 text-gray-700 px-2 py-1 rounded-md text-xs font-semibold">
                      {subject.discipline}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-600 text-sm">
                    {subject.area}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                        <button onClick={() => handleOpenEdit(subject)} className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg">
                            <Pencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => setDeleteId(subject.id)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg">
                            <Trash2 className="w-4 h-4" />
                        </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredSubjects.length === 0 && (
                <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-gray-400">Nenhum assunto cadastrado.</td>
                </tr>
              )}
            </tbody>
          </table>
        ) : (
          <table className="w-full text-left min-w-[700px]">
            <thead className="bg-gray-50 border-b border-gray-100">
              <tr>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase w-32">Código</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Descrição</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Área</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase text-right w-32">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredSkills.map((skill) => (
                <tr key={skill.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 text-gray-900 font-bold font-mono text-sm">{skill.code}</td>
                  <td className="px-6 py-4 text-gray-600 text-sm line-clamp-2">{skill.description}</td>
                  <td className="px-6 py-4 text-gray-600 text-sm">{skill.area}</td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                        <button onClick={() => handleOpenEdit(skill)} className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg">
                            <Pencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => setDeleteId(skill.id)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg">
                            <Trash2 className="w-4 h-4" />
                        </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredSkills.length === 0 && (
                <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-gray-400">Nenhuma habilidade cadastrada.</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
        </div>
      </div>

      {/* Modal Form */}
      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title={editingId 
            ? `Editar ${activeTab === 'subjects' ? 'Assunto' : 'Habilidade'}` 
            : `Adicionar ${activeTab === 'subjects' ? 'Assunto' : 'Habilidade'}`
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {activeTab === 'subjects' ? (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Área do Conhecimento</label>
                <select
                  required
                  value={subjectForm.area}
                  onChange={e => handleAreaChange(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none bg-white text-gray-900"
                >
                    <option value="">Selecione a área...</option>
                    {Object.keys(KNOWLEDGE_AREAS).map(area => (
                        <option key={area} value={area}>{area}</option>
                    ))}
                </select>
              </div>

              {/* Disciplina (Dependent on Area) */}
              <div className={!subjectForm.area ? 'opacity-50 pointer-events-none' : ''}>
                <label className="block text-sm font-medium text-gray-700 mb-1">Disciplina</label>
                <select
                  required
                  value={subjectForm.discipline}
                  onChange={e => setSubjectForm({...subjectForm, discipline: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none bg-white text-gray-900"
                  disabled={!subjectForm.area}
                >
                    <option value="">Selecione a disciplina...</option>
                    {subjectForm.area && KNOWLEDGE_AREAS[subjectForm.area]?.map(disc => (
                        <option key={disc} value={disc}>{disc}</option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nome do Assunto</label>
                <input 
                  required
                  type="text"
                  value={subjectForm.name}
                  onChange={e => setSubjectForm({...subjectForm, name: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none bg-white text-gray-900 placeholder-gray-400"
                  placeholder="Ex: Termoquímica, Geometria Plana..."
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Área do Conhecimento</label>
                <select
                  required
                  value={skillForm.area}
                  onChange={e => setSkillForm({...skillForm, area: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none bg-white text-gray-900"
                >
                    <option value="">Selecione a área...</option>
                    {Object.keys(KNOWLEDGE_AREAS).map(area => (
                        <option key={area} value={area}>{area}</option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Código (BNCC/Matriz)</label>
                <input 
                  required
                  type="text"
                  value={skillForm.code}
                  onChange={e => setSkillForm({...skillForm, code: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none bg-white text-gray-900 placeholder-gray-400"
                  placeholder="Ex: EM13MAT101"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Descrição</label>
                <textarea 
                  required
                  rows={4}
                  value={skillForm.description}
                  onChange={e => setSkillForm({...skillForm, description: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none resize-none bg-white text-gray-900 placeholder-gray-400"
                  placeholder="Descrição detalhada da habilidade..."
                />
              </div>
            </>
          )}

          <div className="pt-4 flex justify-end gap-3">
             <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium">Cancelar</button>
             <button type="submit" className="px-4 py-2 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark">Salvar</button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <Modal isOpen={!!deleteId} onClose={() => setDeleteId(null)} title="Confirmar Exclusão">
        <div className="space-y-4">
          <p className="text-gray-600">
            Tem certeza que deseja excluir este item? Esta ação não pode ser desfeita.
          </p>
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setDeleteId(null)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium">Cancelar</button>
            <button onClick={handleConfirmDelete} className="px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 flex items-center gap-2">
              <Trash2 className="w-4 h-4" /> Excluir
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ContentManagementView;