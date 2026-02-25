import React, { useState } from 'react';
import { Network, Search, Filter } from 'lucide-react';

export const MockSubjectTriage = () => {
    const [filter, setFilter] = useState('Todas');
    const [search, setSearch] = useState('');

    const questions = [
        { num: 1, area: 'Matemática', subject: 'Geometria Plana', bnc: 'EM13MAT307' },
        { num: 2, area: 'Matemática', subject: 'Função do 1º Grau', bnc: 'EM13MAT101' },
        { num: 3, area: 'Linguagens', subject: 'Interpretação Textual', bnc: 'EM13LP01' },
        { num: 4, area: 'Ciências da Natureza', subject: 'Cinemática', bnc: 'EM13CNT101' },
        { num: 5, area: 'Ciências Humanas', subject: 'História do Brasil', bnc: 'EM13CHS201' },
    ];

    const filtered = questions.filter(q =>
        (filter === 'Todas' || q.area === filter) &&
        q.subject.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="w-full h-full bg-white text-gray-900 p-6 rounded-xl flex flex-col font-sans select-none overflow-hidden relative">
            <div className="flex justify-between items-center border-b border-gray-100 pb-4 mb-4">
                <div>
                    <h3 className="text-xl font-bold flex items-center gap-2">
                        <Network className="w-5 h-5 text-pink-500" />
                        Triagem de Assuntos
                    </h3>
                    <p className="text-sm text-gray-500">Vinculação BNCC</p>
                </div>
            </div>

            <div className="flex gap-4 mb-6">
                <div className="relative flex-1">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Buscar assunto..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        className="w-full bg-white border border-gray-200 rounded-lg pl-10 pr-4 py-2 text-sm text-gray-900 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 shadow-sm transition-colors"
                    />
                </div>
                <div className="relative">
                    <Filter className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <select
                        value={filter}
                        onChange={e => setFilter(e.target.value)}
                        className="bg-white border border-gray-200 rounded-lg pl-10 pr-8 py-2 text-sm text-gray-900 outline-none appearance-none cursor-pointer focus:border-primary focus:ring-2 focus:ring-primary/20 shadow-sm"
                    >
                        <option value="Todas">Todas as Áreas</option>
                        <option value="Matemática">Matemática</option>
                        <option value="Linguagens">Linguagens</option>
                    </select>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto pr-2 space-y-3">
                {filtered.map((q, index) => (
                    <div
                        key={q.num}
                        className="bg-white border border-gray-100 shadow-sm p-4 rounded-xl hover:border-gray-300 hover:shadow-md transition-all duration-300 group cursor-pointer animate-fade-in"
                        style={{ animationDelay: `${index * 50}ms`, animationFillMode: 'both' }}
                    >
                        <div className="flex items-center justify-between mb-2">
                            <span className="font-bold text-lg text-gray-900 group-hover:text-primary transition-colors">Questão {q.num}</span>
                            <span className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-600 font-medium">{q.area}</span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-sm text-gray-600">{q.subject}</span>
                            <span className="text-xs font-mono text-primary bg-primary/10 px-2 py-1 rounded border border-primary/20">
                                {q.bnc}
                            </span>
                        </div>
                    </div>
                ))}
                {filtered.length === 0 && (
                    <div className="text-center text-sm text-gray-500 py-8">
                        Nenhum assunto encontrado para o filtro.
                    </div>
                )}
            </div>
        </div>
    );
};
