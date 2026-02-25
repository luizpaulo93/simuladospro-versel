import React, { useState } from 'react';
import { School, Collaborator } from '../../../types';
import { Search, Plus, User, Ban, CheckCircle, Calendar, Clock, Pencil, AlertTriangle, ArrowLeft, Trash2, LogOut } from 'lucide-react';
import { Modal } from '../../ui/Modal';

interface SchoolsViewProps {
  schools: School[];
  collaborators?: Collaborator[];
  onAdd: (s: any) => void;
  onEdit: (id: string, s: any) => void;
  onDelete: (id: string) => void;
  onClearYear?: (id: string) => void; // New prop to clear the school's year
  onToggleStatus: (id: string) => void;
  onBack?: () => void;
  customTitle?: string;
  userRole?: 'admin' | 'colab'; // New prop for permissions
  currentUserId?: string; // To link creator
  onLogout?: () => void; // Added for ColabPanel header
}

const SchoolsView: React.FC<SchoolsViewProps> = ({
  schools,
  collaborators,
  onAdd,
  onEdit,
  onDelete,
  onClearYear,
  onToggleStatus,
  onBack,
  customTitle,
  userRole = 'admin',
  currentUserId,
  onLogout
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleteConfirmationId, setDeleteConfirmationId] = useState<string | null>(null);
  const [clearYearConfirmationId, setClearYearConfirmationId] = useState<string | null>(null); // State for Danger zone modal
  const [editingId, setEditingId] = useState<string | null>(null);

  const [formData, setFormData] = useState({ name: '', login: '', password: '', maxStudents: 100, days: 365 });

  const filtered = schools.filter(s =>
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.login.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const canDelete = userRole === 'admin';
  const canEditQuota = userRole === 'admin';

  const handleOpenAdd = () => {
    setEditingId(null);
    setFormData({ name: '', login: '', password: '', maxStudents: 100, days: 365 });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (school: School) => {
    setEditingId(school.id);
    setFormData({
      name: school.name,
      login: school.login,
      password: school.password || '',
      maxStudents: school.maxStudents,
      days: 0 // Reset days to 0 for "Add Days" logic
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const submissionData = { ...formData };

    if (editingId) {
      onEdit(editingId, submissionData);
    } else {
      onAdd(submissionData);
    }
    setIsModalOpen(false);
  };

  const handleConfirmDelete = () => {
    if (deleteConfirmationId) {
      onDelete(deleteConfirmationId);
      setDeleteConfirmationId(null);
    }
  };

  const handleConfirmClearYear = () => {
    if (clearYearConfirmationId && onClearYear) {
      onClearYear(clearYearConfirmationId);
      setClearYearConfirmationId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {onBack && (
            <button
              onClick={onBack}
              className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              title="Voltar"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <div className="flex items-center gap-2 text-gray-500">
            {userRole === 'admin' && (
              <>
                <span className="hidden md:inline">Dashboard</span>
                <span className="hidden md:inline text-gray-300">|</span>
              </>
            )}
            <h1 className="text-xl md:text-2xl font-bold text-gray-800">{customTitle || "Gestão de Cursos"}</h1>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar curso..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 w-full sm:w-64 bg-white text-gray-900"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleOpenAdd}
              className="flex-1 flex items-center justify-center gap-2 bg-primary hover:bg-primary-dark text-white px-4 py-2 rounded-lg font-medium transition-colors shadow-sm shadow-primary/30 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Novo Curso</span>
            </button>

            {onLogout && (
              <button
                onClick={onLogout}
                className="flex items-center gap-2 bg-white border border-gray-200 text-gray-600 hover:text-red-600 hover:bg-red-50 px-4 py-2 rounded-lg font-medium transition-colors"
                title="Sair"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Sair</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div className="text-sm text-amber-800">
          <span className="font-bold">Política de Exclusão:</span> Escolas mantidas com status <span className="font-bold">Bloqueado</span> por mais de 6 meses serão automaticamente excluídas do banco de dados, removendo todas as criações e histórico de alunos.
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((school) => {
          const percentage = Math.min((school.studentCount / school.maxStudents) * 100, 100);
          const creatorName = collaborators?.find(c => c.id === school.collaboratorId)?.name || 'Admin';

          return (
            <div key={school.id} className={`bg-white rounded-2xl p-6 border transition-all relative group ${school.status === 'blocked' ? 'border-red-200 opacity-75' : 'border-gray-100 shadow-sm hover:shadow-md'}`}>

              {/* Header */}
              <div className="flex justify-between items-start mb-6">
                <div className="min-w-0 pr-2">
                  <h3 className="text-lg font-bold text-gray-900 truncate" title={school.name}>{school.name}</h3>
                  <div className="flex items-center gap-2 mt-2">
                    <div className="flex items-center gap-2 bg-gray-50 px-2.5 py-1 rounded-md border border-gray-100 max-w-full">
                      <User className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      <p className="text-sm font-medium text-gray-600 truncate">Login: {school.login}</p>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-1 shrink-0">
                  <button
                    onClick={() => handleOpenEdit(school)}
                    className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="Editar Informações"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => onToggleStatus(school.id)}
                    className={`p-1.5 rounded-lg transition-colors ${school.status === 'active'
                      ? 'text-gray-400 hover:text-orange-600 hover:bg-orange-50'
                      : 'text-green-600 bg-green-50 hover:bg-green-100'
                      }`}
                    title={school.status === 'active' ? 'Bloquear Acesso' : 'Ativar Acesso'}
                  >
                    {school.status === 'active' ? <Ban className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                  </button>

                  {canDelete && (
                    <button
                      onClick={() => setDeleteConfirmationId(school.id)}
                      className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Excluir Curso"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Clear Year Danger Button */}
              {userRole === 'admin' && onClearYear && (
                <div className="mb-4">
                  <button
                    onClick={() => setClearYearConfirmationId(school.id)}
                    className="w-full flex items-center justify-center gap-2 py-2 px-3 border border-red-200 text-red-600 rounded-lg text-sm font-bold bg-red-50 hover:bg-red-100 hover:border-red-300 transition-colors"
                  >
                    <AlertTriangle className="w-4 h-4" />
                    Zerar Ano Letivo
                  </button>
                </div>
              )}

              {/* Body */}
              <div className="space-y-4 mb-6">
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-gray-500 font-medium">Ocupação de Alunos</span>
                    <span className="text-gray-700 font-bold">{school.studentCount} / {school.maxStudents}</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-primary h-full rounded-full transition-all duration-500"
                      style={{ width: `${percentage}%` }}
                    ></div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-sm pt-2 border-t border-gray-50">
                  <div className="flex items-center gap-2 text-gray-500">
                    <Calendar className="w-4 h-4" />
                    <span>Validade:</span>
                  </div>
                  <span className="font-medium text-gray-900">{new Date(school.expirationDate).toLocaleDateString()}</span>
                </div>

                <div className="bg-primary/5 rounded-lg p-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-primary">
                    <Clock className="w-4 h-4" />
                    <span className="text-sm font-semibold">Expira em:</span>
                  </div>
                  <span className="text-sm font-bold text-primary">{school.daysRemaining} dias</span>
                </div>
              </div>

              {/* Footer */}
              <div className="text-right">
                <span className="text-xs text-gray-300">Criado por: {creatorName}</span>
              </div>

              {school.status === 'blocked' && (
                <div className="absolute inset-0 bg-white/50 flex items-center justify-center rounded-2xl backdrop-blur-[1px] pointer-events-none">
                  <div className="bg-red-50 text-red-600 px-4 py-2 rounded-lg border border-red-100 shadow-sm font-bold text-sm flex items-center gap-2">
                    <Ban className="w-4 h-4" /> BLOQUEADO
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="col-span-1 md:col-span-2 lg:col-span-3 text-center py-12 text-gray-400 bg-gray-50/50 rounded-2xl border border-dashed border-gray-200">
            {userRole === 'colab'
              ? "Você ainda não cadastrou nenhuma escola."
              : "Nenhum curso encontrado com estes critérios."}
          </div>
        )}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title={editingId ? "Editar Curso" : "Novo Curso"}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nome da Escola</label>
            <input
              required
              type="text"
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none bg-white text-gray-900 placeholder-gray-400"
              placeholder="Ex: Escola Teste CV"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Login</label>
              <input
                required
                type="text"
                value={formData.login}
                onChange={e => setFormData({ ...formData, login: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none bg-white text-gray-900 placeholder-gray-400"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Senha</label>
              <input
                required
                type="text"
                value={formData.password}
                onChange={e => setFormData({ ...formData, password: e.target.value })}
                placeholder="Senha de acesso"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none bg-white text-gray-900 placeholder-gray-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Max. Alunos</label>
              <input
                required
                type="number"
                min="1"
                disabled={!canEditQuota && !!editingId} // Disable if editing and restricted
                value={formData.maxStudents}
                onChange={e => setFormData({ ...formData, maxStudents: parseInt(e.target.value) })}
                className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none bg-white text-gray-900 placeholder-gray-400 ${!canEditQuota && !!editingId ? 'bg-gray-100 text-gray-500' : ''}`}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                {editingId ? "Adicionar Dias (Soma)" : "Validade Inicial (Dias)"}
              </label>
              <input
                required
                type="number"
                min="0"
                disabled={!canEditQuota && !!editingId} // Disable if editing and restricted
                value={formData.days}
                onChange={e => setFormData({ ...formData, days: parseInt(e.target.value) })}
                className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none bg-white text-gray-900 placeholder-gray-400 ${!canEditQuota && !!editingId ? 'bg-gray-100 text-gray-500' : ''}`}
                placeholder={editingId ? "Ex: 30 (Add 30 dias)" : "Ex: 365"}
              />
            </div>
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
              {editingId ? 'Salvar Alterações' : 'Criar Curso'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirmation Modal */}
      {canDelete && (
        <Modal isOpen={!!deleteConfirmationId} onClose={() => setDeleteConfirmationId(null)} title="Excluir Curso">
          <div className="space-y-4">
            <p className="text-gray-600">
              Tem certeza que deseja excluir este curso/escola? Esta ação removerá o acesso e todos os dados vinculados permanentemente.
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
      )}

      {/* Clear Year Confirmation Modal (Danger Zone) */}
      {userRole === 'admin' && (
        <Modal isOpen={!!clearYearConfirmationId} onClose={() => setClearYearConfirmationId(null)} title={<span className="text-red-600 flex items-center gap-2"><AlertTriangle className="w-5 h-5" /> Zona de Perigo: Zerar Ano</span>}>
          <div className="space-y-4">
            <div className="bg-red-50 p-4 rounded-lg border border-red-200">
              <p className="text-red-800 font-bold mb-2">
                Atenção: Esta ação é irreversível!
              </p>
              <p className="text-red-700 text-sm">
                Isoladamente, esta ação apagará TODOS os ALUNOS, TODAS as TURMAS e TODOS os SIMULADOS deste curso permanentemente do banco de dados.
              </p>
              <p className="text-red-700 text-sm mt-2">
                O curso administrativo será mantido, mas sua base voltará a zero absoluta. É ideal para preparar o sistema para um novo ano letivo (ex: Matrículas 2027). Deseja continuar e limpar a base?
              </p>
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
              <button
                onClick={() => setClearYearConfirmationId(null)}
                className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmClearYear}
                className="px-4 py-2 bg-red-600 text-white rounded-lg font-bold hover:bg-red-700 flex items-center gap-2 shadow-sm shadow-red-500/30"
              >
                <Trash2 className="w-4 h-4" />
                SIM, ZERAR ANO LETIVO
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default SchoolsView;