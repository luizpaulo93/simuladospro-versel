import React, { useState } from 'react';
import { CheckSquare, Info } from 'lucide-react';

export const MockAnswerKey = () => {
    const [answers, setAnswers] = useState<Record<number, string>>({
        1: 'A', 2: 'C', 3: 'B', 4: 'E'
    });

    const letters = ['A', 'B', 'C', 'D', 'E'];
    const questions = Array.from({ length: 15 }, (_, i) => i + 1);

    const toggleAnswer = (qNum: number, letter: string) => {
        setAnswers(prev => ({
            ...prev,
            [qNum]: prev[qNum] === letter ? '' : letter
        }));
    };

    return (
        <div className="w-full h-full bg-white text-gray-900 p-6 rounded-xl flex flex-col font-sans select-none overflow-hidden relative">
            <div className="flex justify-between items-center border-b border-gray-100 pb-4 mb-4">
                <div>
                    <h3 className="text-xl font-bold flex items-center gap-2">
                        <CheckSquare className="w-5 h-5 text-green-600" />
                        Gabarito Oficial
                    </h3>
                    <p className="text-sm text-gray-500">Linguagens e Códigos</p>
                </div>
                <div className="bg-primary/10 border border-primary/20 px-3 py-1 rounded-full text-xs flex items-center gap-2 text-primary font-medium">
                    <Info className="w-3 h-3" />
                    <span>Preenchimento Ágil</span>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto pr-2 pb-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <div className="col-span-1 md:col-span-2 lg:col-span-3 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                        {questions.map((qNum, index) => (
                            <div
                                key={qNum}
                                className="bg-gray-50 border border-gray-200 rounded-xl p-3 flex flex-col items-center animate-fade-in"
                                style={{ animationDelay: `${index * 30}ms`, animationFillMode: 'both' }}
                            >
                                <span className="text-xs font-bold text-gray-500 mb-2">Q{qNum}</span>
                                <div className="flex gap-1 justify-center w-full">
                                    {letters.map(letter => {
                                        const isSelected = answers[qNum] === letter;
                                        return (
                                            <button
                                                key={letter}
                                                onClick={() => toggleAnswer(qNum, letter)}
                                                className={`w-6 h-6 rounded-md text-xs font-bold transition-all transform ${isSelected
                                                    ? 'bg-primary text-white scale-110 shadow-md ring-2 ring-primary/30'
                                                    : 'bg-gray-200 text-gray-600 hover:bg-gray-300 hover:text-gray-900'
                                                    }`}
                                            >
                                                {letter}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="mt-2 pt-4 border-t border-gray-100 flex justify-between items-center">
                <div className="text-sm text-gray-600 font-medium">
                    {Object.keys(answers).filter(k => answers[Number(k)]).length} / 15 respondidas
                </div>
                <button className="bg-green-50 text-green-700 border border-green-200 hover:bg-green-600 hover:text-white hover:border-green-600 px-6 py-2 rounded-lg transition-all hover:scale-105 active:scale-95 text-sm font-bold shadow-sm">
                    Salvar Gabarito
                </button>
            </div>
        </div>
    );
};
