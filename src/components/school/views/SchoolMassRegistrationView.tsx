import React, { useState, useRef } from 'react';
import { Class, Student } from '../../../types';
import { Upload, Download, CheckCircle, AlertCircle, X, Save, Edit2 } from 'lucide-react';
import * as xlsx from 'xlsx';

interface SchoolMassRegistrationViewProps {
    classes: Class[];
    students: Student[];
    onAddStudent: (data: Omit<Student, 'id' | 'code' | 'createdAt'>) => void;
    onBack: () => void;
    schoolId: string;
}

interface ParsedRow {
    id: string; // temp id for UI
    nome: string;
    cpf: string;
    phone: string;
    dataNascimento: string;
    turmaOriginal: string;
    classId: string | null;
    isValid: boolean;
    errors: string[];
}

const SchoolMassRegistrationView: React.FC<SchoolMassRegistrationViewProps> = ({ classes, students, onAddStudent, onBack, schoolId }) => {
    const [parsedData, setParsedData] = useState<ParsedRow[]>([]);
    const [isProcessing, setIsProcessing] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const downloadTemplate = () => {
        const ws = xlsx.utils.aoa_to_sheet([
            ['Nome', 'CPF', 'Data de Nascimento', 'Turma', 'Telefone'],
            ['João Silva', '12345678901', '15/05/2005', classes[0]?.name || 'Turma A', '05591980461223']
        ]);
        const wb = xlsx.utils.book_new();
        xlsx.utils.book_append_sheet(wb, ws, 'Alunos');
        xlsx.writeFile(wb, 'Modelo_Cadastro_Alunos.xlsx');
    };

    const cleanCPF = (cpf: string) => cpf.replace(/\D/g, '');

    const processFile = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsProcessing(true);
        const reader = new FileReader();

        reader.onload = (evt) => {
            try {
                const bstr = evt.target?.result;
                const wb = xlsx.read(bstr, { type: 'binary', cellDates: true });
                const wsname = wb.SheetNames[0];
                const ws = wb.Sheets[wsname];

                // raw data
                const data = xlsx.utils.sheet_to_json<any>(ws, { raw: false, dateNF: 'dd/mm/yyyy' });

                const newParsed: ParsedRow[] = data.map((row, _index) => {
                    const nome = (row['Nome'] || '').toString().trim();
                    const rawCpf = (row['CPF'] || '').toString().trim();
                    const cpf = cleanCPF(rawCpf);
                    const dataNascimento = (row['Data de Nascimento'] || '').toString().trim();
                    const turmaOriginal = (row['Turma'] || '').toString().trim();
                    const phone = (row['Telefone'] || '').toString().replace(/\D/g, '').trim();

                    const matchedClass = classes.find(c => c.name.toLowerCase() === turmaOriginal.toLowerCase());
                    const existingCpf = cpf ? students.find(s => s.cpf === cpf) : false;

                    const errors: string[] = [];
                    if (!nome) errors.push('Nome obrigatório');
                    if (cpf && cpf.length !== 11) errors.push('CPF deve ter 11 dígitos');
                    if (existingCpf) errors.push('Aluno já matriculado');
                    if (!turmaOriginal) errors.push('Turma obrigatória');
                    if (phone && phone.length !== 14) errors.push('Telefone deve ter 14 dígitos (ex: 05591980461223)');

                    return {
                        id: Math.random().toString(36).substr(2, 9),
                        nome,
                        cpf,
                        phone,
                        dataNascimento,
                        turmaOriginal,
                        classId: matchedClass ? matchedClass.id : null,
                        isValid: errors.length === 0 && !!matchedClass,
                        errors
                    };
                });

                setParsedData(newParsed);
            } catch (error) {
                console.error("Erro ao processar planilha:", error);
                alert("Erro ao ler o arquivo. Certifique-se de que é uma planilha válida.");
            } finally {
                setIsProcessing(false);
                if (fileInputRef.current) fileInputRef.current.value = '';
            }
        };

        reader.readAsBinaryString(file);
    };

    const updateRow = (id: string, updates: Partial<ParsedRow>) => {
        setParsedData(prev => prev.map(row => {
            if (row.id !== id) return row;
            const updated = { ...row, ...updates };

            const existingCpf = updated.cpf ? students.find(s => s.cpf === updated.cpf) : false;

            // Revalidate
            const errors: string[] = [];
            if (!updated.nome) errors.push('Nome obrigatório');
            if (updated.cpf && updated.cpf.length !== 11) errors.push('CPF deve ter 11 dígitos');
            if (existingCpf) errors.push('Aluno já matriculado');
            if (!updated.classId) errors.push('Turma não selecionada');
            if (updated.phone && updated.phone.length !== 14) errors.push('Telefone deve ter 14 dígitos (ex: 05591980461223)');

            updated.isValid = errors.length === 0 && !!updated.classId;
            updated.errors = errors;
            return updated;
        }));
    };

    const removeRow = (id: string) => {
        setParsedData(prev => prev.filter(r => r.id !== id));
    };

    const handleSaveAll = () => {
        const validRows = parsedData.filter(r => r.isValid && r.classId);

        if (validRows.length === 0) {
            alert("Não há dados válidos para salvar.");
            return;
        }

        if (!window.confirm(`Deseja cadastrar ${validRows.length} aluno(s)?`)) return;

        validRows.forEach(row => {
            onAddStudent({
                schoolId,
                classId: row.classId!,
                name: row.nome,
                cpf: row.cpf || undefined,
                phone: row.phone || undefined
            });
        });

        alert(`${validRows.length} aluno(s) cadastrado(s) com sucesso!`);
        onBack(); // Retorna após sucesso
    };

    const allValid = parsedData.length > 0 && parsedData.every(r => r.isValid);

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900">Cadastros em Massa</h2>
                    <p className="text-gray-500 mt-1">Importe alunos usando nossa planilha padrão.</p>
                </div>
                <div className="flex items-center gap-3">
                    <button onClick={onBack} className="text-sm font-bold text-gray-500 hover:text-gray-800 transition-colors">
                        Cancelar
                    </button>
                    <button
                        onClick={downloadTemplate}
                        className="flex items-center gap-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 px-4 py-2 rounded-xl font-bold transition-colors"
                    >
                        <Download className="w-5 h-5" />
                        Planilha Padrão
                    </button>
                </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div>
                        <h3 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
                            <AlertCircle className="w-5 h-5 text-yellow-500" />
                            Orientações
                        </h3>
                        <ul className="space-y-2 text-sm text-gray-600">
                            <li>• O cabeçalho da planilha deve ser mantido exatamente como no modelo (Nome, CPF, Data de Nascimento, Turma, Telefone).</li>
                            <li>• <strong>CPF:</strong> Somente números (sem pontos ou traços).</li>
                            <li>• <strong>Data de Nascimento:</strong> Formato DD/MM/AAAA.</li>
                            <li>• <strong>Turma:</strong> O nome da turma deve coincidir com o cadastrado no sistema. Caso a plataforma não encontre a turma, você poderá selecioná-la manualmente nesta tela antes de salvar.</li>
                            <li>• <strong>Telefone (opcional):</strong> Somente números, no formato <strong>05591980461223</strong> (código do país + DDD + número, 14 dígitos). Se não informado, o botão de WhatsApp não ficará disponível no app do aluno.</li>
                        </ul>
                    </div>
                    <div className="flex flex-col justify-center items-center border-2 border-dashed border-gray-200 rounded-xl p-6 bg-gray-50">
                        <Upload className="w-10 h-10 text-gray-400 mb-3" />
                        <p className="font-bold text-gray-700 mb-1">Anexar Planilha Preenchida</p>
                        <p className="text-xs text-gray-500 mb-4">Formatos suportados: .xlsx, .csv</p>
                        <input
                            type="file"
                            accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
                            className="hidden"
                            ref={fileInputRef}
                            onChange={processFile}
                        />
                        <button
                            onClick={() => fileInputRef.current?.click()}
                            disabled={isProcessing}
                            className="bg-gray-900 text-white px-6 py-2 rounded-lg font-bold hover:bg-gray-800 transition-colors disabled:opacity-50"
                        >
                            {isProcessing ? 'Processando...' : 'Selecionar Arquivo'}
                        </button>
                    </div>
                </div>
            </div>

            {parsedData.length > 0 && (
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col max-h-[600px]">
                    <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
                        <h3 className="font-bold text-gray-800">Revisão de Dados ({parsedData.length} alunos detectados)</h3>
                        <button
                            onClick={handleSaveAll}
                            disabled={!allValid}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold transition-all ${allValid
                                ? 'bg-green-600 hover:bg-green-700 text-white shadow-md'
                                : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                }`}
                        >
                            <Save className="w-5 h-5" />
                            Confirmar Cadastro
                        </button>
                    </div>

                    <div className="overflow-x-auto flex-1 p-0">
                        <table className="w-full text-left text-sm whitespace-nowrap">
                            <thead className="bg-white border-b border-gray-100 sticky top-0 z-10">
                                <tr>
                                    <th className="p-4 font-semibold text-gray-500">Status</th>
                                    <th className="p-4 font-semibold text-gray-500">Nome do Aluno</th>
                                    <th className="p-4 font-semibold text-gray-500">CPF</th>
                                    <th className="p-4 font-semibold text-gray-500">Telefone</th>
                                    <th className="p-4 font-semibold text-gray-500">Turma (Sistema)</th>
                                    <th className="p-4 font-semibold text-gray-500 text-right">Ação</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                                {parsedData.map((row) => (
                                    <tr key={row.id} className={row.isValid ? 'bg-white' : 'bg-red-50/30'}>
                                        <td className="p-4">
                                            {row.isValid ? (
                                                <CheckCircle className="w-5 h-5 text-green-500" />
                                            ) : (
                                                <div title={row.errors.join(', ')}>
                                                    <AlertCircle className="w-5 h-5 text-red-500" />
                                                </div>
                                            )}
                                        </td>
                                        <td className="p-4">
                                            <input
                                                type="text"
                                                value={row.nome}
                                                onChange={(e) => updateRow(row.id, { nome: e.target.value })}
                                                className="w-full bg-transparent border-b border-transparent hover:border-gray-300 focus:border-primary focus:outline-none transition-colors"
                                                placeholder="Nome obrigatório"
                                            />
                                        </td>
                                        <td className="p-4">
                                            <input
                                                type="text"
                                                value={row.cpf}
                                                onChange={(e) => updateRow(row.id, { cpf: cleanCPF(e.target.value) })}
                                                maxLength={11}
                                                className="w-32 bg-transparent border-b border-transparent hover:border-gray-300 focus:border-primary focus:outline-none transition-colors"
                                                placeholder="11 dígitos"
                                            />
                                        </td>
                                        <td className="p-4">
                                            <input
                                                type="text"
                                                value={row.phone}
                                                onChange={(e) => updateRow(row.id, { phone: e.target.value.replace(/\D/g, '') })}
                                                maxLength={14}
                                                className="w-36 bg-transparent border-b border-transparent hover:border-gray-300 focus:border-primary focus:outline-none transition-colors font-mono"
                                                placeholder="05591980461223"
                                            />
                                        </td>
                                        <td className="p-4">
                                            <select
                                                value={row.classId || ''}
                                                onChange={(e) => updateRow(row.id, { classId: e.target.value })}
                                                className={`w-full bg-transparent border-b focus:outline-none transition-colors ${!row.classId ? 'border-red-300 text-red-600' : 'border-transparent text-gray-700 hover:border-gray-300'
                                                    }`}
                                            >
                                                <option value="" disabled>Selecione a Turma ({row.turmaOriginal})</option>
                                                {classes.map(c => (
                                                    <option key={c.id} value={c.id}>{c.name}</option>
                                                ))}
                                            </select>
                                            {!row.classId && (
                                                <p className="text-[10px] text-red-500 mt-1">Turma "{row.turmaOriginal}" não encontrada</p>
                                            )}
                                        </td>
                                        <td className="p-4 text-right">
                                            <button
                                                onClick={() => removeRow(row.id)}
                                                className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                                title="Remover linha"
                                            >
                                                <X className="w-4 h-4" />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {!allValid && (
                        <div className="p-4 bg-red-50 border-t border-red-100 flex flex-col gap-3">
                            <div className="flex items-center gap-2 text-sm text-red-700 font-bold">
                                <AlertCircle className="w-5 h-5" />
                                Atenção: As seguintes linhas possuem erros e precisam ser corrigidas antes de salvar:
                            </div>
                            <ul className="space-y-2">
                                {parsedData.filter(r => !r.isValid).map(row => (
                                    <li key={row.id} className="text-sm text-red-600 bg-white p-3 rounded-lg border border-red-100 shadow-sm flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
                                        <div className="font-semibold text-gray-800 w-full md:w-1/3 truncate" title={row.nome || 'Aluno Sem Nome'}>
                                            {row.nome || 'Aluno Sem Nome'}
                                        </div>
                                        <div className="flex-1">
                                            <ul className="list-disc list-inside space-y-1">
                                                {row.errors.map((err, idx) => (
                                                    <li key={idx}>
                                                        <strong>{err}: </strong>
                                                        {err.includes('Nome') && "Preencha o campo de nome na linha correspondente."}
                                                        {err.includes('CPF') && !err.includes('matriculado') && "Dica: o CPF deve ter exatamente 11 números, sem traços ou pontos."}
                                                        {err.includes('matriculado') && "Este CPF já existe na escola. Verifique se o aluno já não foi cadastrado anteriormente."}
                                                        {err.includes('Turma') && "Selecione a turma correta no dropdown da coluna 'Turma (Sistema)'."}
                                                        {err.includes('Telefone') && "O telefone deve ter 14 dígitos no formato: 05591980461223 (código do país + DDD + número). Deixe em branco se não quiser cadastrar."}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default SchoolMassRegistrationView;
