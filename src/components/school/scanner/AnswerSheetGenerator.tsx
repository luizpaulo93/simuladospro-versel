import React, { useState } from 'react';
import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { Download, Loader2 } from 'lucide-react';
import { Exam, Class, Student, School } from '../../../types';

interface AnswerSheetGeneratorProps {
    exam: Exam;
    classes: Class[];
    students: Student[];
    school: School;
}

export const AnswerSheetGenerator: React.FC<AnswerSheetGeneratorProps> = ({
    exam,
    classes,
    students,
    school,
}) => {
    const [isGenerating, setIsGenerating] = useState(false);
    const [showModal, setShowModal] = useState(false);
    const [selectedClassIds, setSelectedClassIds] = useState<string[]>([]);

    const sortedClasses = [...classes].sort((a, b) => a.name.localeCompare(b.name));
    const targetStudents = students
        .filter(s => selectedClassIds.includes(s.classId))
        .sort((a, b) => a.name.localeCompare(b.name));

    const handleSelectAll = () => {
        if (selectedClassIds.length === sortedClasses.length) {
            setSelectedClassIds([]);
        } else {
            setSelectedClassIds(sortedClasses.map(c => c.id));
        }
    };

    const toggleClass = (classId: string) => {
        setSelectedClassIds(prev =>
            prev.includes(classId)
                ? prev.filter(id => id !== classId)
                : [...prev, classId]
        );
    };

    const generatePDF = async () => {
        if (targetStudents.length === 0) {
            alert("Nenhum aluno encontrado para as turmas selecionadas.");
            return;
        }
        setIsGenerating(true);

        try {
            const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();

            // 4 crachás por página = 4 tiras horizontais
            const CARDS_PER_PAGE = 4;
            const stripHeight = pageHeight / CARDS_PER_PAGE;
            const margin = 8;
            const stripInnerWidth = pageWidth - (margin * 2);
            const stripInnerHeight = stripHeight - 10;

            for (let i = 0; i < targetStudents.length; i++) {
                const student = targetStudents[i];
                const studentClass = classes.find(c => c.id === student.classId);

                // Nova página a cada 4 alunos
                if (i > 0 && i % CARDS_PER_PAGE === 0) {
                    doc.addPage();
                }

                // Índice na página atual (0 a 3)
                const positionInPage = i % CARDS_PER_PAGE;
                const yBase = positionInPage * stripHeight;

                // ── Borda do Cartão ──────────────────────────────
                doc.setDrawColor(200, 200, 200);
                doc.setLineWidth(0.5);
                doc.rect(margin, yBase + 5, stripInnerWidth, stripInnerHeight, 'D');

                // Fundo cinza claro no cabeçalho do cartãozinho (Opcional, pra dar estilo)
                doc.setFillColor(245, 245, 248);
                doc.rect(margin, yBase + 5, stripInnerWidth, 14, 'F');

                // Texto do Cabeçalho
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(14);
                doc.setTextColor(30, 30, 30);
                doc.text(exam.title.toUpperCase(), margin + 5, yBase + 14.5);

                doc.setFont('helvetica', 'normal');
                doc.setFontSize(10);
                doc.setTextColor(100, 100, 100);
                doc.text("CARTÃO DE ACESSO DIGITAL", stripInnerWidth + margin - 5, yBase + 14.5, { align: 'right' });

                // ── Linha Divisória ───────────────────────────────────────────────
                doc.setDrawColor(220, 220, 220);
                doc.line(margin, yBase + 19, stripInnerWidth + margin, yBase + 19);

                // ── QR Code Gigante ─────────────────────────────────
                // Conteúdo do QRCode será processado no scanner de login
                const qrDataString = `${school.id}|${studentClass?.id}|${exam.id}|${student.code}`;

                const qrDataUrl = await QRCode.toDataURL(qrDataString, {
                    errorCorrectionLevel: 'H',  // Alta redundância pra ler fácil de longe e estragado
                    margin: 1,
                    width: 512,                 // Alta resolução para render de impressão nítido
                });

                const qrSize = 42;
                const qrX = margin + 5;
                const qrY = yBase + 24;
                doc.addImage(qrDataUrl, 'PNG', qrX, qrY, qrSize, qrSize);

                // Pequeno "Leia-me" perto do QR Code
                doc.setFontSize(8);
                doc.setFont('helvetica', 'italic');
                doc.setTextColor(150, 150, 150);
                doc.text("Acesse a Câmera pelo Celular =>", qrX + qrSize + 2, qrY + qrSize - 2);

                // ── Dados do Aluno em Destaque ─────────────────────────────────
                const textX = qrX + qrSize + 8;
                let textY = qrY + 8;

                doc.setFont('helvetica', 'normal');
                doc.setFontSize(11);
                doc.setTextColor(80, 80, 80);
                doc.text(`ESCOLA: ${school.name.toUpperCase()}`, textX, textY);
                textY += 9;

                // NOME DO ALUNO GIGANTE (Caixa Alta)
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(18);
                doc.setTextColor(0, 0, 0);
                doc.text(`${student.name.toUpperCase()}`, textX, textY);
                textY += 9;

                // Turma e Matrícula
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(12);
                doc.setTextColor(60, 60, 60);
                doc.text(`TURMA: ${studentClass?.name.toUpperCase() || 'N/A'}`, textX, textY);
                textY += 6;
                doc.text(`MATRÍCULA: ${student.code}`, textX, textY);
            }

            doc.save(`Cartoes_Acesso_${exam.title.replace(/\s+/g, '_')}.pdf`);
        } catch (error) {
            console.error("Erro ao gerar PDF:", error);
            alert("Ocorreu um erro ao gerar os cartões de acesso.");
        } finally {
            setIsGenerating(false);
            setShowModal(false);
        }
    };

    return (
        <>
            <button
                onClick={() => {
                    setSelectedClassIds(classes.map(c => c.id));
                    setShowModal(true);
                }}
                disabled={classes.length === 0}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${classes.length === 0
                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                    : 'bg-primary text-white hover:bg-primary-dark'
                    }`}
                title={classes.length === 0 ? "Nenhuma turma associada" : "Gerar Cartões de Acesso (QR Code)"}
            >
                <Download className="w-4 h-4" />
                Gerar Cartões de Acesso
            </button>

            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden flex flex-col">
                        <div className="p-6 border-b border-gray-100">
                            <h2 className="text-xl font-bold text-gray-900">Gerar Cartões Digitais</h2>
                            <p className="text-sm text-gray-500 mt-1">Os alunos usarão estes crachás com QRCode para acessar a prova via celular.</p>
                        </div>

                        <div className="p-6 overflow-y-auto max-h-[60vh]">
                            <label className="flex items-center gap-3 p-3 mb-2 rounded-lg hover:bg-gray-50 cursor-pointer border border-gray-100 bg-gray-50/50">
                                <input
                                    type="checkbox"
                                    checked={selectedClassIds.length === sortedClasses.length && sortedClasses.length > 0}
                                    onChange={handleSelectAll}
                                    className="w-5 h-5 rounded border-gray-300 text-primary focus:ring-primary"
                                />
                                <span className="font-bold text-gray-900">Selecionar Todas</span>
                            </label>

                            <div className="space-y-2">
                                {sortedClasses.map(cls => (
                                    <label key={cls.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 cursor-pointer border border-transparent hover:border-gray-100 transition-colors">
                                        <input
                                            type="checkbox"
                                            checked={selectedClassIds.includes(cls.id)}
                                            onChange={() => toggleClass(cls.id)}
                                            className="w-5 h-5 rounded border-gray-300 text-primary focus:ring-primary"
                                        />
                                        <div>
                                            <p className="font-medium text-gray-900">{cls.name}</p>
                                            <p className="text-xs text-gray-500">{students.filter(s => s.classId === cls.id).length} alunos</p>
                                        </div>
                                    </label>
                                ))}
                            </div>
                        </div>

                        <div className="p-6 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
                            <button
                                onClick={() => setShowModal(false)}
                                className="px-4 py-2 text-gray-600 font-medium hover:bg-gray-200 rounded-lg transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                onClick={generatePDF}
                                disabled={isGenerating || selectedClassIds.length === 0}
                                className={`flex items-center gap-2 px-6 py-2 rounded-lg font-bold transition-colors ${isGenerating || selectedClassIds.length === 0
                                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                    : 'bg-primary text-white hover:bg-primary-dark'
                                    }`}
                            >
                                {isGenerating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
                                {isGenerating ? 'Gerando PDF...' : `Baixar Cartões (${targetStudents.length} alunos)`}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};
