import React, { useState, useEffect, useRef, useCallback } from 'react';
import { dbGet, dbSet } from './lib/supabaseClient';
import LoginPage from './components/auth/LoginPage';
import LandingPage from './components/landing/LandingPage';
import AdminPanel from './components/admin/AdminPanel';
import ColabPanel from './components/colab/ColabPanel';
import SchoolPanel from './components/school/SchoolPanel';
import { School, Collaborator, ActivityLog, Subject, Skill, Class, Student, Exam, ExamSubmission } from './types';
import StudentDashboard from './components/student/StudentDashboard';
import StudentCourseView from './components/student/StudentCourseView';
import StudentEvolutionDashboard from './components/student/StudentEvolutionDashboard';
import StudyPlannerBoard from './components/student/StudyPlannerBoard';

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState<'admin' | 'colab' | 'school' | 'student' | null>(null);
  const [currentUser, setCurrentUser] = useState<Collaborator | School | Student | null>(null);
  const [selectedStudentCourse, setSelectedStudentCourse] = useState<Student | null>(null);
  const [viewingEvolution, setViewingEvolution] = useState<Student | null>(null);
  const [viewingPlanner, setViewingPlanner] = useState<Student | null>(null);

  // --- STATE MANAGEMENT ("Database") ---

  const [schools, setSchools] = useState<School[]>([
    {
      id: '1',
      name: 'Escola Teste CV',
      login: 'cv',
      password: '123',
      studentCount: 5,
      maxStudents: 500,
      expirationDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
      daysRemaining: 365,
      status: 'active',
      createdAt: new Date().toISOString(),
      collaboratorId: '1' // Linked to Colaborador CV
    },
    {
      id: '2',
      name: 'Curso Preparatório Alpha',
      login: 'alpha',
      password: '123',
      studentCount: 50,
      maxStudents: 100,
      expirationDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString(),
      daysRemaining: 180,
      status: 'active',
      createdAt: new Date().toISOString()
    }
  ]);

  const [classes, setClasses] = useState<Class[]>([
    { id: 't1', schoolId: '1', name: 'Turma 01', studentCount: 4 },
    { id: 't2', schoolId: '1', name: 'Turma 02', studentCount: 1 },
  ]);

  const [students, setStudents] = useState<Student[]>([
    { id: 's1', schoolId: '1', classId: 't1', name: 'Aluno 01', code: 'KUB3175', createdAt: new Date().toISOString() },
    { id: 's2', schoolId: '1', classId: 't1', name: 'Aluno 02', code: 'JKJ1748', createdAt: new Date().toISOString() },
    { id: 's3', schoolId: '1', classId: 't1', name: 'Aluno 03', code: 'KBL1749', createdAt: new Date().toISOString() },
    { id: 's4', schoolId: '1', classId: 't2', name: 'Aluno 04', code: 'JTC8840', createdAt: new Date().toISOString() },
    { id: 's5', schoolId: '1', classId: 't1', name: 'Aluno 05', code: 'RPV2939', createdAt: new Date().toISOString() },
  ]);

  const [exams, setExams] = useState<Exam[]>([
    {
      id: 'e1',
      schoolId: '1',
      title: 'Simulado hoje',
      type: 'CN',
      date: '2026-02-18',
      classIds: ['t1', 't2'],
      questionCount: 45,
      status: 'active',
      answerKey: { 1: 'A', 2: 'B', 3: 'C', 4: 'D', 5: 'E' },
      deliveryCount: 3
    },
    {
      id: 'e2',
      schoolId: '1',
      title: 'Simulado 01',
      type: 'CN',
      date: '2026-02-26',
      classIds: ['t1'],
      questionCount: 45,
      status: 'active',
      answerKey: {},
      deliveryCount: 0
    }
  ]);

  // STORE REAL STUDENT SUBMISSIONS — backed by Supabase for cross-device sync
  const [examSubmissions, setExamSubmissions] = useState<ExamSubmission[]>([]);
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Load submissions from Supabase and keep polling to reflect submissions from other devices
  const loadSubmissions = useCallback(async () => {
    const remote = await dbGet<ExamSubmission[]>('app_submissions');
    if (remote && Array.isArray(remote)) {
      setExamSubmissions(remote);
    }
  }, []);

  useEffect(() => {
    loadSubmissions();
    // Poll every 5 seconds so the professor's view updates automatically
    pollIntervalRef.current = setInterval(loadSubmissions, 5000);
    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, [loadSubmissions]);

  const [collaborators, setCollaborators] = useState<Collaborator[]>([
    {
      id: '1',
      name: 'Colaborador CV',
      login: 'cv',
      password: '123',
      status: 'active',
      createdAt: new Date().toISOString()
    },
    {
      id: '2',
      name: 'Colaborador Teste',
      login: 'teste',
      password: '123',
      status: 'active',
      createdAt: new Date().toISOString()
    }
  ]);

  const [subjects, setSubjects] = useState<Subject[]>([
    // MATEMÁTICA
    { id: 'obj_mat_1', name: 'Conhecimentos numéricos', area: 'Matemática', discipline: 'Matemática' },
    { id: 'obj_mat_2', name: 'Conhecimentos geométricos', area: 'Matemática', discipline: 'Matemática' },
    { id: 'obj_mat_3', name: 'Conhecimentos de estatística e probabilidade', area: 'Matemática', discipline: 'Matemática' },
    { id: 'obj_mat_4', name: 'Conhecimentos algébricos', area: 'Matemática', discipline: 'Matemática' },
    { id: 'obj_mat_5', name: 'Conhecimentos algébricos/geométricos', area: 'Matemática', discipline: 'Matemática' },

    // CIÊNCIAS DA NATUREZA - FÍSICA
    { id: 'obj_cn_fis_1', name: 'Conhecimentos básicos e fundamentais', area: 'Ciências da Natureza', discipline: 'Física' },
    { id: 'obj_cn_fis_2', name: 'O movimento, o equilíbrio e a descoberta de leis físicas', area: 'Ciências da Natureza', discipline: 'Física' },
    { id: 'obj_cn_fis_3', name: 'Energia, trabalho e potência', area: 'Ciências da Natureza', discipline: 'Física' },
    { id: 'obj_cn_fis_4', name: 'A Mecânica e o funcionamento do Universo', area: 'Ciências da Natureza', discipline: 'Física' },
    { id: 'obj_cn_fis_5', name: 'Fenômenos Elétricos e Magnéticos', area: 'Ciências da Natureza', discipline: 'Física' },
    { id: 'obj_cn_fis_6', name: 'Oscilações, ondas, óptica e radiação', area: 'Ciências da Natureza', discipline: 'Física' },
    { id: 'obj_cn_fis_7', name: 'O calor e os fenômenos térmicos', area: 'Ciências da Natureza', discipline: 'Física' },

    // CIÊNCIAS DA NATUREZA - QUÍMICA
    { id: 'obj_cn_qui_1', name: 'Transformações Químicas', area: 'Ciências da Natureza', discipline: 'Química' },
    { id: 'obj_cn_qui_2', name: 'Representação das transformações químicas', area: 'Ciências da Natureza', discipline: 'Química' },
    { id: 'obj_cn_qui_3', name: 'Materiais, suas propriedades e usos', area: 'Ciências da Natureza', discipline: 'Química' },
    { id: 'obj_cn_qui_4', name: 'Água', area: 'Ciências da Natureza', discipline: 'Química' },
    { id: 'obj_cn_qui_5', name: 'Transformações Químicas e Energia', area: 'Ciências da Natureza', discipline: 'Química' },
    { id: 'obj_cn_qui_6', name: 'Dinâmica das Transformações Químicas', area: 'Ciências da Natureza', discipline: 'Química' },
    { id: 'obj_cn_qui_7', name: 'Transformação Química e Equilíbrio', area: 'Ciências da Natureza', discipline: 'Química' },
    { id: 'obj_cn_qui_8', name: 'Compostos de Carbono', area: 'Ciências da Natureza', discipline: 'Química' },
    { id: 'obj_cn_qui_9', name: 'Relações da Química com as Tecnologias, a Sociedade e o Meio Ambiente', area: 'Ciências da Natureza', discipline: 'Química' },
    { id: 'obj_cn_qui_10', name: 'Energias Químicas no Cotidiano', area: 'Ciências da Natureza', discipline: 'Química' },

    // CIÊNCIAS DA NATUREZA - BIOLOGIA
    { id: 'obj_cn_bio_1', name: 'Moléculas, células e tecidos', area: 'Ciências da Natureza', discipline: 'Biologia' },
    { id: 'obj_cn_bio_2', name: 'Hereditariedade e diversidade da vida', area: 'Ciências da Natureza', discipline: 'Biologia' },
    { id: 'obj_cn_bio_3', name: 'Identidade dos seres vivos', area: 'Ciências da Natureza', discipline: 'Biologia' },
    { id: 'obj_cn_bio_4', name: 'Ecologia e ciências ambientais', area: 'Ciências da Natureza', discipline: 'Biologia' },
    { id: 'obj_cn_bio_5', name: 'Origem e evolução da vida', area: 'Ciências da Natureza', discipline: 'Biologia' },
    { id: 'obj_cn_bio_6', name: 'Qualidade de vida das populações humanas', area: 'Ciências da Natureza', discipline: 'Biologia' },

    // CIÊNCIAS HUMANAS - História
    { id: 'obj_ch_his_1', name: 'Diversidade cultural, conflitos e vida em sociedade', area: 'Ciências Humanas', discipline: 'História' },
    { id: 'obj_ch_his_2', name: 'Formas de organização social, movimentos sociais, pensamento político e ação do Estado', area: 'Ciências Humanas', discipline: 'História' },
    { id: 'obj_ch_his_3', name: 'Características e transformações das estruturas produtivas', area: 'Ciências Humanas', discipline: 'História' },
    { id: 'obj_ch_his_4', name: 'Os domínios naturais e a relação do ser humano com o ambiente', area: 'Ciências Humanas', discipline: 'História' },
    { id: 'obj_ch_his_5', name: 'Representação espacial', area: 'Ciências Humanas', discipline: 'História' },

    // CIÊNCIAS HUMANAS - Geografia
    { id: 'obj_ch_geo_1', name: 'Diversidade cultural, conflitos e vida em sociedade', area: 'Ciências Humanas', discipline: 'Geografia' },
    { id: 'obj_ch_geo_2', name: 'Formas de organização social, movimentos sociais, pensamento político e ação do Estado', area: 'Ciências Humanas', discipline: 'Geografia' },
    { id: 'obj_ch_geo_3', name: 'Características e transformações das estruturas produtivas', area: 'Ciências Humanas', discipline: 'Geografia' },
    { id: 'obj_ch_geo_4', name: 'Os domínios naturais e a relação do ser humano com o ambiente', area: 'Ciências Humanas', discipline: 'Geografia' },
    { id: 'obj_ch_geo_5', name: 'Representação espacial', area: 'Ciências Humanas', discipline: 'Geografia' },

    // CIÊNCIAS HUMANAS - Filosofia
    { id: 'obj_ch_fil_1', name: 'Diversidade cultural, conflitos e vida em sociedade', area: 'Ciências Humanas', discipline: 'Filosofia' },
    { id: 'obj_ch_fil_2', name: 'Formas de organização social, movimentos sociais, pensamento político e ação do Estado', area: 'Ciências Humanas', discipline: 'Filosofia' },
    { id: 'obj_ch_fil_3', name: 'Características e transformações das estruturas produtivas', area: 'Ciências Humanas', discipline: 'Filosofia' },
    { id: 'obj_ch_fil_4', name: 'Os domínios naturais e a relação do ser humano com o ambiente', area: 'Ciências Humanas', discipline: 'Filosofia' },
    { id: 'obj_ch_fil_5', name: 'Representação espacial', area: 'Ciências Humanas', discipline: 'Filosofia' },

    // CIÊNCIAS HUMANAS - Sociologia
    { id: 'obj_ch_soc_1', name: 'Diversidade cultural, conflitos e vida em sociedade', area: 'Ciências Humanas', discipline: 'Sociologia' },
    { id: 'obj_ch_soc_2', name: 'Formas de organização social, movimentos sociais, pensamento político e ação do Estado', area: 'Ciências Humanas', discipline: 'Sociologia' },
    { id: 'obj_ch_soc_3', name: 'Características e transformações das estruturas produtivas', area: 'Ciências Humanas', discipline: 'Sociologia' },
    { id: 'obj_ch_soc_4', name: 'Os domínios naturais e a relação do ser humano com o ambiente', area: 'Ciências Humanas', discipline: 'Sociologia' },
    { id: 'obj_ch_soc_5', name: 'Representação espacial', area: 'Ciências Humanas', discipline: 'Sociologia' },

    // LINGUAGENS
    { id: 'obj_ling_1', name: 'Estudo do texto: as sequências discursivas e os gêneros textuais no sistema de comunicação e informação', area: 'Linguagens', discipline: 'Língua Portuguesa' },
    { id: 'obj_ling_2', name: 'Estudo das práticas corporais: a linguagem corporal como integradora social e formadora de identidade', area: 'Linguagens', discipline: 'Educação Física' },
    { id: 'obj_ling_3', name: 'Produção e recepção de textos artísticos: interpretação e representação do mundo para o fortalecimento dos processos de identidade e cidadania', area: 'Linguagens', discipline: 'Artes' },
    { id: 'obj_ling_4', name: 'Estudo do texto literário: relações entre produção literária e processo social, concepções artísticas, procedimentos de construção e recepção de textos', area: 'Linguagens', discipline: 'Literatura' },
    { id: 'obj_ling_5', name: 'Estudo dos aspectos linguísticos em diferentes textos: recursos expressivos da língua, procedimentos de construção e recepção de textos', area: 'Linguagens', discipline: 'Língua Portuguesa' },
    { id: 'obj_ling_6', name: 'Estudo do texto argumentativo, seus gêneros e recursos linguísticos: argumentação: tipo, gêneros e usos em língua portuguesa', area: 'Linguagens', discipline: 'Língua Portuguesa' },
    { id: 'obj_ling_7', name: 'Estudo dos aspectos linguísticos da língua portuguesa: usos da língua: norma culta e variação linguística', area: 'Linguagens', discipline: 'Língua Portuguesa' },
    { id: 'obj_ling_8', name: 'Estudo dos gêneros digitais: tecnologia da comunicação e informação: impacto e função social', area: 'Linguagens', discipline: 'Tecnologias da Informação e Comunicação' },
  ]);

  const MOCK_SKILLS: Skill[] = [

    // MATEMÁTICA (Competência 1)
    { id: '33', code: 'H1', description: 'Reconhecer, no contexto social, diferentes significados e representações dos números e operações - naturais, inteiros, racionais ou reais.', area: 'Matemática', competence: 'Competência de área 1 - Construir significados para os números naturais, inteiros, racionais e reais.' },
    { id: '34', code: 'H2', description: 'Identificar padrões numéricos ou princípios de contagem.', area: 'Matemática', competence: 'Competência de área 1 - Construir significados para os números naturais, inteiros, racionais e reais.' },
    { id: '35', code: 'H3', description: 'Resolver situação-problema envolvendo conhecimentos numéricos.', area: 'Matemática', competence: 'Competência de área 1 - Construir significados para os números naturais, inteiros, racionais e reais.' },
    { id: '36', code: 'H4', description: 'Avaliar a razoabilidade de um resultado numérico na construção de argumentos sobre afirmações quantitativas.', area: 'Matemática', competence: 'Competência de área 1 - Construir significados para os números naturais, inteiros, racionais e reais.' },
    { id: '37', code: 'H5', description: 'Avaliar propostas de intervenção na realidade utilizando conhecimentos numéricos.', area: 'Matemática', competence: 'Competência de área 1 - Construir significados para os números naturais, inteiros, racionais e reais.' },
    // MATEMÁTICA (Competência 2)
    { id: '38', code: 'H6', description: 'Interpretar a localização e a movimentação de pessoas/objetos no espaço tridimensional e sua representação no espaço bidimensional.', area: 'Matemática', competence: 'Competência de área 2 - Utilizar o conhecimento geométrico para realizar a leitura e a representação da realidade e agir sobre ela.' },
    { id: '39', code: 'H7', description: 'Identificar características de figuras planas ou espaciais.', area: 'Matemática', competence: 'Competência de área 2 - Utilizar o conhecimento geométrico para realizar a leitura e a representação da realidade e agir sobre ela.' },
    { id: '40', code: 'H8', description: 'Resolver situação-problema que envolva conhecimentos geométricos de espaço e forma.', area: 'Matemática', competence: 'Competência de área 2 - Utilizar o conhecimento geométrico para realizar a leitura e a representação da realidade e agir sobre ela.' },
    { id: '41', code: 'H9', description: 'Utilizar conhecimentos geométricos de espaço e forma na seleção de argumentos propostos como solução de problemas do cotidiano.', area: 'Matemática', competence: 'Competência de área 2 - Utilizar o conhecimento geométrico para realizar a leitura e a representação da realidade e agir sobre ela.' },
    // MATEMÁTICA (Competência 3)
    { id: '42', code: 'H10', description: 'Identificar relações entre grandezas e unidades de medida.', area: 'Matemática', competence: 'Competência de área 3 - Construir noções de grandezas e medidas para a compreensão da realidade e a solução de problemas do cotidiano.' },
    { id: '43', code: 'H11', description: 'Utilizar a noção de escalas na leitura de representação de situação do cotidiano.', area: 'Matemática', competence: 'Competência de área 3 - Construir noções de grandezas e medidas para a compreensão da realidade e a solução de problemas do cotidiano.' },
    { id: '44', code: 'H12', description: 'Resolver situação-problema que envolva medidas de grandezas.', area: 'Matemática', competence: 'Competência de área 3 - Construir noções de grandezas e medidas para a compreensão da realidade e a solução de problemas do cotidiano.' },
    { id: '45', code: 'H13', description: 'Avaliar o resultado de uma medição na construção de um argumento consistente.', area: 'Matemática', competence: 'Competência de área 3 - Construir noções de grandezas e medidas para a compreensão da realidade e a solução de problemas do cotidiano.' },
    { id: '46', code: 'H14', description: 'Avaliar proposta de intervenção na realidade utilizando conhecimentos geométricos relacionados a grandezas e medidas.', area: 'Matemática', competence: 'Competência de área 3 - Construir noções de grandezas e medidas para a compreensão da realidade e a solução de problemas do cotidiano.' },
    // MATEMÁTICA (Competência 4)
    { id: '47', code: 'H15', description: 'Identificar a relação de dependência entre grandezas.', area: 'Matemática', competence: 'Competência de área 4 - Construir noções de variação de grandezas para a compreensão da realidade e a solução de problemas do cotidiano.' },
    { id: '48', code: 'H16', description: 'Resolver situação-problema envolvendo a variação de grandezas, direta ou inversamente proporcionais.', area: 'Matemática', competence: 'Competência de área 4 - Construir noções de variação de grandezas para a compreensão da realidade e a solução de problemas do cotidiano.' },
    { id: '49', code: 'H17', description: 'Analisar informações envolvendo a variação de grandezas como recurso para a construção de argumentação.', area: 'Matemática', competence: 'Competência de área 4 - Construir noções de variação de grandezas para a compreensão da realidade e a solução de problemas do cotidiano.' },
    { id: '50', code: 'H18', description: 'Avaliar propostas de intervenção na realidade envolvendo variação de grandezas.', area: 'Matemática', competence: 'Competência de área 4 - Construir noções de variação de grandezas para a compreensão da realidade e a solução de problemas do cotidiano.' },
    // MATEMÁTICA (Competência 5)
    { id: '51', code: 'H19', description: 'Identificar representações algébricas que expressem a relação entre grandezas.', area: 'Matemática', competence: 'Competência de área 5 - Modelar e resolver problemas que envolvem variáveis socioeconômicas ou técnico-científicas, usando representações algébricas.' },
    { id: '52', code: 'H20', description: 'Interpretar gráfico cartesiano que represente relações entre grandezas.', area: 'Matemática', competence: 'Competência de área 5 - Modelar e resolver problemas que envolvem variáveis socioeconômicas ou técnico-científicas, usando representações algébricas.' },
    { id: '53', code: 'H21', description: 'Resolver situação-problema cuja modelagem envolva conhecimentos algébricos.', area: 'Matemática', competence: 'Competência de área 5 - Modelar e resolver problemas que envolvem variáveis socioeconômicas ou técnico-científicas, usando representações algébricas.' },
    { id: '54', code: 'H22', description: 'Utilizar conhecimentos algébricos/geométricos como recurso para a construção de argumentação.', area: 'Matemática', competence: 'Competência de área 5 - Modelar e resolver problemas que envolvem variáveis socioeconômicas ou técnico-científicas, usando representações algébricas.' },
    { id: '55', code: 'H23', description: 'Avaliar propostas de intervenção na realidade utilizando conhecimentos algébricos.', area: 'Matemática', competence: 'Competência de área 5 - Modelar e resolver problemas que envolvem variáveis socioeconômicas ou técnico-científicas, usando representações algébricas.' },
    // MATEMÁTICA (Competência 6)
    { id: '56', code: 'H24', description: 'Utilizar informações expressas em gráficos ou tabelas para fazer inferências.', area: 'Matemática', competence: 'Competência de área 6 - Interpretar informações de natureza científica e social obtidas da leitura de gráficos e tabelas, realizando previsão de tendência, extrapolação, interpolação e interpretação.' },
    { id: '57', code: 'H25', description: 'Resolver problema com dados apresentados em tabelas ou gráficos.', area: 'Matemática', competence: 'Competência de área 6 - Interpretar informações de natureza científica e social obtidas da leitura de gráficos e tabelas, realizando previsão de tendência, extrapolação, interpolação e interpretação.' },
    { id: '58', code: 'H26', description: 'Analisar informações expressas em gráficos ou tabelas como recurso para a construção de argumentos.', area: 'Matemática', competence: 'Competência de área 6 - Interpretar informações de natureza científica e social obtidas da leitura de gráficos e tabelas, realizando previsão de tendência, extrapolação, interpolação e interpretação.' },
    // MATEMÁTICA (Competência 7)
    { id: '59', code: 'H27', description: 'Calcular medidas de tendência central ou de dispersão de um conjunto de dados expressos em uma tabela de frequências de dados agrupados (não em classes) ou em gráficos.', area: 'Matemática', competence: 'Competência de área 7 - Compreender o caráter aleatório e não-determinístico dos fenômenos naturais e sociais e utilizar instrumentos adequados para medidas, determinação de amostras e cálculos de probabilidade para interpretar informações de variáveis apresentadas em uma distribuição estatística.' },
    { id: '60', code: 'H28', description: 'Resolver situação-problema que envolva conhecimentos de estatística e probabilidade.', area: 'Matemática', competence: 'Competência de área 7 - Compreender o caráter aleatório e não-determinístico dos fenômenos naturais e sociais e utilizar instrumentos adequados para medidas, determinação de amostras e cálculos de probabilidade para interpretar informações de variáveis apresentadas em uma distribuição estatística.' },
    { id: '61', code: 'H29', description: 'Utilizar conhecimentos de estatística e probabilidade como recurso para a construção de argumentação.', area: 'Matemática', competence: 'Competência de área 7 - Compreender o caráter aleatório e não-determinístico dos fenômenos naturais e sociais e utilizar instrumentos adequados para medidas, determinação de amostras e cálculos de probabilidade para interpretar informações de variáveis apresentadas em uma distribuição estatística.' },
    { id: '62', code: 'H30', description: 'Avaliar propostas de intervenção na realidade utilizando conhecimentos de estatística e probabilidade.', area: 'Matemática', competence: 'Competência de área 7 - Compreender o caráter aleatório e não-determinístico dos fenômenos naturais e sociais e utilizar instrumentos adequados para medidas, determinação de amostras e cálculos de probabilidade para interpretar informações de variáveis apresentadas em uma distribuição estatística.' },
    // CIÊNCIAS DA NATUREZA (Competência 1)
    { id: '63', code: 'H1', description: 'Reconhecer características ou propriedades de fenômenos ondulatórios ou oscilatórios, relacionando-os a seus usos em diferentes contextos.', area: 'Ciências da Natureza', competence: 'Competência de área 1 – Compreender as ciências naturais e as tecnologias a elas associadas como construções humanas, percebendo seus papéis nos processos de produção e no desenvolvimento econômico e social da humanidade.' },
    { id: '64', code: 'H2', description: 'Associar a solução de problemas de comunicação, transporte, saúde ou outro, com o correspondente desenvolvimento científico e tecnológico.', area: 'Ciências da Natureza', competence: 'Competência de área 1 – Compreender as ciências naturais e as tecnologias a elas associadas como construções humanas, percebendo seus papéis nos processos de produção e no desenvolvimento econômico e social da humanidade.' },
    { id: '65', code: 'H3', description: 'Confrontar interpretações científicas com interpretações baseadas no senso comum, ao longo do tempo ou em diferentes culturas.', area: 'Ciências da Natureza', competence: 'Competência de área 1 – Compreender as ciências naturais e as tecnologias a elas associadas como construções humanas, percebendo seus papéis nos processos de produção e no desenvolvimento econômico e social da humanidade.' },
    { id: '66', code: 'H4', description: 'Avaliar propostas de intervenção no ambiente, considerando a qualidade da vida humana ou medidas de conservação, recuperação ou utilização sustentável da biodiversidade.', area: 'Ciências da Natureza', competence: 'Competência de área 1 – Compreender as ciências naturais e as tecnologias a elas associadas como construções humanas, percebendo seus papéis nos processos de produção e no desenvolvimento econômico e social da humanidade.' },
    // CIÊNCIAS DA NATUREZA (Competência 2)
    { id: '67', code: 'H5', description: 'Dimensionar circuitos ou dispositivos elétricos de uso cotidiano.', area: 'Ciências da Natureza', competence: 'Competência de área 2 – Identificar a presença e aplicar as tecnologias associadas às ciências naturais em diferentes contextos.' },
    { id: '68', code: 'H6', description: 'Relacionar informações para compreender manuais de instalação ou utilização de aparelhos, ou sistemas tecnológicos de uso comum.', area: 'Ciências da Natureza', competence: 'Competência de área 2 – Identificar a presença e aplicar as tecnologias associadas às ciências naturais em diferentes contextos.' },
    { id: '69', code: 'H7', description: 'Selecionar testes de controle, parâmetros ou critérios para a comparação de materiais e produtos, tendo em vista a defesa do consumidor, a saúde do trabalhador ou a qualidade de vida.', area: 'Ciências da Natureza', competence: 'Competência de área 2 – Identificar a presença e aplicar as tecnologias associadas às ciências naturais em diferentes contextos.' },
    // CIÊNCIAS DA NATUREZA (Competência 3)
    { id: '70', code: 'H8', description: 'Identificar etapas em processos de obtenção, transformação, utilização ou reciclagem de recursos naturais, energéticos ou matérias-primas, considerando processos biológicos, químicos ou físicos neles envolvidos.', area: 'Ciências da Natureza', competence: 'Competência de área 3 – Associar intervenções que resultam em degradação ou conservação ambiental a processos produtivos e sociais e a instrumentos ou ações científico-tecnológicos.' },
    { id: '71', code: 'H9', description: 'Compreender a importância dos ciclos biogeoquímicos ou do fluxo energia para a vida, ou da ação de agentes ou fenômenos que podem causar alterações nesses processos.', area: 'Ciências da Natureza', competence: 'Competência de área 3 – Associar intervenções que resultam em degradação ou conservação ambiental a processos produtivos e sociais e a instrumentos ou ações científico-tecnológicos.' },
    { id: '72', code: 'H10', description: 'Analisar perturbações ambientais, identificando fontes, transporte e(ou) destino dos poluentes ou prevendo efeitos em sistemas naturais, produtivos ou sociais.', area: 'Ciências da Natureza', competence: 'Competência de área 3 – Associar intervenções que resultam em degradação ou conservação ambiental a processos produtivos e sociais e a instrumentos ou ações científico-tecnológicos.' },
    { id: '73', code: 'H11', description: 'Reconhecer benefícios, limitações e aspectos éticos da biotecnologia, considerando estruturas e processos biológicos envolvidos em produtos biotecnológicos.', area: 'Ciências da Natureza', competence: 'Competência de área 3 – Associar intervenções que resultam em degradação ou conservação ambiental a processos produtivos e sociais e a instrumentos ou ações científico-tecnológicos.' },
    { id: '74', code: 'H12', description: 'Avaliar impactos em ambientes naturais decorrentes de atividades sociais ou econômicas, considerando interesses contraditórios.', area: 'Ciências da Natureza', competence: 'Competência de área 3 – Associar intervenções que resultam em degradação ou conservação ambiental a processos produtivos e sociais e a instrumentos ou ações científico-tecnológicos.' },
    // CIÊNCIAS DA NATUREZA (Competência 4)
    { id: '75', code: 'H13', description: 'Reconhecer mecanismos de transmissão da vida, prevendo ou explicando a manifestação de características dos seres vivos.', area: 'Ciências da Natureza', competence: 'Competência de área 4 – Compreender interações entre organismos e ambiente, em particular aquelas relacionadas à saúde humana, relacionando conhecimentos científicos, aspectos culturais e características individuais.' },
    { id: '76', code: 'H14', description: 'Identificar padrões em fenômenos e processos vitais dos organismos, como manutenção do equilíbrio interno, defesa, relações com o ambiente, sexualidade, entre outros.', area: 'Ciências da Natureza', competence: 'Competência de área 4 – Compreender interações entre organismos e ambiente, em particular aquelas relacionadas à saúde humana, relacionando conhecimentos científicos, aspectos culturais e características individuais.' },
    { id: '77', code: 'H15', description: 'Interpretar modelos e experimentos para explicar fenômenos ou processos biológicos em qualquer nível de organização dos sistemas biológicos.', area: 'Ciências da Natureza', competence: 'Competência de área 4 – Compreender interações entre organismos e ambiente, em particular aquelas relacionadas à saúde humana, relacionando conhecimentos científicos, aspectos culturais e características individuais.' },
    { id: '78', code: 'H16', description: 'Compreender o papel da evolução na produção de padrões, processos biológicos ou na organização taxonômica dos seres vivos.', area: 'Ciências da Natureza', competence: 'Competência de área 4 – Compreender interações entre organismos e ambiente, em particular aquelas relacionadas à saúde humana, relacionando conhecimentos científicos, aspectos culturais e características individuais.' },
    // CIÊNCIAS DA NATUREZA (Competência 5)
    { id: '79', code: 'H17', description: 'Relacionar informações apresentadas em diferentes formas de linguagem e representação usadas nas ciências físicas, químicas ou biológicas, como texto discursivo, gráficos, tabelas, relações matemáticas ou linguagem simbólica.', area: 'Ciências da Natureza', competence: 'Competência de área 5 – Entender métodos e procedimentos próprios das ciências naturais e aplicá-los em diferentes contextos.' },
    { id: '80', code: 'H18', description: 'Relacionar propriedades físicas, químicas ou biológicas de produtos, sistemas ou procedimentos tecnológicos às finalidades a que se destinam.', area: 'Ciências da Natureza', competence: 'Competência de área 5 – Entender métodos e procedimentos próprios das ciências naturais e aplicá-los em diferentes contextos.' },
    { id: '81', code: 'H19', description: 'Avaliar métodos, processos ou procedimentos das ciências naturais que contribuam para diagnosticar ou solucionar problemas de ordem social, econômica ou ambiental.', area: 'Ciências da Natureza', competence: 'Competência de área 5 – Entender métodos e procedimentos próprios das ciências naturais e aplicá-los em diferentes contextos.' },
    // CIÊNCIAS DA NATUREZA (Competência 6)
    { id: '82', code: 'H20', description: 'Caracterizar causas ou efeitos dos movimentos de partículas, substâncias, objetos ou corpos celestes.', area: 'Ciências da Natureza', competence: 'Competência de área 6 – Apropriar-se de conhecimentos da física para, em situações problema, interpretar, avaliar ou planejar intervenções científico-tecnológicas.' },
    { id: '83', code: 'H21', description: 'Utilizar leis físicas e (ou) químicas para interpretar processos naturais ou tecnológicos inseridos no contexto da termodinâmica e(ou) do eletromagnetismo.', area: 'Ciências da Natureza', competence: 'Competência de área 6 – Apropriar-se de conhecimentos da física para, em situações problema, interpretar, avaliar ou planejar intervenções científico-tecnológicas.' },
    { id: '84', code: 'H22', description: 'Compreender fenômenos decorrentes da interação entre a radiação e a matéria em suas manifestações em processos naturais ou tecnológicos, ou em suas implicações biológicas, sociais, econômicas ou ambientais.', area: 'Ciências da Natureza', competence: 'Competência de área 6 – Apropriar-se de conhecimentos da física para, em situações problema, interpretar, avaliar ou planejar intervenções científico-tecnológicas.' },
    { id: '85', code: 'H23', description: 'Avaliar possibilidades de geração, uso ou transformação de energia em ambientes específicos, considerando implicações éticas, ambientais, sociais e/ou econômicas.', area: 'Ciências da Natureza', competence: 'Competência de área 6 – Apropriar-se de conhecimentos da física para, em situações problema, interpretar, avaliar ou planejar intervenções científico-tecnológicas.' },
    // CIÊNCIAS DA NATUREZA (Competência 7)
    { id: '86', code: 'H24', description: 'Utilizar códigos e nomenclatura da química para caracterizar materiais, substâncias ou transformações químicas.', area: 'Ciências da Natureza', competence: 'Competência de área 7 – Apropriar-se de conhecimentos da química para, em situações problema, interpretar, avaliar ou planejar intervenções científico-tecnológicas.' },
    { id: '87', code: 'H25', description: 'Caracterizar materiais ou substâncias, identificando etapas, rendimentos ou implicações biológicas, sociais, econômicas ou ambientais de sua obtenção ou produção.', area: 'Ciências da Natureza', competence: 'Competência de área 7 – Apropriar-se de conhecimentos da química para, em situações problema, interpretar, avaliar ou planejar intervenções científico-tecnológicas.' },
    { id: '88', code: 'H26', description: 'Avaliar implicações sociais, ambientais e/ou econômicas na produção ou no consumo de recursos energéticos ou minerais, identificando transformações químicas ou de energia envolvidas nesses processos.', area: 'Ciências da Natureza', competence: 'Competência de área 7 – Apropriar-se de conhecimentos da química para, em situações problema, interpretar, avaliar ou planejar intervenções científico-tecnológicas.' },
    { id: '89', code: 'H27', description: 'Avaliar propostas de intervenção no meio ambiente aplicando conhecimentos químicos, observando riscos ou benefícios.', area: 'Ciências da Natureza', competence: 'Competência de área 7 – Apropriar-se de conhecimentos da química para, em situações problema, interpretar, avaliar ou planejar intervenções científico-tecnológicas.' },
    // CIÊNCIAS DA NATUREZA (Competência 8)
    { id: '90', code: 'H28', description: 'Associar características adaptativas dos organismos com seu modo de vida ou com seus limites de distribuição em diferentes ambientes, em especial em ambientes brasileiros.', area: 'Ciências da Natureza', competence: 'Competência de área 8 – Apropriar-se de conhecimentos da biologia para, em situações problema, interpretar, avaliar ou planejar intervenções científico-tecnológicas.' },
    { id: '91', code: 'H29', description: 'Interpretar experimentos ou técnicas que utilizam seres vivos, analisando implicações para o ambiente, a saúde, a produção de alimentos, matérias primas ou produtos industriais.', area: 'Ciências da Natureza', competence: 'Competência de área 8 – Apropriar-se de conhecimentos da biologia para, em situações problema, interpretar, avaliar ou planejar intervenções científico-tecnológicas.' },
    { id: '92', code: 'H30', description: 'Avaliar propostas de alcance individual ou coletivo, identificando aquelas que visam à preservação e a implementação da saúde individual, coletiva ou do ambiente.', area: 'Ciências da Natureza', competence: 'Competência de área 8 – Apropriar-se de conhecimentos da biologia para, em situações problema, interpretar, avaliar ou planejar intervenções científico-tecnológicas.' },
    // CIÊNCIAS HUMANAS (Competência 1)
    { id: '93', code: 'H1', description: 'Interpretar historicamente e/ou geograficamente fontes documentais acerca de aspectos da cultura.', area: 'Ciências Humanas', competence: 'Competência de área 1 - Compreender os elementos culturais que constituem as identidades' },
    { id: '94', code: 'H2', description: 'Analisar a produção da memória pelas sociedades humanas.', area: 'Ciências Humanas', competence: 'Competência de área 1 - Compreender os elementos culturais que constituem as identidades' },
    { id: '95', code: 'H3', description: 'Associar as manifestações culturais do presente aos seus processos históricos.', area: 'Ciências Humanas', competence: 'Competência de área 1 - Compreender os elementos culturais que constituem as identidades' },
    { id: '96', code: 'H4', description: 'Comparar pontos de vista expressos em diferentes fontes sobre determinado aspecto da cultura.', area: 'Ciências Humanas', competence: 'Competência de área 1 - Compreender os elementos culturais que constituem as identidades' },
    { id: '97', code: 'H5', description: 'Identificar as manifestações ou representações da diversidade do patrimônio cultural e artístico em diferentes sociedades.', area: 'Ciências Humanas', competence: 'Competência de área 1 - Compreender os elementos culturais que constituem as identidades' },
    // CIÊNCIAS HUMANAS (Competência 2)
    { id: '98', code: 'H6', description: 'Interpretar diferentes representações gráficas e cartográficas dos espaços geográficos.', area: 'Ciências Humanas', competence: 'Competência de área 2 - Compreender as transformações dos espaços geográficos como produto das relações socioeconômicas e culturais de poder.' },
    { id: '99', code: 'H7', description: 'Identificar os significados histórico-geográficos das relações de poder entre as nações.', area: 'Ciências Humanas', competence: 'Competência de área 2 - Compreender as transformações dos espaços geográficos como produto das relações socioeconômicas e culturais de poder.' },
    { id: '100', code: 'H8', description: 'Analisar a ação dos estados nacionais no que se refere à dinâmica dos fluxos populacionais e no enfrentamento de problemas de ordem econômico-social.', area: 'Ciências Humanas', competence: 'Competência de área 2 - Compreender as transformações dos espaços geográficos como produto das relações socioeconômicas e culturais de poder.' },
    { id: '101', code: 'H9', description: 'Comparar o significado histórico-geográfico das organizações políticas e socioeconômicas em escala local, regional ou mundial.', area: 'Ciências Humanas', competence: 'Competência de área 2 - Compreender as transformações dos espaços geográficos como produto das relações socioeconômicas e culturais de poder.' },
    { id: '102', code: 'H10', description: 'Reconhecer a dinâmica da organização dos movimentos sociais e a importância da participação da coletividade na transformação da realidade histórico-geográfica.', area: 'Ciências Humanas', competence: 'Competência de área 2 - Compreender as transformações dos espaços geográficos como produto das relações socioeconômicas e culturais de poder.' },
    // CIÊNCIAS HUMANAS (Competência 3)
    { id: '103', code: 'H11', description: 'Identificar registros de práticas de grupos sociais no tempo e no espaço.', area: 'Ciências Humanas', competence: 'Competência de área 3 - Compreender a produção e o papel histórico das instituições sociais, políticas e econômicas, associando-as aos diferentes grupos, conflitos e movimentos sociais.' },
    { id: '104', code: 'H12', description: 'Analisar o papel da justiça como instituição na organização das sociedades.', area: 'Ciências Humanas', competence: 'Competência de área 3 - Compreender a produção e o papel histórico das instituições sociais, políticas e econômicas, associando-as aos diferentes grupos, conflitos e movimentos sociais.' },
    { id: '105', code: 'H13', description: 'Analisar a atuação dos movimentos sociais que contribuíram para mudanças ou rupturas em processos de disputa pelo poder.', area: 'Ciências Humanas', competence: 'Competência de área 3 - Compreender a produção e o papel histórico das instituições sociais, políticas e econômicas, associando-as aos diferentes grupos, conflitos e movimentos sociais.' },
    { id: '106', code: 'H14', description: 'Comparar diferentes pontos de vista, presentes em textos analíticos e interpretativos, sobre situação ou fatos de natureza histórico-geográfica acerca das instituições sociais, políticas e econômicas.', area: 'Ciências Humanas', competence: 'Competência de área 3 - Compreender a produção e o papel histórico das instituições sociais, políticas e econômicas, associando-as aos diferentes grupos, conflitos e movimentos sociais.' },
    { id: '107', code: 'H15', description: 'Avaliar criticamente conflitos culturais, sociais, políticos, econômicos ou ambientais ao longo da história.', area: 'Ciências Humanas', competence: 'Competência de área 3 - Compreender a produção e o papel histórico das instituições sociais, políticas e econômicas, associando-as aos diferentes grupos, conflitos e movimentos sociais.' },
    // CIÊNCIAS HUMANAS (Competência 4)
    { id: '108', code: 'H16', description: 'Identificar registros sobre o papel das técnicas e tecnologias na organização do trabalho e/ou da vida social.', area: 'Ciências Humanas', competence: 'Competência de área 4 - Entender as transformações técnicas e tecnológicas e seu impacto nos processos de produção, no desenvolvimento do conhecimento e na vida social.' },
    { id: '109', code: 'H17', description: 'Analisar fatores que explicam o impacto das novas tecnologias no processo de territorialização da produção.', area: 'Ciências Humanas', competence: 'Competência de área 4 - Entender as transformações técnicas e tecnológicas e seu impacto nos processos de produção, no desenvolvimento do conhecimento e na vida social.' },
    { id: '110', code: 'H18', description: 'Analisar diferentes processos de produção ou circulação de riquezas e suas implicações sócio-espaciais.', area: 'Ciências Humanas', competence: 'Competência de área 4 - Entender as transformações técnicas e tecnológicas e seu impacto nos processos de produção, no desenvolvimento do conhecimento e na vida social.' },
    { id: '111', code: 'H19', description: 'Reconhecer as transformações técnicas e tecnológicas que determinam as várias formas de uso e apropriação dos espaços rural e urbano.', area: 'Ciências Humanas', competence: 'Competência de área 4 - Entender as transformações técnicas e tecnológicas e seu impacto nos processos de produção, no desenvolvimento do conhecimento e na vida social.' },
    { id: '112', code: 'H20', description: 'Selecionar argumentos favoráveis ou contrários às modificações impostas pelas novas tecnologias à vida social e ao mundo do trabalho.', area: 'Ciências Humanas', competence: 'Competência de área 4 - Entender as transformações técnicas e tecnológicas e seu impacto nos processos de produção, no desenvolvimento do conhecimento e na vida social.' },
    // CIÊNCIAS HUMANAS (Competência 5)
    { id: '113', code: 'H21', description: 'Identificar o papel dos meios de comunicação na construção da vida social.', area: 'Ciências Humanas', competence: 'Competência de área 5 - Utilizar os conhecimentos históricos para compreender e valorizar os fundamentos da cidadania e da democracia, favorecendo uma atuação consciente do indivíduo na sociedade.' },
    { id: '114', code: 'H22', description: 'Analisar as lutas sociais e conquistas obtidas no que se refere às mudanças nas legislações ou nas políticas públicas.', area: 'Ciências Humanas', competence: 'Competência de área 5 - Utilizar os conhecimentos históricos para compreender e valorizar os fundamentos da cidadania e da democracia, favorecendo uma atuação consciente do indivíduo na sociedade.' },
    { id: '115', code: 'H23', description: 'Analisar a importância dos valores éticos na estruturação política das sociedades.', area: 'Ciências Humanas', competence: 'Competência de área 5 - Utilizar os conhecimentos históricos para compreender e valorizar os fundamentos da cidadania e da democracia, favorecendo uma atuação consciente do indivíduo na sociedade.' },
    { id: '116', code: 'H24', description: 'Relacionar cidadania e democracia na organização das sociedades.', area: 'Ciências Humanas', competence: 'Competência de área 5 - Utilizar os conhecimentos históricos para compreender e valorizar os fundamentos da cidadania e da democracia, favorecendo uma atuação consciente do indivíduo na sociedade.' },
    { id: '117', code: 'H25', description: 'Identificar estratégias que promovam formas de inclusão social.', area: 'Ciências Humanas', competence: 'Competência de área 5 - Utilizar os conhecimentos históricos para compreender e valorizar os fundamentos da cidadania e da democracia, favorecendo uma atuação consciente do indivíduo na sociedade.' },
    // CIÊNCIAS HUMANAS (Competência 6)
    { id: '118', code: 'H26', description: 'Identificar em fontes diversas o processo de ocupação dos meios físicos e as relações da vida humana com a paisagem.', area: 'Ciências Humanas', competence: 'Competência de área 6 - Compreender a sociedade e a natureza, reconhecendo suas interações no espaço em diferentes contextos históricos e geográficos.' },
    { id: '119', code: 'H27', description: 'Analisar de maneira crítica as interações da sociedade com o meio físico, levando em consideração aspectos históricos e(ou) geográficos.', area: 'Ciências Humanas', competence: 'Competência de área 6 - Compreender a sociedade e a natureza, reconhecendo suas interações no espaço em diferentes contextos históricos e geográficos.' },
    { id: '120', code: 'H28', description: 'Relacionar o uso das tecnologias com os impactos sócio-ambientais em diferentes contextos histórico-geográficos.', area: 'Ciências Humanas', competence: 'Competência de área 6 - Compreender a sociedade e a natureza, reconhecendo suas interações no espaço em diferentes contextos históricos e geográficos.' },
    { id: '121', code: 'H29', description: 'Reconhecer a função dos recursos naturais na produção do espaço geográfico, relacionando-os com as mudanças provocadas pelas ações humanas.', area: 'Ciências Humanas', competence: 'Competência de área 6 - Compreender a sociedade e a natureza, reconhecendo suas interações no espaço em diferentes contextos históricos e geográficos.' },
    { id: '122', code: 'H30', description: 'Avaliar as relações entre preservação e degradação da vida no planeta nas diferentes escalas.', area: 'Ciências Humanas', competence: 'Competência de área 6 - Compreender a sociedade e a natureza, reconhecendo suas interações no espaço em diferentes contextos históricos e geográficos.' },
    // LINGUAGENS (Competência 1)
    { id: '3', code: 'H1', description: 'Identificar as diferentes linguagens e seus recursos expressivos como elementos de caracterização dos sistemas de comunicação.', area: 'Linguagens', competence: 'Competência de área 1 - Aplicar as tecnologias da comunicação e da informação na escola, no trabalho e em outros contextos relevantes para sua vida.' },
    { id: '4', code: 'H2', description: 'Recorrer aos conhecimentos sobre as linguagens dos sistemas de comunicação e informação para resolver problemas sociais.', area: 'Linguagens', competence: 'Competência de área 1 - Aplicar as tecnologias da comunicação e da informação na escola, no trabalho e em outros contextos relevantes para sua vida.' },
    { id: '5', code: 'H3', description: 'Relacionar informações geradas nos sistemas de comunicação e informação, considerando a função social desses sistemas.', area: 'Linguagens', competence: 'Competência de área 1 - Aplicar as tecnologias da comunicação e da informação na escola, no trabalho e em outros contextos relevantes para sua vida.' },
    { id: '6', code: 'H4', description: 'Reconhecer posições críticas aos usos sociais que são feitos das linguagens e dos sistemas de comunicação e informação.', area: 'Linguagens', competence: 'Competência de área 1 - Aplicar as tecnologias da comunicação e da informação na escola, no trabalho e em outros contextos relevantes para sua vida.' },
    // LINGUAGENS (Competência 2)
    { id: '7', code: 'H5', description: 'Associar vocábulos e expressões de um texto em LEM ao seu tema.', area: 'Linguagens', competence: 'Competência de área 2 - Conhecer e usar língua(s) estrangeira(s) moderna(s) como instrumento de acesso a informações e a outras culturas e grupos sociais*.' },
    { id: '8', code: 'H6', description: 'Utilizar os conhecimentos da LEM e de seus mecanismos como meio de ampliar as possibilidades de acesso a informações, tecnologias e culturas.', area: 'Linguagens', competence: 'Competência de área 2 - Conhecer e usar língua(s) estrangeira(s) moderna(s) como instrumento de acesso a informações e a outras culturas e grupos sociais*.' },
    { id: '9', code: 'H7', description: 'Relacionar um texto em LEM, as estruturas linguísticas, sua função e seu uso social.', area: 'Linguagens', competence: 'Competência de área 2 - Conhecer e usar língua(s) estrangeira(s) moderna(s) como instrumento de acesso a informações e a outras culturas e grupos sociais*.' },
    { id: '10', code: 'H8', description: 'Reconhecer a importância da produção cultural em LEM como representação da diversidade cultural e linguística.', area: 'Linguagens', competence: 'Competência de área 2 - Conhecer e usar língua(s) estrangeira(s) moderna(s) como instrumento de acesso a informações e a outras culturas e grupos sociais*.' },
    // LINGUAGENS (Competência 3)
    { id: '11', code: 'H9', description: 'Reconhecer as manifestações corporais de movimento como originárias de necessidades cotidianas de um grupo social.', area: 'Linguagens', competence: 'Competência de área 3 - Compreender e usar a linguagem corporal como relevante para a própria vida, integradora social e formadora da identidade.' },
    { id: '12', code: 'H10', description: 'Reconhecer a necessidade de transformação de hábitos corporais em função das necessidades cinestésicas.', area: 'Linguagens', competence: 'Competência de área 3 - Compreender e usar a linguagem corporal como relevante para a própria vida, integradora social e formadora da identidade.' },
    { id: '13', code: 'H11', description: 'Reconhecer a linguagem corporal como meio de interação social, considerando os limites de desempenho e as alternativas de adaptação para diferentes indivíduos.', area: 'Linguagens', competence: 'Competência de área 3 - Compreender e usar a linguagem corporal como relevante para a própria vida, integradora social e formadora da identidade.' },
    // LINGUAGENS (Competência 4)
    { id: '14', code: 'H12', description: 'Reconhecer diferentes funções da arte, do trabalho da produção dos artistas em seus meios culturais.', area: 'Linguagens', competence: 'Competência de área 4 - Compreender a arte como saber cultural e estético gerador de significação e integrador da organização do mundo e da própria identidade.' },
    { id: '15', code: 'H13', description: 'Analisar as diversas produções artísticas como meio de explicar diferentes culturas, padrões de beleza e preconceitos.', area: 'Linguagens', competence: 'Competência de área 4 - Compreender a arte como saber cultural e estético gerador de significação e integrador da organização do mundo e da própria identidade.' },
    { id: '16', code: 'H14', description: 'Reconhecer o valor da diversidade artística e das inter-relações de elementos que se apresentam nas manifestações de vários grupos sociais e étnicos.', area: 'Linguagens', competence: 'Competência de área 4 - Compreender a arte como saber cultural e estético gerador de significação e integrador da organização do mundo e da própria identidade.' },
    // LINGUAGENS (Competência 5)
    { id: '17', code: 'H15', description: 'Estabelecer relações entre o texto literário e o momento de sua produção, situando aspectos do contexto histórico, social e político.', area: 'Linguagens', competence: 'Competência de área 5 - Analisar, interpretar e aplicar recursos expressivos das linguagens, relacionando textos com seus contextos, mediante a natureza, função, organização, estrutura das manifestações, de acordo com as condições de produção e recepção.' },
    { id: '18', code: 'H16', description: 'Relacionar informações sobre concepções artísticas e procedimentos de construção do texto literário.', area: 'Linguagens', competence: 'Competência de área 5 - Analisar, interpretar e aplicar recursos expressivos das linguagens, relacionando textos com seus contextos, mediante a natureza, função, organização, estrutura das manifestações, de acordo com as condições de produção e recepção.' },
    { id: '19', code: 'H17', description: 'Reconhecer a presença de valores sociais e humanos atualizáveis e permanentes no patrimônio literário nacional.', area: 'Linguagens', competence: 'Competência de área 5 - Analisar, interpretar e aplicar recursos expressivos das linguagens, relacionando textos com seus contextos, mediante a natureza, função, organização, estrutura das manifestações, de acordo com as condições de produção e recepção.' },
    // LINGUAGENS (Competência 6)
    { id: '20', code: 'H18', description: 'Identificar os elementos que concorrem para a progressão temática e para a organização e estruturação de textos de diferentes gêneros e tipos.', area: 'Linguagens', competence: 'Competência de área 6 - Compreender e usar os sistemas simbólicos das diferentes linguagens como meios de organização cognitiva da realidade pela constituição de significados, expressão, comunicação e informação.' },
    { id: '21', code: 'H19', description: 'Analisar a função da linguagem predominante nos textos em situações específicas de interlocução.', area: 'Linguagens', competence: 'Competência de área 6 - Compreender e usar os sistemas simbólicos das diferentes linguagens como meios de organização cognitiva da realidade pela constituição de significados, expressão, comunicação e informação.' },
    { id: '22', code: 'H20', description: 'Reconhecer a importância do patrimônio linguístico para a preservação da memória e da identidade nacional.', area: 'Linguagens', competence: 'Competência de área 6 - Compreender e usar os sistemas simbólicos das diferentes linguagens como meios de organização cognitiva da realidade pela constituição de significados, expressão, comunicação e informação.' },
    // LINGUAGENS (Competência 7)
    { id: '23', code: 'H21', description: 'Reconhecer em textos de diferentes gêneros, recursos verbais e não-verbais utilizados com a finalidade de criar e mudar comportamentos e hábitos.', area: 'Linguagens', competence: 'Competência de área 7 - Confrontar opiniões e pontos de vista sobre as diferentes linguagens e suas manifestações específicas.' },
    { id: '24', code: 'H22', description: 'Relacionar, em diferentes textos, opiniões, temas, assuntos e recursos linguísticos.', area: 'Linguagens', competence: 'Competência de área 7 - Confrontar opiniões e pontos de vista sobre as diferentes linguagens e suas manifestações específicas.' },
    { id: '25', code: 'H23', description: 'Inferir em um texto quais são os objetivos de seu produtor e quem é seu público alvo, pela análise dos procedimentos argumentativos utilizados.', area: 'Linguagens', competence: 'Competência de área 7 - Confrontar opiniões e pontos de vista sobre as diferentes linguagens e suas manifestações específicas.' },
    { id: '26', code: 'H24', description: 'Reconhecer no texto estratégias argumentativas empregadas para o convencimento do público, tais como a intimidação, sedução, comoção, chantagem, entre outras.', area: 'Linguagens', competence: 'Competência de área 7 - Confrontar opiniões e pontos de vista sobre as diferentes linguagens e suas manifestações específicas.' },
    // LINGUAGENS (Competência 8)
    { id: '27', code: 'H25', description: 'Identificar, em textos de diferentes gêneros, as marcas linguísticas que singularizam as variedades linguísticas sociais, regionais e de registro.', area: 'Linguagens', competence: 'Competência de área 8 - Compreender e usar a língua portuguesa como língua materna, geradora de significação e integradora da organização do mundo e da própria identidade.' },
    { id: '28', code: 'H26', description: 'Relacionar as variedades linguísticas a situações específicas de uso social.', area: 'Linguagens', competence: 'Competência de área 8 - Compreender e usar a língua portuguesa como língua materna, geradora de significação e integradora da organização do mundo e da própria identidade.' },
    { id: '29', code: 'H27', description: 'Reconhecer os usos da norma padrão da língua portuguesa nas diferentes situações de comunicação.', area: 'Linguagens', competence: 'Competência de área 8 - Compreender e usar a língua portuguesa como língua materna, geradora de significação e integradora da organização do mundo e da própria identidade.' },
    // LINGUAGENS (Competência 9)
    { id: '30', code: 'H28', description: 'Reconhecer a função e o impacto social das diferentes tecnologias da comunicação e informação.', area: 'Linguagens', competence: 'Competência de área 9 - Entender os princípios, a natureza, a função e o impacto das tecnologias da comunicação e da informação na sua vida pessoal e social, no desenvolvimento do conhecimento, associando-o aos conhecimentos científicos, às linguagens que lhes dão suporte, às demais tecnologias, aos processos de produção e aos problemas que se propõem solucionar.' },
    { id: '31', code: 'H29', description: 'Identificar pela análise de suas linguagens, as tecnologias da comunicação e informação.', area: 'Linguagens', competence: 'Competência de área 9 - Entender os princípios, a natureza, a função e o impacto das tecnologias da comunicação e da informação na sua vida pessoal e social, no desenvolvimento do conhecimento, associando-o aos conhecimentos científicos, às linguagens que lhes dão suporte, às demais tecnologias, aos processos de produção e aos problemas que se propõem solucionar.' },
    { id: '32', code: 'H30', description: 'Relacionar as tecnologias de comunicação e informação ao desenvolvimento das sociedades e ao conhecimento que elas produzem.', area: 'Linguagens', competence: 'Competência de área 9 - Entender os princípios, a natureza, a função e o impacto das tecnologias da comunicação e da informação na sua vida pessoal e social, no desenvolvimento do conhecimento, associando-o aos conhecimentos científicos, às linguagens que lhes dão suporte, às demais tecnologias, aos processos de produção e aos problemas que se propõem solucionar.' },
  ];

  const [skills, setSkills] = useState<Skill[]>(MOCK_SKILLS);

  const [logs, setLogs] = useState<ActivityLog[]>(() => {
    const saved = localStorage.getItem('simulados_activity_logs');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse logs", e);
      }
    }
    return [
      {
        id: 'mock-1',
        action: 'Simulado Publicado',
        target: 'Escola Teste CV',
        timestamp: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
        type: 'success'
      },
      {
        id: 'mock-2',
        action: 'Login Realizado',
        target: 'Colaborador CV',
        timestamp: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
        type: 'info'
      }
    ];
  });

  // Persist logs
  useEffect(() => {
    localStorage.setItem('simulados_activity_logs', JSON.stringify(logs));
  }, [logs]);

  const addLog = (action: string, type: ActivityLog['type'] = 'info') => {
    const newLog: ActivityLog = {
      id: Math.random().toString(36).substr(2, 9),
      action,
      target: userRole === 'admin' ? 'Admin' : currentUser?.name || 'Sistema',
      timestamp: new Date().toISOString(),
      type
    };
    setLogs(prev => [newLog, ...prev].slice(0, 50));
  };

  // --- ACTIONS ---

  // School Handlers
  const handleAddSchool = (data: any) => {
    const expirationDate = new Date();
    expirationDate.setDate(expirationDate.getDate() + data.days);

    let collabId = undefined;
    if (userRole === 'colab' && currentUser) {
      collabId = currentUser.id;
    }

    const newSchool: School = {
      id: Math.random().toString(36).substr(2, 9),
      name: data.name,
      login: data.login,
      password: data.password,
      studentCount: 0,
      maxStudents: data.maxStudents,
      expirationDate: expirationDate.toISOString(),
      daysRemaining: data.days,
      status: 'active',
      createdAt: new Date().toISOString(),
      collaboratorId: collabId
    };

    setSchools([...schools, newSchool]);
    addLog(`Nova escola criada: ${newSchool.name}`, 'success');
  };

  const handleEditSchool = (id: string, data: any) => {
    setSchools(schools.map(s => {
      if (s.id === id) {
        const daysToAdd = parseInt(data.days) || 0;
        const newDaysRemaining = s.daysRemaining + daysToAdd;

        const expirationDate = new Date();
        expirationDate.setDate(expirationDate.getDate() + newDaysRemaining);

        const newMaxStudents = userRole === 'admin' ? (data.maxStudents || s.maxStudents) : s.maxStudents;

        const updated = {
          ...s,
          name: data.name || s.name,
          login: data.login || s.login,
          password: data.password || s.password,
          logo: data.logo !== undefined ? data.logo : s.logo,
          maxStudents: newMaxStudents,
          daysRemaining: newDaysRemaining,
          expirationDate: expirationDate.toISOString()
        };

        if (currentUser && currentUser.id === id && userRole === 'school') {
          setCurrentUser(updated);
        }

        return updated;
      }
      return s;
    }));
    addLog(`Escola editada: ${data.name || 'Perfil'}`, 'info');
  };

  const handleDeleteSchool = (id: string) => {
    const school = schools.find(s => s.id === id);
    setSchools(schools.filter(s => s.id !== id));
    addLog(`Escola excluída: ${school?.name}`, 'danger');
  };

  const handleToggleSchoolStatus = (id: string) => {
    setSchools(schools.map(s => {
      if (s.id === id) {
        const newStatus = s.status === 'active' ? 'blocked' : 'active';
        return { ...s, status: newStatus };
      }
      return s;
    }));
  };

  // Student & Class Logic
  const generateStudentCode = () => {
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const numbers = "0123456789";
    let code = "";
    for (let i = 0; i < 3; i++) code += letters.charAt(Math.floor(Math.random() * letters.length));
    for (let i = 0; i < 4; i++) code += numbers.charAt(Math.floor(Math.random() * numbers.length));
    return code;
  };

  const handleAddClass = (data: Omit<Class, 'id' | 'studentCount'>) => {
    const newClass: Class = {
      id: Math.random().toString(36).substr(2, 9),
      ...data,
      studentCount: 0
    };
    setClasses(prev => [...prev, newClass]);
    addLog(`Nova turma criada: ${newClass.name}`, 'success');
  };

  const handleEditClass = (id: string, data: Partial<Class>) => {
    setClasses(classes.map(c => c.id === id ? { ...c, ...data } : c));
    addLog(`Turma editada: ${data.name}`, 'info');
  };

  const handleDeleteClass = (id: string) => {
    setClasses(classes.filter(c => c.id !== id));
    // Optionally remove students or unassign them
  };

  const handleAddStudent = (data: Omit<Student, 'id' | 'code' | 'createdAt'>) => {
    const newStudent: Student = {
      id: Math.random().toString(36).substr(2, 9),
      code: generateStudentCode(),
      createdAt: new Date().toISOString(),
      ...data
    };
    setStudents(prev => [...prev, newStudent]);

    // Update class count
    setClasses(prev => prev.map(c => c.id === data.classId ? { ...c, studentCount: c.studentCount + 1 } : c));

    // Update school count
    setSchools(prev => prev.map(s => s.id === data.schoolId ? { ...s, studentCount: s.studentCount + 1 } : s));

    addLog(`Aluno matriculado: ${newStudent.name} (${newStudent.code})`, 'success');
  };

  const handleEditStudent = (id: string, data: Partial<Student>) => {
    let oldClassId = '';
    const student = students.find(s => s.id === id);
    if (student) oldClassId = student.classId;

    setStudents(students.map(s => s.id === id ? { ...s, ...data } : s));

    // Handle class count updates if class changed
    if (data.classId && oldClassId && data.classId !== oldClassId) {
      setClasses(classes.map(c => {
        if (c.id === oldClassId) return { ...c, studentCount: c.studentCount - 1 };
        if (c.id === data.classId) return { ...c, studentCount: c.studentCount + 1 };
        return c;
      }));
    }
    addLog(`Aluno editado: ${data.name || 'Nome atualizado'}`, 'info');
  };

  const handleDeleteStudent = (id: string) => {
    const student = students.find(s => s.id === id);
    if (student) {
      setStudents(students.filter(s => s.id !== id));
      setClasses(classes.map(c => c.id === student.classId ? { ...c, studentCount: c.studentCount - 1 } : c));
      setSchools(schools.map(s => s.id === student.schoolId ? { ...s, studentCount: s.studentCount - 1 } : s));
    }
  };

  // Exam Logic
  const handleAddExam = (data: Omit<Exam, 'id'>) => {
    const newExam: Exam = {
      id: Math.random().toString(36).substr(2, 9),
      ...data
    };
    setExams(prev => [...prev, newExam]);
    addLog(`Novo simulado publicado: ${newExam.title}`, 'success');
  };

  const handleEditExam = (id: string, data: Partial<Exam>) => {
    setExams(exams.map(e => e.id === id ? { ...e, ...data } : e));
    if (data.status) {
      addLog(`Status do simulado alterado: ${data.status}`, 'info');
    }
  };

  const handleDeleteExam = (id: string) => {
    setExams(exams.filter(e => e.id !== id));
  };


  // Collaborator Handlers (Admin Only usually)
  const handleAddCollaborator = (data: any) => {
    const newCollab: Collaborator = {
      id: Math.random().toString(36).substr(2, 9),
      name: data.name,
      login: data.login,
      password: data.password,
      status: 'active',
      createdAt: new Date().toISOString()
    };
    setCollaborators([...collaborators, newCollab]);
    addLog(`Novo colaborador: ${newCollab.name}`, 'success');
  };

  const handleEditCollaborator = (id: string, data: any) => {
    setCollaborators(collaborators.map(c => {
      if (c.id === id) {
        return {
          ...c,
          name: data.name,
          login: data.login,
          password: data.password || c.password
        };
      }
      return c;
    }));
    addLog(`Colaborador editado: ${data.name}`, 'info');
  };

  const handleDeleteCollaborator = (id: string) => {
    const colab = collaborators.find(c => c.id === id);
    setCollaborators(collaborators.filter(c => c.id !== id));
    addLog(`Colaborador excluído: ${colab?.name}`, 'danger');
  };

  const handleToggleCollaboratorStatus = (id: string) => {
    setCollaborators(collaborators.map(c => {
      if (c.id === id) {
        return { ...c, status: c.status === 'active' ? 'blocked' : 'active' };
      }
      return c;
    }));
  };

  // Content Handlers
  const handleAddSubject = (data: Omit<Subject, 'id'>) => {
    setSubjects([...subjects, { ...data, id: Math.random().toString(36).substr(2, 9) }]);
    addLog(`Novo assunto: ${data.name}`, 'success');
  };
  const handleEditSubject = (id: string, data: Omit<Subject, 'id'>) => {
    setSubjects(subjects.map(s => s.id === id ? { ...s, ...data } : s));
  };
  const handleDeleteSubject = (id: string) => {
    setSubjects(subjects.filter(s => s.id !== id));
  };

  const handleAddSkill = (data: Omit<Skill, 'id'>) => {
    setSkills([...skills, { ...data, id: Math.random().toString(36).substr(2, 9) }]);
    addLog(`Nova habilidade: ${data.code}`, 'success');
  };
  const handleEditSkill = (id: string, data: Omit<Skill, 'id'>) => {
    setSkills(skills.map(s => s.id === id ? { ...s, ...data } : s));
  };
  const handleDeleteSkill = (id: string) => {
    setSkills(skills.filter(s => s.id !== id));
  };

  // Auth Handlers
  const handleLoginSuccess = (role: 'admin' | 'colab' | 'school' | 'student', userData?: Collaborator | School | Student) => {
    setIsAuthenticated(true);
    setUserRole(role);
    if (userData) {
      setCurrentUser(userData);
      if (role === 'student' && localStorage.getItem('scannedExamId')) {
        setSelectedStudentCourse(userData as Student);
      }
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setUserRole(null);
    setCurrentUser(null);
    setSelectedStudentCourse(null);
    setViewingEvolution(null);
    setViewingPlanner(null);
    setLogs([]);
  };

  const [showLanding, setShowLanding] = useState(true);

  if (!isAuthenticated) {
    if (showLanding) {
      return <LandingPage onEnterApp={() => setShowLanding(false)} />;
    }
    return (
      <LoginPage
        onLoginSuccess={handleLoginSuccess}
        collaborators={collaborators}
        schools={schools}
        students={students}
        classes={classes}
        onBack={() => setShowLanding(true)}
      />
    );
  }

  if (userRole === 'student' && currentUser) {
    // Find all student records for this user (by CPF or Code)
    const currentStudent = currentUser as Student;
    const myStudents = students.filter(s =>
      (currentStudent.cpf && s.cpf === currentStudent.cpf) ||
      (s.code === currentStudent.code)
    );

    if (viewingPlanner) {
      const plannerSchool = schools.find(s => s.id === viewingPlanner.schoolId);
      const plannerCls = classes.find(c => c.id === viewingPlanner.classId);
      if (plannerSchool && plannerCls) {
        return (
          <StudyPlannerBoard
            student={viewingPlanner}
            school={plannerSchool}
            cls={plannerCls}
            exams={exams}
            submissions={examSubmissions}
            subjects={subjects}
            skills={skills}
            onBack={() => setViewingPlanner(null)}
          />
        );
      }
    }

    if (viewingEvolution) {
      return (
        <StudentEvolutionDashboard
          student={viewingEvolution}
          exams={exams}
          submissions={examSubmissions}
          subjects={subjects}
          skills={skills}
          onBack={() => setViewingEvolution(null)}
        />
      );
    }

    if (selectedStudentCourse) {
      const school = schools.find(s => s.id === selectedStudentCourse.schoolId);
      const cls = classes.find(c => c.id === selectedStudentCourse.classId);

      if (!school || !cls) return <div>Erro ao carregar curso.</div>;

      return (
        <StudentCourseView
          student={selectedStudentCourse}
          school={school}
          cls={cls}
          exams={exams}
          submissions={examSubmissions}
          subjects={subjects}
          skills={skills}
          onBack={() => setSelectedStudentCourse(null)}
          onTakeExam={async (examId, answers, startedAt, totalTimeSeconds) => {
            const newSubmission: ExamSubmission = {
              id: Math.random().toString(36).substr(2, 9),
              examId,
              studentId: selectedStudentCourse.id,
              answers,
              submittedAt: new Date().toISOString(),
              startedAt,
              totalTimeSeconds
            };
            // Optimistic local update
            const updated = [...examSubmissions, newSubmission];
            setExamSubmissions(updated);
            // Persist to Supabase so the professor's device sees it
            await dbSet('app_submissions', updated);
            // Update exam delivery count
            setExams(exams.map(e => e.id === examId ? { ...e, deliveryCount: (e.deliveryCount || 0) + 1 } : e));
            addLog(`Aluno ${selectedStudentCourse.name} entregou o simulado ${exams.find(e => e.id === examId)?.title}`, 'success');
          }}
        />
      );
    }

    return (
      <StudentDashboard
        students={myStudents}
        schools={schools}
        classes={classes}
        exams={exams}
        submissions={examSubmissions}
        subjects={subjects}
        skills={skills}
        onSelectCourse={setSelectedStudentCourse}
        onViewEvolution={setViewingEvolution}
        onViewPlanner={setViewingPlanner}
        onLogout={handleLogout}
      />
    );
  }

  if (userRole === 'school' && currentUser) {
    return (
      <SchoolPanel
        school={currentUser as School}
        classes={classes.filter(c => c.schoolId === currentUser.id)}
        students={students.filter(s => s.schoolId === currentUser.id)}
        exams={exams.filter(e => e.schoolId === currentUser.id)}
        examSubmissions={examSubmissions.filter(s => {
          // Filter submissions relevant to this school's exams
          const exam = exams.find(e => e.id === s.examId);
          return exam && exam.schoolId === currentUser.id;
        })}
        subjects={subjects}
        skills={skills}
        onLogout={handleLogout}
        onAddClass={handleAddClass}
        onEditClass={handleEditClass}
        onDeleteClass={handleDeleteClass}
        onAddStudent={handleAddStudent}
        onEditStudent={handleEditStudent}
        onDeleteStudent={handleDeleteStudent}
        onAddExam={handleAddExam}
        onEditExam={handleEditExam}
        onDeleteExam={handleDeleteExam}
        onEditSchool={handleEditSchool}
      />
    )
  }

  if (userRole === 'colab' && currentUser) {
    return (
      <ColabPanel
        currentUser={currentUser as Collaborator}
        schools={schools}
        onAddSchool={handleAddSchool}
        onEditSchool={handleEditSchool}
        onToggleSchoolStatus={handleToggleSchoolStatus}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <AdminPanel
      onLogout={handleLogout}
      schools={schools}
      collaborators={collaborators}
      logs={logs}
      onAddSchool={handleAddSchool}
      onEditSchool={handleEditSchool}
      onDeleteSchool={handleDeleteSchool}
      onToggleSchoolStatus={handleToggleSchoolStatus}
      onAddCollaborator={handleAddCollaborator}
      onEditCollaborator={handleEditCollaborator}
      onDeleteCollaborator={handleDeleteCollaborator}
      onToggleCollaboratorStatus={handleToggleCollaboratorStatus}
      // Content Props
      subjects={subjects}
      skills={skills}
      onAddSubject={handleAddSubject}
      onEditSubject={handleEditSubject}
      onDeleteSubject={handleDeleteSubject}
      onAddSkill={handleAddSkill}
      onEditSkill={handleEditSkill}
      onDeleteSkill={handleDeleteSkill}
    />
  );
};

export default App;