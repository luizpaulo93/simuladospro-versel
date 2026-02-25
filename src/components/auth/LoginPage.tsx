import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import BrandingSection from './BrandingSection';
import LoginForm from './LoginForm';
import { ProfileType, Collaborator, School, Student, Class } from '../../types';

interface LoginPageProps {
  onLoginSuccess: (role: 'admin' | 'colab' | 'school' | 'student', userData?: Collaborator | School | Student) => void;
  collaborators?: Collaborator[];
  schools?: School[];
  students?: Student[];
  classes?: Class[];
}

const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess, collaborators, schools, students, classes }) => {
  const [activeProfile, setActiveProfile] = useState<ProfileType>('aluno');

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative">
      <a
        href="/"
        className="absolute top-6 left-6 p-2 text-gray-400 hover:text-gray-900 bg-white rounded-full shadow-sm border border-gray-100 hover:shadow-md transition-all duration-200 z-10 flex items-center gap-2 group"
      >
        <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
        <span className="text-sm font-medium pr-1">Voltar</span>
      </a>

      <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-5xl overflow-hidden flex flex-col md:flex-row min-h-[600px] mt-8 md:mt-0">
        {/* Left Side - Branding */}
        <div className="w-full md:w-5/12 relative">
          <BrandingSection />
        </div>

        {/* Right Side - Form */}
        <div className="w-full md:w-7/12 p-8 md:p-12 flex flex-col justify-center">
          <LoginForm
            activeProfile={activeProfile}
            onProfileChange={setActiveProfile}
            onLoginSuccess={onLoginSuccess}
            collaborators={collaborators}
            schools={schools}
            students={students}
            classes={classes}
          />

          <div className="mt-auto text-center pt-8">
            <p className="text-gray-400 text-xs">
              © 2024 SimuladosPro. Tecnologia Educacional.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;