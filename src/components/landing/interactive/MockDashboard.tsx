import React, { useState, useEffect } from 'react';
import { Users, FileText, CheckCircle, TrendingUp } from 'lucide-react';

export const MockDashboard = () => {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    const stats = [
        { label: 'Alunos', value: '1.240', icon: Users, color: 'text-indigo-400', bg: 'bg-indigo-500/10' },
        { label: 'Simulados', value: '45', icon: FileText, color: 'text-purple-400', bg: 'bg-purple-500/10' },
        { label: 'Aprovados Ref.', value: '89%', icon: CheckCircle, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
        { label: 'Evolução', value: '+12%', icon: TrendingUp, color: 'text-blue-400', bg: 'bg-blue-500/10' },
    ];

    return (
        <div className="w-full h-full bg-white text-gray-900 p-6 rounded-xl flex flex-col font-sans select-none overflow-hidden relative">
            <div className="flex justify-between items-center border-b border-gray-100 pb-4 mb-6">
                <div>
                    <h3 className="text-xl font-bold">Dashboard Escolar</h3>
                    <p className="text-sm text-gray-500">Visão Geral 2026</p>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
                {stats.map((stat, i) => {
                    const Icon = stat.icon;
                    return (
                        <div
                            key={i}
                            className={`p-4 rounded-xl border border-gray-100 bg-gray-50 flex items-center gap-4 transform transition-all duration-700 ease-out ${mounted ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}
                            style={{ transitionDelay: `${i * 100}ms` }}
                        >
                            <div className={`p-3 rounded-lg ${stat.bg} ${stat.color}`}>
                                <Icon className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-sm text-gray-500">{stat.label}</p>
                                <p className="text-xl font-bold">{stat.value}</p>
                            </div>
                        </div>
                    )
                })}
            </div>

            <div className="flex-1 border border-gray-100 bg-white shadow-sm rounded-xl p-4 flex flex-col">
                <h4 className="text-sm font-semibold mb-4 text-gray-600">Desempenho Médio (TRI)</h4>
                <div className="flex-1 flex items-end justify-between gap-2 pt-4">
                    {[450, 520, 680, 610, 750, 820].map((h, i) => (
                        <div key={i} className="w-full bg-gray-100 rounded-t-sm relative group">
                            <div
                                className="absolute bottom-0 w-full bg-gradient-to-t from-indigo-500/50 to-purple-500/80 rounded-t-sm transition-all duration-1000 ease-out"
                                style={{ height: mounted ? `${(h / 1000) * 100}%` : '0%' }}
                            >
                                {/* Tooltip on hover */}
                                <div className="opacity-0 group-hover:opacity-100 absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-xs py-1 px-2 rounded transition-opacity pointer-events-none shadow-md">
                                    {h}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};
