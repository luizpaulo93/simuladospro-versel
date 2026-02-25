import React, { useState } from 'react';
import { Collaborator } from '../../../types';
import { Search, Plus, Ban, CheckCircle, Pencil, AlertTriangle, ArrowLeft, ChevronRight, School as SchoolIcon, Trash2 } from 'lucide-react';
import { Modal } from '../../ui/Modal';

interface CollaboratorsViewProps {
  collaborators: Collaborator[];
  onAdd: (c: Omit<Collaborator, 'id' | 'createdAt'>) => void;
  onEdit: (id: string, c: any) => void;
  onDelete: (id: string) => void;
  onToggleStatus: (id: string) => void;
  onBack: () => void;
  onViewDetails: (colab: Collaborator) => void;
}

const CollaboratorsView: React.FC<CollaboratorsViewProps> = ({ collaborators, onAdd, onEdit, onDelete, onToggleStatus, onBack, onViewDetails }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleteConfirmationId, setDeleteConfirmationId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ name: '', login: '', password: '' });

  const filtered = collaborators.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.login.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleOpenAdd = () => {
    setEditingId(null);
    setFormData({ name: '', login: '', password: '' });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (colab: Collaborator) => {
    setEditingId(colab.id);
    setFormData({
      name: colab.name,
      login: colab.login,
      password: colab.password || ''
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      onEdit(editingId, formData);
    } else {
      onAdd({ ...formData, status: 'active' });
    }
    setIsModalOpen(false);
  };

  const handleConfirmDelete = () => {
    if (deleteConfirmationId) {
      onDelete(deleteConfirmationId);
      setDeleteConfirmationId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
           <button 
             onClick={onBack}
             className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
             title="Voltar ao Dashboard"
           >
             <ArrowLeft className="w-5 h-5" />
           </button>
           <div className="flex items-center gap-2 text-gray-500">
             <span className="hidden md:inline">Dashboard</span>
             <span className="hidden md:inline text-gray-300">|</span>
             <h1 className="text-xl md:text-2xl font-bold text-gray-800">Colaboradores</h1>
           </div>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input 
              type="text" 
              placeholder="Buscar colaborador..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 w-full sm:w-64 bg-white text-gray-900"
            />
          </div>
          <button 
            onClick={handleOpenAdd}
            className="flex items-center justify-center gap-2 bg-primary hover:bg-primary-dark text-white px-4 py-2 rounded-lg font-medium transition-colors shadow-sm shadow-primary/30"
          >
            <Plus className="w-4 h-4" />
            Novo Colaborador
          </button>
        </div>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="text-sm text-amber-800">
          <span className="font-bold">Política de Exclusão:</span> Colaboradores com status <span className="font-bold">Bloqueado</span> por mais de 6 meses terão seu acesso excluído permanentemente do sistema.
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[700px]">
            <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Nome</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Login</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Status</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Criado em</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase text-right">Ações</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
                {filtered.map((colab) => (
                <tr 
                    key={colab.id} 
                    onClick={() => onViewDetails(colab)}
                    className="group hover:bg-blue-50/30 cursor-pointer transition-all border-b border-gray-50 last:border-0 relative"
                    title="Clique na linha para ver as escolas deste colaborador"
                >
                    <td className="px-6 py-4">
                    <div className="flex flex-col">
                        <span className="text-gray-900 font-medium group-hover:text-primary transition-colors flex items-center gap-2">
                            {colab.name}
                            <ChevronRight className="w-4 h-4 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300 text-primary" />
                        </span>
                        <span className="text-xs text-gray-400 font-medium mt-0.5 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300 text-primary/70">
                        <SchoolIcon className="w-3 h-3" /> Ver escolas cadastradas
                        </span>
                    </div>
                    </td>
                    <td className="px-6 py-4 text-gray-600">{colab.login}</td>
                    <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        colab.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                        {colab.status === 'active' ? 'Ativo' : 'Bloqueado'}
                    </span>
                    </td>
                    <td className="px-6 py-4 text-gray-500 text-sm">
                    {new Date(colab.createdAt).toLocaleDateString()}
                    </td>
                    {/* Prevent click propagation on action buttons so the row click doesn't trigger when clicking buttons */}
                    <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-2">
                        <button 
                            onClick={() => handleOpenEdit(colab)}
                            className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Editar"
                        >
                            <Pencil className="w-4 h-4" />
                        </button>
                        <button 
                            onClick={() => onToggleStatus(colab.id)}
                            className={`p-2 rounded-lg transition-colors ${
                            colab.status === 'active' 
                            ? 'text-gray-400 hover:text-orange-600 hover:bg-orange-50' 
                            : 'text-gray-400 hover:text-green-600 hover:bg-green-50'
                            }`}
                            title={colab.status === 'active' ? 'Bloquear' : 'Ativar'}
                        >
                            {colab.status === 'active' ? <Ban className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                        </button>
                        <button 
                            onClick={() => setDeleteConfirmationId(colab.id)}
                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Excluir Colaborador"
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    </div>
                    </td>
                </tr>
                ))}
                {filtered.length === 0 && (
                <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-gray-400">
                    Nenhum colaborador encontrado.
                    </td>
                </tr>
                )}
            </tbody>
            </table>
        </div>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? "Editar Colaborador" : "Novo Colaborador"}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nome Completo</label>
            <input 
              required
              type="text"
              value={formData.name}
              onChange={e => setFormData({...formData, name: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none bg-white text-gray-900 placeholder-gray-400"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Login</label>
            <input 
              required
              type="text"
              value={formData.login}
              onChange={e => setFormData({...formData, login: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none bg-white text-gray-900 placeholder-gray-400"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Senha</label>
            <input 
              required
              type="text"
              value={formData.password}
              onChange={e => setFormData({...formData, password: e.target.value})}
              placeholder="Senha de acesso"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none bg-white text-gray-900 placeholder-gray-400"
            />
          </div>
          <div className="pt-4 flex justify-end gap-3">
             <button 
               type="button" 
               onClick={() => setIsModalOpen(false)}
               className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium"
             >
               Cancelar
             </button>
             <button 
               type="submit" 
               className="px-4 py-2 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark"
             >
               {editingId ? 'Salvar Alterações' : 'Criar Colaborador'}
             </button>
          </div>
        </form>
      </Modal>

      {/* Confirmation Modal */}
      <Modal isOpen={!!deleteConfirmationId} onClose={() => setDeleteConfirmationId(null)} title="Excluir Colaborador">
        <div className="space-y-4">
          <p className="text-gray-600">
            Tem certeza que deseja excluir este colaborador? Esta ação removerá o colaborador permanentemente do sistema.
          </p>
          <div className="flex justify-end gap-3 pt-2">
            <button 
              onClick={() => setDeleteConfirmationId(null)}
              className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium"
            >
              Cancelar
            </button>
            <button 
              onClick={handleConfirmDelete}
              className="px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              Excluir
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default CollaboratorsView;