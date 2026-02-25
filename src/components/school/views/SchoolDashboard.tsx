import React, { useState } from 'react';
import { School, Student, Class, Exam } from '../../../types';
import { FileText, Users, GraduationCap } from 'lucide-react';

interface SchoolDashboardProps {
   school: School;
   students: Student[];
   classes: Class[];
   exams: Exam[];
   onNavigate: (tab: 'dashboard' | 'exams' | 'classes' | 'students') => void;
   onSelectExam?: (id: string) => void;
}

const SchoolDashboard: React.FC<SchoolDashboardProps> = ({ school, students, classes, exams, onNavigate, onSelectExam }) => {

   return (
      <div className="space-y-6">
         <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">

            {/* Simulados Card */}
            <div
               onClick={() => onNavigate('exams')}
               className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 cursor-pointer hover:shadow-md transition-all group"
            >
               <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-colors">
                     <FileText className="w-6 h-6" />
                  </div>
                  <div>
                     <h3 className="font-bold text-gray-800">Simulados</h3>
                     <span className="text-3xl font-bold text-gray-900">{exams.length}</span>
                     <p className="text-xs text-gray-500">Gerenciar provas</p>
                  </div>
               </div>
            </div>

            {/* Alunos Card */}
            <div
               onClick={() => onNavigate('students')}
               className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 cursor-pointer hover:shadow-md transition-all group relative overflow-hidden"
            >
               <div className="absolute top-4 right-4 bg-green-100 text-green-700 text-xs font-bold px-2 py-1 rounded-md">
                  {students.length}/{school.maxStudents}
               </div>
               <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                     <Users className="w-6 h-6" />
                  </div>
                  <div>
                     <h3 className="font-bold text-gray-800">Alunos</h3>
                     <span className="text-3xl font-bold text-gray-900">{students.length}</span>
                     <p className="text-xs text-gray-500">Gerenciar matrículas</p>
                  </div>
               </div>
            </div>

            {/* Turmas Card */}
            <div
               onClick={() => onNavigate('classes')}
               className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 cursor-pointer hover:shadow-md transition-all group"
            >
               <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center text-purple-600 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                     <GraduationCap className="w-6 h-6" />
                  </div>
                  <div>
                     <h3 className="font-bold text-gray-800">Turmas</h3>
                     <span className="text-3xl font-bold text-gray-900">{classes.length}</span>
                     <p className="text-xs text-gray-500">Gerenciar turmas</p>
                  </div>
               </div>
            </div>
         </div>

         <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center justify-between mb-6">
               <h2 className="text-lg font-bold text-gray-900">Simulados Recentes</h2>
               <button onClick={() => onNavigate('exams')} className="px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-primary-dark transition-colors">
                  Ver Todos
               </button>
            </div>

            <div className="space-y-4">
               {exams.slice(0, 3).map(exam => (
                  <div
                     key={exam.id}
                     onClick={() => onSelectExam && onSelectExam(exam.id)}
                     className="flex items-center justify-between p-4 border border-gray-100 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer"
                  >
                     <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center text-green-700 font-bold text-sm">
                           {exam.type}
                        </div>
                        <div>
                           <h4 className="font-bold text-gray-900">{exam.title}</h4>
                           <p className="text-xs text-gray-500">{new Date(exam.date).toLocaleDateString()} • {exam.questionCount} Questões</p>
                        </div>
                     </div>
                     <div className="text-right">
                        <span className="block text-xl font-bold text-primary">{exam.deliveryCount || 0}</span>
                        <span className="text-[10px] text-gray-400 uppercase font-medium">Entregas</span>
                     </div>
                  </div>
               ))}
               {exams.length === 0 && (
                  <p className="text-gray-400 text-center py-4">Nenhum simulado criado.</p>
               )}
            </div>
         </div>
      </div >
   );
};

export default SchoolDashboard;