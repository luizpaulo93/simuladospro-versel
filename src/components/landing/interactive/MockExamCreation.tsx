import React, { useState } from 'react';
import { Plus, Trash2, Calendar, FileText } from 'lucide-react';

export const MockExamCreation = () => {
    const [examName, setExamName] = useState('Simulado ENEM - 1º Dia');
    const [subjects, setSubjects] = useState([
        { id: 1, name: 'Linguagens', questions: 45 },
        { id: 2, name: 'Ciências Humanas', questions: 45 }
    ]);
    const [newSubject, setNewSubject] = useState('');

    const handleAdd = () => {
        if (newSubject.trim()) {
            setSubjects([...subjects, { id: Date.now(), name: newSubject, questions: 0 }]);
            setNewSubject('');
        }
    };

    const handleRemove = (id: number) => {
        setSubjects(subjects.filter(s => s.id !== id));
    };

    return (
        <div className="w-full h-full bg-white text-gray-900 p-6 rounded-xl flex flex-col font-sans select-none overflow-hidden relative">
            <div className="flex justify-between items-center border-b border-gray-100 pb-4 mb-6">
                <div>
                    <h3 className="text-xl font-bold flex items-center gap-2">
                        <FileText className="w-5 h-5 text-primary" />
                        Novo Caderno
                    </h3>
                </div>
            </div>

            <div className="space-y-6 flex-1 overflow-y-auto pr-2">
                {/* Config */}
                <div className="space-y-4">
                    <div>
                        <label className="text-sm text-gray-600 mb-1 block">Nome do Simulado</label>
                        <input
                            type="text"
                            value={examName}
                            onChange={(e) => setExamName(e.target.value)}
                            className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2 text-gray-900 focus:outline-none focus:border-primary transition-colors focus:ring-2 focus:ring-primary/20 shadow-sm"
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="text-sm text-gray-600 mb-1 block">Tipo</label>
                            <select className="w-full bg-white border border-gray-200 rounded-lg px-4 py-2 text-gray-900 outline-none appearance-none focus:border-primary focus:ring-2 focus:ring-primary/20 shadow-sm">
                                <option>ENEM (TRI)</option>
                                <option>CESUPA</option>
                                <option>Livre</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-sm text-gray-600 mb-1 block">Data de Liberação</label>
                            <div className="relative">
                                <Calendar className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                                <input
                                    type="date"
                                    className="w-full bg-white border border-gray-200 rounded-lg pl-10 pr-4 py-2 text-gray-900 outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 shadow-sm"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Disciplinas */}
                <div>
                    <label className="text-sm text-gray-600 mb-2 block">Matriz de Disciplinas</label>
                    <div className="flex gap-2 mb-4">
                        <input
                            type="text"
                            placeholder="Ex: Matemática"
                            value={newSubject}
                            onChange={(e) => setNewSubject(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                            className="flex-1 bg-white border border-gray-200 rounded-lg px-4 py-2 text-sm text-gray-900 focus:outline-none focus:border-primary transition-colors focus:ring-2 focus:ring-primary/20 shadow-sm"
                        />
                        <button
                            onClick={handleAdd}
                            className="bg-primary hover:bg-indigo-700 text-white px-4 rounded-lg transition-colors flex items-center justify-center shadow-sm"
                        >
                            <Plus className="w-4 h-4" />
                        </button>
                    </div>

                    <div className="space-y-2">
                        {subjects.map((sub, index) => (
                            <div
                                key={sub.id}
                                className="flex items-center justify-between bg-gray-50 border border-gray-100 p-3 rounded-lg animate-fade-in group hover:border-gray-300 transition-colors"
                                style={{ animationDelay: `${index * 50}ms`, animationFillMode: 'both' }}
                            >
                                <span className="text-sm font-medium">{sub.name}</span>
                                <div className="flex items-center gap-3">
                                    <span className="text-xs text-gray-600 font-medium bg-gray-200 px-2 py-1 rounded">
                                        {sub.questions} Questões
                                    </span>
                                    <button onClick={() => handleRemove(sub.id)} className="text-gray-400 hover:bg-red-50 hover:text-red-500 p-1.5 rounded-lg transition-colors">
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        ))}
                        {subjects.length === 0 && (
                            <div className="text-center text-sm text-gray-500 py-4 border border-dashed border-gray-200 rounded-lg">
                                Nenhuma disciplina adicionada
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="mt-4 pt-4 border-t border-gray-100 flex justify-end">
                <button className="bg-primary hover:bg-indigo-700 text-white px-6 py-2 rounded-lg transition-transform hover:scale-105 active:scale-95 text-sm font-bold shadow-sm">
                    Gerar Caderno
                </button>
            </div>
        </div>
    );
};
