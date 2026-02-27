import React, { useState, useEffect } from 'react';
import { School, Class, Student, Exam, ExamSubmission, Subject, Skill } from '../../types';
import { LayoutDashboard, Users, FileText, GraduationCap, LogOut, Menu, X, Upload, Settings, User, Key, Globe, Image as ImageIcon } from 'lucide-react';
import SchoolDashboard from './views/SchoolDashboard';
import SchoolExamsView from './views/SchoolExamsView';
import SchoolClassesView from './views/SchoolClassesView';
import SchoolStudentsView from './views/SchoolStudentsView';
import SchoolExamDetailsView from './views/SchoolExamDetailsView';
import SchoolStudentExamDetailsView from './views/SchoolStudentExamDetailsView';
import SchoolMassRegistrationView from './views/SchoolMassRegistrationView';

interface SchoolPanelProps {
  school: School;
  classes: Class[];
  students: Student[];
  exams: Exam[];
  examSubmissions: ExamSubmission[]; // New prop for global real-time stats
  subjects: Subject[];
  skills: Skill[];
  onLogout: () => void;
  onAddClass: (data: Omit<Class, 'id' | 'studentCount'>) => void;
  onEditClass: (id: string, data: Partial<Class>) => void;
  onDeleteClass: (id: string) => void;
  onAddStudent: (data: Omit<Student, 'id' | 'code' | 'createdAt'>) => void;
  onEditStudent: (id: string, data: Partial<Student>) => void;
  onDeleteStudent: (id: string) => void;
  onAddExam: (data: Omit<Exam, 'id'>) => void;
  onEditExam: (id: string, data: Partial<Exam>) => void;
  onDeleteExam: (id: string) => void;
  onEditSchool: (id: string, data: any) => void;
}

