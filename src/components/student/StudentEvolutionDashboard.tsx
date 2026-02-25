import React, { useMemo } from 'react';
import { Student, Exam, ExamSubmission, Subject, Skill } from '../../types';
import { recalculateAllScores, calculateExamStatistics } from '../../utils/tri/calculateTRI';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar, Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis } from 'recharts';
import { ArrowLeft, TrendingUp, Clock, Target, Compass, Download, Loader2 } from 'lucide-react';
import { downloadElementAsPDF } from '../../utils/exportToPDF';

interface StudentEvolutionDashboardProps {
    student: Student;
    exams: Exam[];
    submissions: ExamSubmission[];
    subjects: Subject[];
    skills: Skill[];
    onBack: () => void;
}

const StudentEvolutionDashboard: React.FC<StudentEvolutionDashboardProps> = ({ student, exams, submissions, subjects, skills, onBack }) => {
    const [isExporting, setIsExporting] = React.useState(false);

    const handleExportPDF = async () => {
        setIsExporting(true);
        const success = await downloadElementAsPDF('evolution-dashboard-content', `Evolucao_${student.name.replace(/\s+/g, '_')}_${new Date().getFullYear()}`, 'portrait');
        setIsExporting(false);
    };

    const chartData = useMemo(() => {
        // Find all exams that the student has submitted AND are closed (we have stats/TRI)
        const studentSubmissions = submissions.filter(s => s.studentId === student.id);
        const validExams = exams.filter(e => e.status === 'closed' && studentSubmissions.some(s => s.examId === e.id))
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()); // Chronological

        return validExams.map(exam => {
            const mySubmission = studentSubmissions.find(s => s.examId === exam.id)!;
            const allResults = recalculateAllScores(exam, submissions);
            const myResult = allResults.find(r => r.studentId === student.id);

            // Compute Area Hits
            const areaHits: Record<string, { correct: number, total: number }> = {
                'Ciências Humanas': { correct: 0, total: 0 },
                'Ciências da Natureza': { correct: 0, total: 0 },
                'Linguagens': { correct: 0, total: 0 },
                'Matemática': { correct: 0, total: 0 },
            };

            if (exam.questionTopics) {
                for (let i = 1; i <= exam.questionCount; i++) {
                    const topic = exam.questionTopics[i];
                    if (topic) {
                        const subject = subjects.find(s => s.id === topic.subjectId);
                        const area = subject?.area || topic.area; // fallback to topic.area

                        // Map internal area names to standard labels
                        let standardArea = '';
                        if (area.toUpperCase().includes('HUMANAS') || area === 'CH') standardArea = 'Ciências Humanas';
                        else if (area.toUpperCase().includes('NATUREZA') || area === 'CN') standardArea = 'Ciências da Natureza';
                        else if (area.toUpperCase().includes('LINGUAGENS') || area === 'LI') standardArea = 'Linguagens';
                        else if (area.toUpperCase().includes('MATEMÁTICA') || area.toUpperCase().includes('MATEMATICA') || area === 'MA') standardArea = 'Matemática';

                        if (standardArea && areaHits[standardArea]) {
                            areaHits[standardArea].total++;
                            const isCorrect = mySubmission.answers[i] === exam.answerKey[i];
                            if (isCorrect) areaHits[standardArea].correct++;
                        }
                    } else {
                        // Infer from exam type if no specific topic
                        let standardArea = '';
                        if (exam.type === 'CH') standardArea = 'Ciências Humanas';
                        else if (exam.type === 'CN') standardArea = 'Ciências da Natureza';
                        else if (exam.type === 'LI') standardArea = 'Linguagens';
                        else if (exam.type === 'MA') standardArea = 'Matemática';

                        if (standardArea && areaHits[standardArea]) {
                            areaHits[standardArea].total++;
                            const isCorrect = mySubmission.answers[i] === exam.answerKey[i];
                            if (isCorrect) areaHits[standardArea].correct++;
                        }
                    }
                }
            } else {
                // If no questionTopics at all, map by exam Type if possible
                let standardArea = '';
                if (exam.type === 'CH') standardArea = 'Ciências Humanas';
                else if (exam.type === 'CN') standardArea = 'Ciências da Natureza';
                else if (exam.type === 'LI') standardArea = 'Linguagens';
                else if (exam.type === 'MA') standardArea = 'Matemática';

                if (standardArea) {
                    areaHits[standardArea].total += exam.questionCount;
                    areaHits[standardArea].correct += myResult ? myResult.rawScore : 0;
                }
            }

            // Calculate percentage for each area
            const areaPercentages = {
                ch: areaHits['Ciências Humanas'].total > 0 ? (areaHits['Ciências Humanas'].correct / areaHits['Ciências Humanas'].total) * 100 : 0,
                cn: areaHits['Ciências da Natureza'].total > 0 ? (areaHits['Ciências da Natureza'].correct / areaHits['Ciências da Natureza'].total) * 100 : 0,
                li: areaHits['Linguagens'].total > 0 ? (areaHits['Linguagens'].correct / areaHits['Linguagens'].total) * 100 : 0,
                ma: areaHits['Matemática'].total > 0 ? (areaHits['Matemática'].correct / areaHits['Matemática'].total) * 100 : 0,
            };

            return {
                examId: exam.id,
                name: exam.title,
                date: new Date(exam.date).toLocaleDateString(),
                triScore: myResult ? parseFloat(myResult.triScore) : 0,
                accuracy: myResult ? (myResult.rawScore / exam.questionCount) * 100 : 0,
                timeMinutes: (mySubmission.totalTimeSeconds || 0) / 60,
                coherence: myResult ? myResult.pedagogicalCoherence : 0,
                ...areaPercentages
            };
        });
    }, [exams, submissions, subjects, student.id]);

    const formatTooltipValue = (value: number, name: string) => {
        if (name === 'timeMinutes') return [`${Math.floor(value)}m ${Math.round((value % 1) * 60)}s`, 'Tempo de Prova'];
        if (name === 'triScore') return [value.toFixed(1), 'Nota TRI'];
        if (name === 'accuracy') return [`${value.toFixed(1)}%`, 'Aproveitamento'];
        if (name === 'coherence') return [`${value.toFixed(1)}%`, 'Proficiência (Coerência)'];
        return [value, name];
    };

    // Calculate aggregated radar data for the student across all exams
    const radarData = useMemo(() => {
        if (!chartData.length) return [];
        let ch = 0, cn = 0, li = 0, ma = 0;
        let cCount = 0, nCount = 0, lCount = 0, mCount = 0;
        chartData.forEach(d => {
            if (d.ch > 0) { ch += d.ch; cCount++; }
            if (d.cn > 0) { cn += d.cn; nCount++; }
            if (d.li > 0) { li += d.li; lCount++; }
            if (d.ma > 0) { ma += d.ma; mCount++; }
        });

        return [
            { subject: 'Ciências Humanas', A: cCount > 0 ? ch / cCount : 0, fullMark: 100 },
            { subject: 'C. da Natureza', A: nCount > 0 ? cn / nCount : 0, fullMark: 100 },
            { subject: 'Linguagens', A: lCount > 0 ? li / lCount : 0, fullMark: 100 },
            { subject: 'Matemática', A: mCount > 0 ? ma / mCount : 0, fullMark: 100 },
        ];
    }, [chartData]);


    if (chartData.length === 0) {
        return (
            <div className="min-h-screen bg-gray-50 flex flex-col">
                <header className="bg-white border-b border-gray-100 sticky top-0 z-20 shadow-sm">
                    <div className="max-w-5xl mx-auto px-4 h-16 flex items-center">
                        <button onClick={onBack} className="flex items-center gap-2 text-gray-500 hover:text-gray-900 font-bold">
                            <ArrowLeft className="w-5 h-5" /> Voltar
                        </button>
                    </div>
                </header>
                <div className="flex-1 flex items-center justify-center p-6">
                    <div className="text-center">
                        <TrendingUp className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                        <h2 className="text-2xl font-bold text-gray-700">Sem dados suficientes</h2>
                        <p className="text-gray-500 mt-2">Você precisa ter simulados fechados e corrigidos para ver a evolução.</p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div id="evolution-dashboard" className="min-h-screen bg-gray-50 flex flex-col pb-12">
            <header className="bg-white border-b border-gray-100 sticky top-0 z-20 shadow-sm">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
                    <button onClick={onBack} className="flex items-center gap-2 text-gray-500 hover:text-gray-900 font-bold transition-colors">
                        <ArrowLeft className="w-5 h-5" /> Voltar aos Cursos
                    </button>
                    <div className="flex items-center gap-2">
                        <h1 className="text-lg font-bold text-gray-900 hidden sm:block">Painel de Evolução</h1>
                        <span className="bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-bold">{student.name}</span>
                        <button
                            onClick={handleExportPDF}
                            disabled={isExporting}
                            className={`ml-2 flex items-center gap-2 bg-gray-900 text-white px-4 py-2 rounded-lg text-sm font-bold transition-all ${isExporting ? 'opacity-70 cursor-wait' : 'hover:bg-gray-800'}`}
                        >
                            {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                            <span className="hidden sm:inline">Baixar Relatório</span>
                        </button>
                    </div>
                </div>
            </header>

            <main id="evolution-dashboard-content" className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 w-full mt-8 space-y-8">

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Evolução TRI */}
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
                                <TrendingUp className="w-5 h-5" />
                            </div>
                            <h2 className="text-lg font-bold text-gray-800">Evolução da Nota TRI</h2>
                        </div>
                        <div className="h-[300px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} tickFormatter={(val) => val.length > 15 ? val.substring(0, 15) + '...' : val} />
                                    <YAxis domain={['auto', 'auto']} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} />
                                    <RechartsTooltip formatter={formatTooltipValue} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                                    <Line type="monotone" dataKey="triScore" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Evolução do Tempo de Prova */}
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center">
                                <Clock className="w-5 h-5" />
                            </div>
                            <h2 className="text-lg font-bold text-gray-800">Tempo de Prova (Minutos)</h2>
                        </div>
                        <div className="h-[300px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} tickFormatter={(val) => val.length > 15 ? val.substring(0, 15) + '...' : val} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} />
                                    <RechartsTooltip formatter={formatTooltipValue} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                                    <Line type="monotone" dataKey="timeMinutes" stroke="#6366f1" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Percentual de Acertos (Barras) */}
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-10 h-10 bg-green-50 text-green-600 rounded-xl flex items-center justify-center">
                                <Target className="w-5 h-5" />
                            </div>
                            <h2 className="text-lg font-bold text-gray-800">Aproveitamento (%)</h2>
                        </div>
                        <div className="h-[300px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }} barSize={32}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} tickFormatter={(val) => val.length > 15 ? val.substring(0, 15) + '...' : val} />
                                    <YAxis domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} />
                                    <RechartsTooltip formatter={formatTooltipValue} cursor={{ fill: '#f9fafb' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                                    <Bar dataKey="accuracy" fill="#10b981" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Evolução Radar Áreas do Conhecimento */}
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="w-10 h-10 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center">
                                <Compass className="w-5 h-5" />
                            </div>
                            <h2 className="text-lg font-bold text-gray-800">Domínio Médio por Área</h2>
                        </div>
                        <div className="h-[300px] w-full flex items-center justify-center">
                            <ResponsiveContainer width="100%" height="100%">
                                <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                                    <PolarGrid stroke="#e5e7eb" />
                                    <PolarAngleAxis dataKey="subject" tick={{ fill: '#4b5563', fontSize: 11, fontWeight: 'bold' }} />
                                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#9ca3af', fontSize: 10 }} />
                                    <Radar name="Aproveitamento" dataKey="A" stroke="#8b5cf6" strokeWidth={2} fill="#8b5cf6" fillOpacity={0.4} />
                                    <RechartsTooltip formatter={(val: number) => [`${val.toFixed(1)}%`, 'Aproveitamento Total']} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                                </RadarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                </div>
            </main>
        </div>
    );
};

export default StudentEvolutionDashboard;
