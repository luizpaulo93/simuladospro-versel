import React from 'react';
import { Target, BarChart3, LineChart, CheckCircle2, FileText, PlayCircle } from 'lucide-react';

const features = [
    {
        title: 'Nota TRI Automática',
        description: 'Relatórios calculados com a mesma métrica do ENEM (Teoria da Resposta ao Item), oferecendo previsões reais de nota.',
        icon: Target,
    },
    {
        title: 'Coerência Pedagógica',
        description: 'Análise aprofundada do padrão de acertos e erros, identificando chutes e alertando para a necessidade de refazer conteúdos básicos.',
        icon: LineChart,
    },
    {
        title: 'Assuntos por Questão',
        description: 'Desdobramento detalhado do que cada questão cobra, permitindo que o aluno construa um plano de estudos super direcionado.',
        icon: FileText,
    },
    {
        title: 'Relatório de Erros Analítico',
        description: 'Mostra não apenas onde o aluno errou, mas por que errou. Entenda as deficiências reais da sua turma.',
        icon: CheckCircle2,
    },
    {
        title: 'Múltiplos Formatos de Prova',
        description: 'Suporte completo para simulações no estilo ENEM, estilo CESUPA e também a funcionalidade de Simulado Livre.',
        icon: PlayCircle,
    },
    {
        title: 'Estatísticas por Questão (ENEM)',
        description: 'As mesmas estatísticas avançadas utilizadas pelas grandes bancas para mensurar nível de dificuldade e discriminação de cada item.',
        icon: BarChart3,
    },
];

const FeaturesSection = () => {
    return (
        <section id="features" className="py-24 relative z-10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center max-w-3xl mx-auto mb-16">
                    <h2 className="text-3xl md:text-5xl font-bold tracking-tight mb-6 text-white">
                        Tudo que o aluno precisa para <span className="text-indigo-400">gabaritar</span>
                    </h2>
                    <p className="text-xl text-gray-400">
                        Aumente a percepção de valor da sua escola entregando diagnósticos educacionais de alto nível com um design que encanta.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {features.map((feature, index) => {
                        const Icon = feature.icon;
                        return (
                            <div
                                key={index}
                                className="relative group bg-white/5 border border-white/10 p-8 rounded-3xl hover:bg-white/10 transition-all duration-300 backdrop-blur-sm"
                            >
                                <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 to-purple-500/5 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity" />
                                <div className="relative z-10">
                                    <div className="w-14 h-14 bg-indigo-500/20 rounded-2xl flex items-center justify-center mb-6 text-indigo-400 group-hover:scale-110 transition-transform duration-300">
                                        <Icon className="w-7 h-7" />
                                    </div>
                                    <h3 className="text-xl font-bold text-white mb-3">{feature.title}</h3>
                                    <p className="text-gray-400 leading-relaxed text-sm">
                                        {feature.description}
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
};

export default FeaturesSection;
