import React from 'react';
import { School, Collaborator, ActivityLog } from '../../../types';
import { Building2, Users, ShieldCheck, AlertCircle, CheckCircle2, Trash2, Ban } from 'lucide-react';

interface DashboardViewProps {
  schools: School[];
  collaborators: Collaborator[];
  logs?: ActivityLog[];
  onNavigate: (tab: 'dashboard' | 'colaboradores' | 'cursos') => void;
}

const DashboardView: React.FC<DashboardViewProps> = ({ schools, collaborators, logs = [], onNavigate }) => {
  const activeSchools = schools.filter(s => s.status === 'active').length;
  const activeCollaborators = collaborators.filter(c => c.status === 'active').length;

  const getLogIcon = (type: ActivityLog['type']) => {
    switch (type) {
      case 'success': return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      case 'danger': return <Trash2 className="w-4 h-4 text-red-500" />;
      case 'warning': return <AlertCircle className="w-4 h-4 text-orange-500" />;
      default: return <ShieldCheck className="w-4 h-4 text-blue-500" />;
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">Administração Geral</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Active Schools Card */}
        <div 
          onClick={() => onNavigate('cursos')}
          className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-start justify-between hover:shadow-md transition-all cursor-pointer group active:scale-95"
        >
          <div>
            <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center text-indigo-600 mb-4 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
              <Building2 className="w-6 h-6" />
            </div>
            <h3 className="text-gray-900 font-bold text-lg mb-1 group-hover:text-indigo-600 transition-colors">Cursos Ativos</h3>
            <p className="text-gray-500 text-sm">Escolas gerenciando simulados</p>
          </div>
          <span className="text-4xl font-bold text-gray-900">{activeSchools}</span>
        </div>

        {/* Collaborators Card */}
        <div 
          onClick={() => onNavigate('colaboradores')}
          className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-start justify-between hover:shadow-md transition-all cursor-pointer group active:scale-95"
        >
          <div>
            <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600 mb-4 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-gray-900 font-bold text-lg mb-1 group-hover:text-emerald-600 transition-colors">Colaboradores</h3>
            <p className="text-gray-500 text-sm">Parceiros cadastrados</p>
          </div>
          <span className="text-4xl font-bold text-gray-900">{activeCollaborators}</span>
        </div>

        {/* Logs Card */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col h-[300px] hover:shadow-md transition-shadow">
          <div className="flex items-center gap-2 mb-4 pb-2 border-b border-gray-50">
             <ShieldCheck className="w-5 h-5 text-primary" />
             <h3 className="text-gray-900 font-bold">Logs de Atividade</h3>
          </div>
          
          <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar">
            {logs.length === 0 ? (
              <div className="h-full flex items-center justify-center text-gray-400 text-sm flex-col gap-2">
                <div className="w-8 h-8 bg-gray-50 rounded-full flex items-center justify-center">
                  <ShieldCheck className="w-4 h-4 text-gray-300" />
                </div>
                Nenhuma atividade recente.
              </div>
            ) : (
              logs.map((log) => (
                <div key={log.id} className="group flex items-start gap-3 text-sm p-2 rounded-lg hover:bg-gray-50 transition-colors">
                   <div className={`mt-0.5 p-1 rounded-md bg-white shadow-sm border border-gray-100 ${
                     log.type === 'danger' ? 'bg-red-50 border-red-100' : 
                     log.type === 'warning' ? 'bg-orange-50 border-orange-100' : ''
                   }`}>
                      {getLogIcon(log.type)}
                   </div>
                   <div className="flex-1">
                      <p className="font-medium text-gray-900">{log.action}</p>
                      <p className="text-xs text-gray-500">{log.target}</p>
                   </div>
                   <span className="text-[10px] text-gray-400 font-mono mt-0.5">
                     {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                   </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardView;