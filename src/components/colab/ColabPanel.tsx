import React from 'react';
import SchoolsView from '../admin/views/SchoolsView';
import { School, Collaborator } from '../../types';

interface ColabPanelProps {
   currentUser: Collaborator;
   schools: School[];
   onAddSchool: (data: any) => void;
   onEditSchool: (id: string, data: any) => void;
   onToggleSchoolStatus: (id: string) => void;
   onLogout: () => void;
}

const ColabPanel: React.FC<ColabPanelProps> = ({
   currentUser,
   schools,
   onAddSchool,
   onEditSchool,
   onToggleSchoolStatus,
   onLogout
}) => {
   // Filter schools that belong to this collaborator
   const mySchools = schools.filter(s => s.collaboratorId === currentUser.id);

   return (
      <div className="min-h-screen bg-gray-50">
         {/* Simple Header for Colab */}
         <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
               <div className="flex justify-between h-16 items-center">
                  <div className="flex items-center gap-2">
                     <span className="text-2xl font-bold text-primary">SimuladosPro</span>
                     <span className="bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium border border-primary/20 text-xs">Painel Colaborador</span>
                  </div>
                  <div className="flex items-center gap-4">
                     <div className="text-right hidden md:block">
                        <p className="text-sm font-medium text-gray-900">{currentUser.name}</p>
                        <p className="text-xs text-gray-500">Colaborador</p>
                     </div>
                     <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold border border-primary/20">
                        {currentUser.name.charAt(0)}
                     </div>
                  </div>
               </div>
            </div>
         </header>

         <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-in fade-in duration-500">
            <SchoolsView
               schools={mySchools}
               // Pass the current user as the only "collaborator" in the list so the name resolves correctly in the view if needed
               collaborators={[currentUser]}
               onAdd={onAddSchool}
               onEdit={onEditSchool}
               onDelete={() => { }} // No delete permission
               onToggleStatus={onToggleSchoolStatus}
               userRole="colab"
               currentUserId={currentUser.id}
               customTitle={`Minhas Escolas`}
               onLogout={onLogout}
            />
         </main>
      </div>
   );
};

export default ColabPanel;