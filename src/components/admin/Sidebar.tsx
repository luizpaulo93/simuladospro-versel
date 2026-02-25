import React from 'react';
import { LayoutDashboard, Users, Building2, LogOut, GraduationCap, BookOpen, X } from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: 'dashboard' | 'colaboradores' | 'cursos' | 'conteudo') => void;
  onLogout: () => void;
  isOpen?: boolean; // Mobile state
  onClose?: () => void; // Mobile closer
}

const Sidebar: React.FC<SidebarProps> = ({ activeTab, onTabChange, onLogout, isOpen = false, onClose }) => {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'colaboradores', label: 'Colaboradores', icon: <Users className="w-5 h-5" /> },
    { id: 'cursos', label: 'Cursos', icon: <Building2 className="w-5 h-5" /> },
    { id: 'conteudo', label: 'Assuntos & Habilidades', icon: <BookOpen className="w-5 h-5" /> },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 md:hidden backdrop-blur-sm transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Sidebar Container */}
      <div className={`
        fixed left-0 top-0 h-screen bg-white border-r border-gray-200 z-40 w-64 flex flex-col transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full'} 
        md:translate-x-0
      `}>
        {/* Brand */}
        <div className="p-4 flex items-center justify-between border-b border-gray-100">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-6 h-6 text-primary" />
            <span className="font-bold text-lg text-gray-800 tracking-wide">SimuladosPro</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={onLogout}
              title="Sair"
              className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
            {/* Mobile Close Button */}
            <button onClick={onClose} className="md:hidden p-2 text-gray-400 hover:text-gray-600 transition-colors rounded-lg">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                onTabChange(item.id as any);
                if (onClose) onClose();
              }}
              className={`
                w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 font-medium
                ${activeTab === item.id
                  ? 'bg-primary/10 text-primary border border-primary/20'
                  : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900 border border-transparent'
                }
              `}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        {/* User Profile (no logout — it's in header) */}
        <div className="p-4 border-t border-gray-100 mt-auto">
          <div className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 bg-gray-50">
            <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold border border-primary/20 text-sm">
              P
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-gray-900 truncate">Paulo Admin</p>
              <p className="text-xs text-gray-500 truncate">Administrador</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Sidebar;