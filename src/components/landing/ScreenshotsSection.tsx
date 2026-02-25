import React, { useState } from 'react';
import { MockDashboard } from './interactive/MockDashboard';
import { MockExamCreation } from './interactive/MockExamCreation';
import { MockAnswerKey } from './interactive/MockAnswerKey';
import { MockSubjectTriage } from './interactive/MockSubjectTriage';
import { MockStudentManagement } from './interactive/MockStudentManagement';

const screenshots = [
    {
        title: 'Painel da Escola',
        description: 'Gestão completa com métricas de simulados, alunos e turmas. Visão macro e instantânea.',
        component: MockDashboard,
    },
    {
        title: 'Criação de Simulado',
        description: 'Flexibilidade total. Escolha entre simulados ENEM, CESUPA ou Livres, definindo cadernos e disciplinas.',
        component: MockExamCreation,
    },
    {
        title: 'Gabarito Oficial',
        description: 'Interface intuitiva para lançamento rápido de gabaritos e gerenciamento de banco de questões.',
        component: MockAnswerKey,
    },
    {
        title: 'Triagem de Assuntos',
        description: 'Vincule as habilidades da BNCC e assuntos detalhados a cada questão com precisão cirúrgica.',
        component: MockSubjectTriage,
    },
    {
        title: 'Gestão de Alunos',
        description: 'Listagem inteligente de alunos, controle de turmas, com pesquisa ágil de matrículas.',
        component: MockStudentManagement,
    },
];

const ScreenshotsSection = () => {
    const [activeIndex, setActiveIndex] = useState(0);

    return (
        <section className="py-24 relative z-10 bg-black/40 border-y border-white/5">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center max-w-3xl mx-auto mb-16">
                    <h2 className="text-3xl md:text-5xl font-bold tracking-tight text-white mb-6">
                        Uma imersão visual <span className="text-purple-400">Poderosa</span>
                    </h2>
                    <p className="text-gray-400 text-lg">
                        Sua instituição de ensino conta com uma plataforma moderna. Experimente a interface abaixo.
                    </p>
                </div>

                <div className="flex flex-col lg:flex-row gap-12 items-center">
                    {/* Controls */}
                    <div className="w-full lg:w-1/3 flex flex-col gap-4">
                        {screenshots.map((shot, idx) => (
                            <button
                                key={idx}
                                onClick={() => setActiveIndex(idx)}
                                className={`text-left p-6 rounded-2xl transition-all duration-300 border ${activeIndex === idx
                                    ? 'bg-indigo-600/10 border-indigo-500/30 shadow-[0_0_20px_rgba(79,70,229,0.1)]'
                                    : 'bg-white/5 border-transparent hover:bg-white/10'
                                    }`}
                            >
                                <h4 className={`text-lg font-bold mb-2 transition-colors duration-300 ${activeIndex === idx ? 'text-indigo-300' : 'text-white'}`}>
                                    {shot.title}
                                </h4>
                                <p className={`text-sm transition-colors duration-300 ${activeIndex === idx ? 'text-indigo-200/70' : 'text-gray-500'}`}>
                                    {shot.description}
                                </p>
                            </button>
                        ))}
                    </div>

                    {/* Interactive Showcase Display */}
                    <div className="w-full lg:w-2/3 h-[500px]">
                        <div className="relative w-full h-full rounded-2xl overflow-hidden border border-white/10 shadow-2xl bg-white flex items-center justify-center p-2 group transition-all duration-500 hover:border-indigo-500/30">
                            <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/5 to-purple-500/5 opacity-50 group-hover:opacity-100 transition-opacity duration-500" />

                            <div className="relative z-10 w-full h-full rounded-xl overflow-hidden bg-gray-50 border border-gray-100 flex items-center justify-center shadow-inner">
                                {React.createElement(screenshots[activeIndex].component, { key: activeIndex })}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default ScreenshotsSection;
