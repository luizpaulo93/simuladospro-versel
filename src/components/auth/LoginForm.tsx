import React, { useState, useEffect } from 'react';
import { ProfileType, Collaborator, School, Student, Class } from '../../types';
import ProfileSelector from './ProfileSelector';
import { KeyRound, Lock, User, Loader2, Camera } from 'lucide-react';
import StudentQRScanner from './StudentQRScanner';

interface LoginFormProps {
  activeProfile: ProfileType;
  onProfileChange: (profile: ProfileType) => void;
  onLoginSuccess: (role: 'admin' | 'colab' | 'school' | 'student', userData?: Collaborator | School | Student) => void;
  collaborators?: Collaborator[];
  schools?: School[];
  students?: Student[];
  classes?: Class[];
}

const LoginForm: React.FC<LoginFormProps> = ({ activeProfile, onProfileChange, onLoginSuccess, collaborators = [], schools = [], students = [], classes = [] }) => {
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    accessCode: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showScanner, setShowScanner] = useState(false);

  const handleQRScan = (qrData: string) => {
    try {
      const parts = qrData.split('|');
      if (parts.length >= 4) {
        // Formato: school.id|class.id|exam.id|student.code
        const examId = parts[2];
        const studentCode = parts[3];

        const matchedStudent = students.find(s => s.code.toUpperCase() === studentCode.toUpperCase());
        if (matchedStudent) {
          localStorage.setItem('scannedExamId', examId);
          setShowScanner(false);
          setError(null);
          onLoginSuccess('student', matchedStudent);
        } else {
          setError('Aluno não encontrado para este QR Code.');
          setShowScanner(false);
        }
      } else {
        setError('QR Code de acesso inválido.');
        setShowScanner(false);
      }
    } catch (e) {
      setError('Erro ao ler QR Code.');
      setShowScanner(false);
    }
  };

  // Reset inputs when profile changes
  useEffect(() => {
    setFormData({
      username: '',
      password: '',
      accessCode: ''
    });
    setError(null);
  }, [activeProfile]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    // Simulate network delay
    setTimeout(() => {
      if (activeProfile === 'admin') {
        if (formData.username === 'pauloix14' && formData.password === '@Luiz1993') {
          onLoginSuccess('admin');
        } else {
          setError('Credenciais inválidas. Verifique usuário e senha.');
        }
      } else if (activeProfile === 'colab') {
        const foundColab = collaborators.find(
          c => c.login === formData.username && c.password === formData.password
        );

        if (foundColab) {
          if (foundColab.status === 'blocked') {
            setError('Acesso bloqueado. Entre em contato com o administrador.');
          } else {
            onLoginSuccess('colab', foundColab);
          }
        } else {
          setError('Colaborador não encontrado ou senha incorreta.');
        }
      } else if (activeProfile === 'curso') {
        // School Login Logic
        const foundSchool = schools.find(
          s => s.login === formData.username && s.password === formData.password
        );

        if (foundSchool) {
          if (foundSchool.status === 'blocked') {
            setError('Acesso bloqueado. Entre em contato com seu gestor.');
          } else {
            onLoginSuccess('school', foundSchool);
          }
        } else {
          setError('Escola não encontrada ou senha incorreta.');
        }

      } else if (activeProfile === 'aluno') {
        const input = formData.accessCode.trim();
        if (input.length > 0) {
          // Determine if input is CPF (digits only, length 11) or Code
          const isCpf = /^\d{11}$/.test(input.replace(/\D/g, ''));
          const cleanInput = input.replace(/\D/g, ''); // For CPF comparison

          let matchedStudent: Student | undefined;

          if (isCpf) {
            matchedStudent = students.find(s => s.cpf && s.cpf.replace(/\D/g, '') === cleanInput);
          } else {
            // Assume code
            matchedStudent = students.find(s => s.code.toUpperCase() === input.toUpperCase());
          }

          if (matchedStudent) {
            onLoginSuccess('student', matchedStudent);
          } else {
            setError('Aluno não encontrado. Verifique o Código ou CPF.');
          }
        } else {
          setError('Por favor, insira um código ou CPF válido.');
        }
      }
      setIsLoading(false);
    }, 1000);
  };

  const isStudent = activeProfile === 'aluno';

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">Bem-vindo</h2>
        <p className="text-gray-500">Selecione seu perfil para acessar a plataforma.</p>
      </div>

      <div className="mb-8">
        <ProfileSelector activeProfile={activeProfile} onChange={onProfileChange} />
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-500">

        {isStudent ? (
          /* Student Form */
          <div className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="accessCode" className="text-sm font-semibold text-gray-700 block">
                Código do Aluno ou CPF
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400 group-focus-within:text-primary transition-colors">
                  <KeyRound className="h-5 w-5" />
                </div>
                <input
                  type="text"
                  id="accessCode"
                  name="accessCode"
                  value={formData.accessCode}
                  onChange={handleInputChange}
                  placeholder="Código ou CPF (apenas números)"
                  className="block w-full pl-12 pr-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200"
                  autoFocus
                />
              </div>
            </div>

            <div className="pt-2">
              <div className="relative flex py-2 items-center">
                <div className="flex-grow border-t border-gray-200"></div>
                <span className="flex-shrink-0 mx-4 text-gray-400 text-xs font-medium uppercase">Ou</span>
                <div className="flex-grow border-t border-gray-200"></div>
              </div>

              <button
                type="button"
                onClick={() => setShowScanner(true)}
                className="w-full flex items-center justify-center gap-2 py-3.5 px-6 border-2 border-primary/20 
                rounded-xl text-base font-semibold text-primary bg-primary/5 hover:bg-primary/10 
                transition-all duration-200 hover:border-primary/50"
              >
                <Camera className="w-5 h-5" />
                Acessar com Cartão (QR Code)
              </button>
            </div>
          </div>
        ) : (
          /* Other Profiles Form (Admin, Curso, Colab) */
          <div className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="username" className="text-sm font-semibold text-gray-700 block">
                Usuário / Email
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400 group-focus-within:text-primary transition-colors">
                  <User className="h-5 w-5" />
                </div>
                <input
                  type="text"
                  id="username"
                  name="username"
                  value={formData.username}
                  onChange={handleInputChange}
                  placeholder="Seu usuário de acesso"
                  className="block w-full pl-12 pr-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="password" className="text-sm font-semibold text-gray-700 block">
                Senha
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400 group-focus-within:text-primary transition-colors">
                  <Lock className="h-5 w-5" />
                </div>
                <input
                  type="password"
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  placeholder="Sua senha secreta"
                  className="block w-full pl-12 pr-4 py-3.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all duration-200"
                />
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-100 text-red-600 text-sm flex items-center gap-2 animate-pulse">
            <div className="w-1.5 h-1.5 rounded-full bg-red-500"></div>
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className={`
                w-full flex items-center justify-center py-4 px-6 border border-transparent 
                rounded-xl text-base font-semibold text-white 
                bg-primary hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary
                transition-all duration-300 shadow-lg shadow-primary/30 transform hover:-translate-y-0.5 active:translate-y-0
                ${isLoading ? 'opacity-80 cursor-wait' : ''}
            `}
        >
          {isLoading ? (
            <Loader2 className="w-5 h-5 animate-spin mr-2" />
          ) : null}
          {isLoading ? 'Processando...' : (isStudent ? 'Entrar' : 'Entrar na Plataforma')}
        </button>

        <div className="flex flex-col gap-3 pt-2">
          <a
            href="https://wa.me/5591980461223"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl text-base font-semibold text-green-700 bg-green-50 hover:bg-green-100 border border-green-200 transition-all duration-200 shadow-sm hover:shadow"
          >
            Falar com o Administrador
          </a>
        </div>
      </form>

      {showScanner && (
        <StudentQRScanner
          onScan={handleQRScan}
          onClose={() => setShowScanner(false)}
        />
      )}
    </div>
  );
};

export default LoginForm;