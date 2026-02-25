import React, { useState } from 'react';
import { Users, Search, MoreVertical, Plus } from 'lucide-react';

export const MockStudentManagement = () => {
    const [students, setStudents] = useState([
        { id: 1, name: 'Ana Silva', class: '3º Ano A', status: 'Ativo' },
        { id: 2, name: 'Carlos Santos', class: '3º Ano B', status: 'Ativo' },
        { id: 3, name: 'Mariana Costa', class: '2º Ano A', status: 'Ativo' },
        { id: 4, name: 'João Pedro', class: '3º Ano A', status: 'Inativo' },
    ]);
    const [search, setSearch] = useState('');

    const filtered = students.filter(s =>
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        s.class.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="w-full h-full bg-white text-gray-900 p-6 rounded-xl flex flex-col font-sans select-none overflow-hidden relative">
            <div className="flex justify-between items-center border-b border-gray-100 pb-4 mb-4">
                <div>
                    <h3 className="text-xl font-bold flex items-center gap-2">
                        <Users className="w-5 h-5 text-blue-600" />
                        Alunos Matriculados
                    </h3>
                    <p className="text-sm text-gray-500">Turmas e Desempenho</p>
                </div>
                <button className="bg-primary hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg transition-transform hover:scale-105 active:scale-95 text-xs font-bold flex items-center gap-1 shadow-sm">
                    <Plus className="w-3 h-3" />
                    Novo
                </button>
            </div>

            <div className="relative mb-4">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                    type="text"
                    placeholder="Buscar por nome ou turma..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="w-full bg-white border border-gray-200 rounded-lg pl-10 pr-4 py-2 text-sm text-gray-900 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 shadow-sm transition-colors"
                />
            </div>

            <div className="flex-1 overflow-y-auto pr-2">
                <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-gray-50 text-gray-600 border-b border-gray-200">
                            <tr>
                                <th className="px-4 py-3 font-medium">Nome</th>
                                <th className="px-4 py-3 font-medium">Turma</th>
                                <th className="px-4 py-3 font-medium">Status</th>
                                <th className="px-4 py-3 w-10"></th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((student, index) => (
                                <tr
                                    key={student.id}
                                    className="border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors animate-fade-in"
                                    style={{ animationDelay: `${index * 50}ms`, animationFillMode: 'both' }}
                                >
                                    <td className="px-4 py-4 font-medium text-gray-900">{student.name}</td>
                                    <td className="px-4 py-4 text-gray-600">{student.class}</td>
                                    <td className="px-4 py-4">
                                        <span className={`px-2 py-1 rounded text-xs border font-medium ${student.status === 'Ativo'
                                            ? 'bg-green-50 text-green-700 border-green-200'
                                            : 'bg-red-50 text-red-700 border-red-200'
                                            }`}>
                                            {student.status}
                                        </span>
                                    </td>
                                    <td className="px-4 py-4">
                                        <button className="text-gray-400 hover:text-gray-900 transition-colors p-1.5 rounded-lg hover:bg-gray-100">
                                            <MoreVertical className="w-4 h-4" />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {filtered.length === 0 && (
                        <div className="text-center text-sm text-gray-500 py-8">
                            Nenhum aluno encontrado.
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
