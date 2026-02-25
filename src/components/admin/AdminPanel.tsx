import React, { useState } from 'react';
import Sidebar from './Sidebar';
import DashboardView from './views/DashboardView';
import CollaboratorsView from './views/CollaboratorsView';
import SchoolsView from './views/SchoolsView';
import ContentManagementView from './views/ContentManagementView';
import { School, Collaborator, ActivityLog, Subject, Skill } from '../../types';
import { Menu, LogOut } from 'lucide-react';

interface AdminPanelProps {
  onLogout: () => void;
  schools: School[];
  collaborators: Collaborator[];
  logs: ActivityLog[];
  onAddSchool: (data: any) => void;
  onEditSchool: (id: string, data: any) => void;
  onDeleteSchool: (id: string) => void;
  onClearSchoolYear: (id: string) => void;
  onToggleSchoolStatus: (id: string) => void;
  onAddCollaborator: (data: any) => void;
  onEditCollaborator: (id: string, data: any) => void;
  onDeleteCollaborator: (id: string) => void;
  onToggleCollaboratorStatus: (id: string) => void;

  // Content Props
  subjects: Subject[];
  skills: Skill[];
  onAddSubject: (s: Omit<Subject, 'id'>) => void;
  onEditSubject: (id: string, s: Omit<Subject, 'id'>) => void;
  onDeleteSubject: (id: string) => void;
  onAddSkill: (s: Omit<Skill, 'id'>) => void;
  onEditSkill: (id: string, s: Omit<Skill, 'id'>) => void;
  onDeleteSkill: (id: string) => void;
}

const AdminPanel: React.FC<AdminPanelProps> = ({
  onLogout,
  schools,
  collaborators,
  logs,
  onAddSchool,
  onEditSchool,
  onDeleteSchool,
  onClearSchoolYear,
  onToggleSchoolStatus,
  onAddCollaborator,
  onEditCollaborator,
  onDeleteCollaborator,
  onToggleCollaboratorStatus,
  subjects,
  skills,
  onAddSubject,
  onEditSubject,
  onDeleteSubject,
  onAddSkill,
  onEditSkill,
  onDeleteSkill
}) => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'colaboradores' | 'cursos' | 'conteudo'>('dashboard');
  const [selectedCollaborator, setSelectedCollaborator] = useState<Collaborator | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const handleTabChange = (tab: 'dashboard' | 'colaboradores' | 'cursos' | 'conteudo') => {
    setActiveTab(tab);
    setSelectedCollaborator(null); // Reset selection when changing tabs
    setIsSidebarOpen(false); // Close sidebar on mobile on nav
  };

  return (
    <div className="bg-gray-50 min-h-screen font-outfit">
      <Sidebar
        activeTab={activeTab}
        onTabChange={handleTabChange}
        onLogout={onLogout}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {/* Mobile Header */}
      <div className="md:hidden bg-white border-b border-gray-200 px-4 h-14 sticky top-0 z-20 flex items-center justify-between">
        <div className="flex items-center gap-2 font-bold text-gray-800">
          <span className="text-primary">SimuladosPro</span> Admin
        </div>
        <div className="flex items-center gap-2">
          <button onClick={onLogout} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
            <LogOut className="w-5 h-5" />
          </button>
          <button onClick={() => setIsSidebarOpen(true)} className="p-2 text-gray-500 hover:bg-gray-50 rounded-lg transition-colors">
            <Menu className="w-6 h-6" />
          </button>
        </div>
      </div>

      <main className="md:ml-64 p-4 md:p-8 min-h-screen transition-all duration-300">
        <div className="max-w-7xl mx-auto animate-in fade-in duration-500">
          {activeTab === 'dashboard' && (
            <DashboardView
              schools={schools}
              collaborators={collaborators}
              logs={logs}
              onNavigate={handleTabChange}
            />
          )}

          {activeTab === 'colaboradores' && (
            selectedCollaborator ? (
              <SchoolsView
                schools={schools.filter(s => s.collaboratorId === selectedCollaborator.id)}
                collaborators={collaborators}
                onAdd={onAddSchool}
                onEdit={onEditSchool}
                onDelete={onDeleteSchool}
                onClearYear={onClearSchoolYear}
                onToggleStatus={onToggleSchoolStatus}
                onBack={() => setSelectedCollaborator(null)}
                customTitle={`Escolas de ${selectedCollaborator.name}`}
              />
            ) : (
              <CollaboratorsView
                collaborators={collaborators}
                onAdd={onAddCollaborator}
                onEdit={onEditCollaborator}
                onDelete={onDeleteCollaborator}
                onToggleStatus={onToggleCollaboratorStatus}
                onBack={() => handleTabChange('dashboard')}
                onViewDetails={setSelectedCollaborator}
              />
            )
          )}

          {activeTab === 'cursos' && (
            <SchoolsView
              schools={schools}
              collaborators={collaborators}
              onAdd={onAddSchool}
              onEdit={onEditSchool}
              onDelete={onDeleteSchool}
              onClearYear={onClearSchoolYear}
              onToggleStatus={onToggleSchoolStatus}
              onBack={() => handleTabChange('dashboard')}
            />
          )}

          {activeTab === 'conteudo' && (
            <ContentManagementView
              subjects={subjects}
              skills={skills}
              onAddSubject={onAddSubject}
              onEditSubject={onEditSubject}
              onDeleteSubject={onDeleteSubject}
              onAddSkill={onAddSkill}
              onEditSkill={onEditSkill}
              onDeleteSkill={onDeleteSkill}
              onBack={() => handleTabChange('dashboard')}
            />
          )}
        </div>
      </main>
    </div>
  );
};

export default AdminPanel;