const SchoolPanel: React.FC<SchoolPanelProps> = ({
  school,
  classes,
  students,
  exams,
  examSubmissions,
  subjects,
  skills,
  onLogout,
  onAddClass,
  onEditClass,
  onDeleteClass,
  onAddStudent,
  onEditStudent,
  onDeleteStudent,
  onAddExam,
  onEditExam,
  onDeleteExam,
  onEditSchool
}) => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'exams' | 'classes' | 'students' | 'exam_details' | 'mass_registration'>('dashboard');
  const [previousTab, setPreviousTab] = useState<'dashboard' | 'exams' | 'classes' | 'students'>('dashboard');

  const [selectedExamId, setSelectedExamId] = useState<string | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [editingExamId, setEditingExamId] = useState<string | null>(null);
  const [editingExamMode, setEditingExamMode] = useState<'basic' | 'topics' | null>(null);
  const [selectedStudentExamId, setSelectedStudentExamId] = useState<string | null>(null);
  const [returnToExamId, setReturnToExamId] = useState<string | null>(null);

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);

  // Profile Form State
  const [profileForm, setProfileForm] = useState({
    name: school.name,
    login: school.login,
    password: school.password || '',
    logo: school.logo || ''
  });

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onEditSchool(school.id, profileForm);
    setShowProfileModal(false);
  };

  const menuItems = [
    { id: 'dashboard', label: 'Visão Geral', icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'exams', label: 'Simulados', icon: <FileText className="w-5 h-5" /> },
    { id: 'classes', label: 'Turmas', icon: <Users className="w-5 h-5" /> },
    { id: 'students', label: 'Alunos', icon: <GraduationCap className="w-5 h-5" /> },
  ];

  // Scroll to top on every tab/view change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [activeTab, selectedExamId, selectedStudentId, selectedStudentExamId]);

  // Navigation Handlers
  const handleNavigateToExam = (examId: string) => {
    setPreviousTab(activeTab === 'exam_details' ? 'dashboard' : activeTab);
    setSelectedExamId(examId);
    setActiveTab('exam_details');
    setIsSidebarOpen(false);
  };

  const handleNavigateToStudent = (studentId: string) => {
    setPreviousTab(activeTab === 'exam_details' ? 'dashboard' : activeTab);
    setSelectedStudentId(studentId);
    setActiveTab('students');
    setIsSidebarOpen(false);
  };

  // Called when clicking an exam inside the Student Profile
  const handleNavigateToStudentExam = (examId: string) => {
    setSelectedStudentExamId(examId);
  };

  const handleEditExamRequest = (mode: 'basic' | 'topics') => {
    setReturnToExamId(selectedExamId);
    setEditingExamId(selectedExamId);
    setEditingExamMode(mode);
    setActiveTab('exams');
  };

  const handleBackFromExamDetails = () => {
    setActiveTab(previousTab);
    setSelectedExamId(null);
  };

  const handleBackFromStudentExam = () => {
    setSelectedStudentExamId(null);
  };

  const handleTabChange = (tab: any) => {
    setActiveTab(tab);
    if (tab !== 'exam_details' && tab !== 'students') {
      setSelectedExamId(null);
      setSelectedStudentId(null);
    }
    if (tab !== 'students') {
      setSelectedStudentId(null);
      setSelectedStudentExamId(null);
    }
    setIsSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row font-outfit">

      {/* Mobile Header */}
      <div className="md:hidden bg-white border-b border-gray-200 px-4 h-14 sticky top-0 z-30 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {school.logo ? (
            <img src={school.logo} alt={school.name} className="w-8 h-8 rounded-lg object-contain" />
          ) : (
            <GraduationCap className="w-6 h-6 text-primary" />
          )}
          <span className="font-bold text-lg text-gray-800 tracking-wide truncate max-w-[150px]">{school.name}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowProfileModal(true)}
            className="p-2 text-gray-400 hover:text-primary hover:bg-primary/5 rounded-lg transition-colors"
            title="Editar Perfil"
          >
            <Settings className="w-5 h-5" />
          </button>
          <button onClick={onLogout} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
            <LogOut className="w-5 h-5" />
          </button>
          <button onClick={() => setIsSidebarOpen(true)} className="text-gray-500 hover:text-gray-700 p-2 rounded-lg hover:bg-gray-50">
            <Menu className="w-6 h-6" />
          </button>
        </div>
      </div>

      {/* Backdrop */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 md:hidden backdrop-blur-sm"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`
        fixed md:sticky left-0 top-0 h-screen bg-white border-r border-gray-200 z-50 md:z-20 w-64 flex flex-col transition-transform duration-300 ease-in-out
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} 
        md:translate-x-0
      `}>
        <div className="p-4 flex items-center justify-between border-b border-gray-100">
          <div className="flex items-center gap-2 overflow-hidden">
            {school.logo ? (
              <img src={school.logo} alt={school.name} className="w-8 h-8 rounded-lg object-contain shrink-0" />
            ) : (
              <GraduationCap className="w-6 h-6 text-primary shrink-0" />
            )}
            <span className="font-bold text-lg text-gray-800 tracking-wide truncate">{school.name}</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setShowProfileModal(true)}
              title="Configurações de Perfil"
              className="p-2 text-gray-400 hover:text-primary hover:bg-primary/5 rounded-lg transition-colors"
            >
              <Settings className="w-5 h-5" />
            </button>
            <button
              onClick={onLogout}
              title="Sair"
              className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            >
              <LogOut className="w-5 h-5" />
            </button>
            <button onClick={() => setIsSidebarOpen(false)} className="md:hidden p-2 text-gray-400 hover:text-gray-600 transition-colors rounded-lg">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => handleTabChange(item.id)}
              className={`
                w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 font-medium
                ${(activeTab === item.id || (activeTab === 'exam_details' && item.id === 'exams'))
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

        {/* Subscription Info Widget */}
        {(() => {
          const usedStudents = students.length;
          const maxStudents = school.maxStudents || 100;
          const pct = Math.min(100, Math.round((usedStudents / maxStudents) * 100));
          const daysLeft = school.daysRemaining ?? 0;
          const barColor = pct >= 90 ? 'bg-red-500' : pct >= 70 ? 'bg-yellow-400' : 'bg-green-500';
          const daysColor = daysLeft <= 7 ? 'text-red-600' : daysLeft <= 30 ? 'text-yellow-600' : 'text-green-600';
          const daysBg = daysLeft <= 7 ? 'bg-red-50 border-red-200' : daysLeft <= 30 ? 'bg-yellow-50 border-yellow-200' : 'bg-green-50 border-green-200';

          return (
            <div className="px-4 pb-4 border-t border-gray-100 pt-4 space-y-3">
              {/* Student count bar */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Alunos</span>
                  <span className="text-[11px] font-bold text-gray-700">{usedStudents}<span className="font-normal text-gray-400">/{maxStudents}</span></span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${barColor} rounded-full transition-all duration-500`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                {pct >= 90 && (
                  <p className="text-[10px] text-red-500 font-medium mt-1">Limite quase atingido!</p>
                )}
              </div>

              {/* Days remaining */}
              <div className={`flex items-center justify-between px-3 py-2 rounded-xl border ${daysBg}`}>
                <span className="text-[11px] font-semibold text-gray-500">Plano expira em</span>
                <span className={`text-sm font-bold ${daysColor}`}>{daysLeft}d</span>
              </div>
            </div>
          );
        })()}
      </div>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 min-w-0">
        <div className="max-w-6xl mx-auto">
          {/* Header for View (Hidden in details view for custom header) */}
          {activeTab !== 'exam_details' && activeTab !== 'students' && (
            <div className="mb-6">
              <h1 className="text-xl md:text-2xl font-bold text-gray-800">
                {activeTab === 'dashboard' ? 'Painel da Escola' :
                  activeTab === 'exams' ? 'Simulados' :
                    activeTab === 'classes' ? 'Gestão de Turmas' : ''}
              </h1>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <SchoolDashboard
              school={school}
              students={students}
              classes={classes}
              exams={exams}
              onNavigate={handleTabChange}
              onSelectExam={handleNavigateToExam}
            />
          )}
          {activeTab === 'exams' && (
            <SchoolExamsView
              exams={exams}
              classes={classes}
              schoolId={school.id}
              subjects={subjects}
              skills={skills}
              onAdd={onAddExam}
              onEdit={onEditExam}
              onDelete={onDeleteExam}
              onBack={() => handleTabChange('dashboard')}
              onSelectExam={handleNavigateToExam}
              editingExamId={editingExamId}
              editingExamMode={editingExamMode}
              onClearEditingExamId={() => {
                setEditingExamId(null);
                setEditingExamMode(null);
              }}
              onEditComplete={() => {
                // After editing modal closes, navigate back to exam_details
                if (returnToExamId) {
                  setSelectedExamId(returnToExamId);
                  setActiveTab('exam_details');
                  setReturnToExamId(null);
                }
              }}
            />
          )}
          {activeTab === 'classes' && (
            <SchoolClassesView
              classes={classes}
              students={students}
              exams={exams}
              examSubmissions={examSubmissions}
              schoolId={school.id}
              onAdd={onAddClass}
              onEdit={onEditClass}
              onDelete={onDeleteClass}
              onBack={() => handleTabChange('dashboard')}
              onSelectStudent={handleNavigateToStudent}
              onSelectExam={handleNavigateToExam}
            />
          )}
          {/* Logic for Student Views Hierarchy */}
          {activeTab === 'students' && (
            selectedStudentExamId && selectedStudentId ? (
              <SchoolStudentExamDetailsView
                exam={exams.find(e => e.id === selectedStudentExamId)!}
                student={students.find(s => s.id === selectedStudentId)!}
                examSubmissions={examSubmissions}
                subjects={subjects}
                skills={skills}
                onBack={handleBackFromStudentExam}
              />
            ) : (
              <SchoolStudentsView
                students={students}
                classes={classes}
                exams={exams}
                examSubmissions={examSubmissions}
                schoolId={school.id}
                onAdd={onAddStudent}
                onEdit={onEditStudent}
                onDelete={onDeleteStudent}
                onBack={() => handleTabChange('dashboard')}
                initialStudentId={selectedStudentId}
                onSelectStudent={setSelectedStudentId}
                onSelectExam={handleNavigateToStudentExam} // Pass specific handler for student exam selection
              />
            )
          )}
          {activeTab === 'exam_details' && selectedExamId && (
            <SchoolExamDetailsView
              exam={exams.find(e => e.id === selectedExamId)!}
              classes={classes}
              students={students}
              examSubmissions={examSubmissions}
              subjects={subjects}
              skills={skills}
              school={school}
              onBack={handleBackFromExamDetails}
              onUpdateStatus={(status) => onEditExam(selectedExamId, { status })}
              onNavigateToStudentExamReport={(studentId) => {
                setSelectedStudentId(studentId);
                setSelectedStudentExamId(selectedExamId);
                setPreviousTab('exam_details');
                setActiveTab('students');
              }}
              onEditExamRequest={handleEditExamRequest}
            />
          )}
          {activeTab === 'mass_registration' && (
            <SchoolMassRegistrationView
              classes={classes}
              schoolId={school.id}
              onBack={() => handleTabChange('dashboard')}
              onAddStudent={onAddStudent}
            />
          )}
        </div>
      </main>
      {/* Profile Modal */}
      {showProfileModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="bg-primary p-6 text-white relative">
              <button
                onClick={() => setShowProfileModal(false)}
                className="absolute top-4 right-4 p-2 hover:bg-white/20 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-3 mb-2 font-medium opacity-80 uppercase tracking-widest text-xs">
                <User className="w-4 h-4" />
                Configurações da Escola
              </div>
              <h2 className="text-2xl font-bold">Editar Perfil</h2>
            </div>

            <form onSubmit={handleProfileSubmit} className="p-6 space-y-5">
              <div className="space-y-4">
                {/* Logo Preview \u0026 Upload */}
                <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-2xl border border-gray-100">
                  <div className="w-20 h-20 bg-white rounded-xl border-2 border-dashed border-gray-200 flex items-center justify-center overflow-hidden shrink-0">
                    {profileForm.logo ? (
                      <img src={profileForm.logo} alt="Preview" className="w-full h-full object-contain" />
                    ) : (
                      <ImageIcon className="w-8 h-8 text-gray-300" />
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <label className="block text-sm font-bold text-gray-700">Logo da Escola</label>
                    <input
                      type="text"
                      placeholder="URL da imagem ou Base64"
                      value={profileForm.logo}
                      onChange={e => setProfileForm({ ...profileForm, logo: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                    />
                    <label className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-bold text-gray-600 cursor-pointer hover:bg-gray-50 transition-colors">
                      <Upload className="w-3.5 h-3.5" />
                      Upload Local
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={e => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              setProfileForm({ ...profileForm, logo: reader.result as string });
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
                      <Globe className="w-4 h-4 text-gray-400" />
                      Nome da Escola
                    </label>
                    <input
                      type="text"
                      required
                      value={profileForm.name}
                      onChange={e => setProfileForm({ ...profileForm, name: e.target.value })}
                      className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
                        <User className="w-4 h-4 text-gray-400" />
                        Login
                      </label>
                      <input
                        type="text"
                        required
                        value={profileForm.login}
                        onChange={e => setProfileForm({ ...profileForm, login: e.target.value })}
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-sm font-bold text-gray-700 flex items-center gap-2">
                        <Key className="w-4 h-4 text-gray-400" />
                        Senha
                      </label>
                      <input
                        type="password"
                        required
                        value={profileForm.password}
                        onChange={e => setProfileForm({ ...profileForm, password: e.target.value })}
                        className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowProfileModal(false)}
                  className="flex-1 px-6 py-3.5 border border-gray-200 text-gray-600 font-bold rounded-2xl hover:bg-gray-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-3.5 bg-primary text-white font-bold rounded-2xl hover:bg-primary/90 transition-all shadow-lg shadow-primary/20"
                >
                  Salvar Alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SchoolPanel;