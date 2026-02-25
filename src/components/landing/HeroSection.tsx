import React from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';

interface HeroSectionProps {
    onEnterApp: () => void;
}

const HeroSection: React.FC<HeroSectionProps> = ({ onEnterApp }) => {
    return (
        <div className="relative pt-6 pb-20 lg:pt-10 lg:pb-32 overflow-hidden flex-shrink-0">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
                <div
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-sm text-indigo-300 font-medium mb-8 backdrop-blur-md animate-fade-in"
                    style={{ animationDelay: '100ms', animationFillMode: 'both' }}
                >
                    <Sparkles className="w-4 h-4" />
                    <span>A plataforma definitiva para correção de simulados</span>
                </div>

                <h1
                    className="text-5xl md:text-7xl font-extrabold tracking-tight mb-8 animate-fade-in"
                    style={{ animationDelay: '300ms', animationFillMode: 'both' }}
                >
                    <span className="block text-white">Eleve os resultados da</span>
                    <span className="block text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 mt-2">
                        sua escola ao máximo.
                    </span>
                </h1>

                <p
                    className="mt-4 max-w-2xl mx-auto text-xl text-gray-400 mb-10 leading-relaxed animate-fade-in"
                    style={{ animationDelay: '500ms', animationFillMode: 'both' }}
                >
                    Ofereça aos seus alunos relatórios detalhados com nota TRI, coerência pedagógica e análise de erros. A tecnologia que faltava para impulsionar a aprovação nas melhores universidades.
                </p>

                <div
                    className="flex flex-col sm:flex-row gap-4 justify-center items-center animate-fade-in"
                    style={{ animationDelay: '700ms', animationFillMode: 'both' }}
                >
                    <button
                        onClick={onEnterApp}
                        className="group relative inline-flex items-center justify-center gap-2 px-8 py-4 text-base font-bold text-white bg-indigo-600 rounded-xl hover:bg-indigo-500 transition-all duration-300 w-full sm:w-auto overflow-hidden hover:scale-105 active:scale-95 shadow-[0_0_20px_rgba(79,70,229,0.3)] hover:shadow-[0_0_30px_rgba(79,70,229,0.5)]"
                    >
                        <div className="absolute inset-0 bg-gradient-to-r from-indigo-600 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300 ease-in-out" />
                        <span className="relative z-10">Acessar Plataforma</span>
                        <ArrowRight className="w-5 h-5 relative z-10 group-hover:translate-x-1 transition-transform" />
                    </button>

                    <button
                        onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
                        className="px-8 py-4 text-base font-medium text-gray-300 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 hover:text-white transition-all duration-300 w-full sm:w-auto backdrop-blur-md hover:scale-105 active:scale-95"
                    >
                        Conhecer Funcionalidades
                    </button>
                </div>
            </div>
        </div>
    );
};

export default HeroSection;
