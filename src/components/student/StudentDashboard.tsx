import React, { useState, useMemo } from 'react';
import { Student, School, Class, Exam, ExamSubmission } from '../../types';
import { School as SchoolIcon, GraduationCap, ArrowRight, LogOut, Trophy, TrendingUp, X, Medal, BookOpen } from 'lucide-react';
import { recalculateAllScores } from '../../utils/tri/calculateTRI';

interface StudentDashboardProps {
  students: Student[];
  schools: School[];
  classes: Class[];
  exams: Exam[];
  submissions: ExamSubmission[];
  subjects: import('../../types').Subject[];
  skills: import('../../types').Skill[];
  onSelectCourse: (student: Student) => void;
  onLogout: () => void;
  onViewEvolution?: (student: Student) => void;
  onViewPlanner?: (student: Student) => void;
}

const StudentDashboard: React.FC<StudentDashboardProps> = ({ students, schools, classes, exams, submissions, subjects, skills, onSelectCourse, onLogout, onViewEvolution, onViewPlanner }) => {
  const [showRankingModal, setShowRankingModal] = useState(false);

  const getCourseInfo = (student: Student) => {
    const school = schools.find(s => s.id === student.schoolId);
    const cls = classes.find(c => c.id === student.classId);
    return { school, cls };
  };

  // ─── Global Ranking Position ───────────────────────────────────────────────
  const { globalRanking, rankingDetails } = useMemo(() => {
    const allStudentsAvgScores: Record<string, { totalScore: number; examCount: number }> = {};
    const closedExams = exams.filter(e => e.status === 'closed');

    closedExams.forEach(exam => {
      const results = recalculateAllScores(exam, submissions);
      results.forEach(res => {
        if (!allStudentsAvgScores[res.studentId]) {
          allStudentsAvgScores[res.studentId] = { totalScore: 0, examCount: 0 };
        }
        allStudentsAvgScores[res.studentId].totalScore += parseFloat(res.triScore);
        allStudentsAvgScores[res.studentId].examCount++;
      });
    });

    const rankingArray = Object.entries(allStudentsAvgScores)
      .map(([studentId, data]) => ({
        studentId,
        averageTRI: data.examCount > 0 ? data.totalScore / data.examCount : 0
      }))
      .sort((a, b) => b.averageTRI - a.averageTRI);

    // Find position of current user
    let bestRank = -1;
    let rankIndex = 1;
    let lastAvg = -1;
    let actualPosition = 1;
    for (const rank of rankingArray) {
      if (rank.averageTRI !== lastAvg) {
        actualPosition = rankIndex;
        lastAvg = rank.averageTRI;
      }
      if (students.some(s => s.id === rank.studentId)) {
        bestRank = bestRank === -1 ? actualPosition : Math.min(bestRank, actualPosition);
      }
      rankIndex++;
    }

    // Build per-school top-20 for modal
    const mySchoolIds = students.map(s => s.schoolId);
    const rankingDetails: Record<string, { position: number; studentId: string; name: string; averageTRI: number; schoolId: string }[]> = {};

    for (const schoolId of mySchoolIds) {
      const schoolStudents = rankingArray.filter(r => {
        const st = schools.find(sc => sc.id === schoolId);
        return st !== undefined;
      }).slice(0, 20).map((r, idx) => {
        const stu = [...students, ...[]].find(s => s.id === r.studentId);
        const allStudentsFromSchool = schools.find(sc => sc.id === schoolId);
        return {
          position: idx + 1,
          studentId: r.studentId,
          name: stu?.name || `Aluno ${r.studentId.slice(0, 4)}`,
          averageTRI: r.averageTRI,
          schoolId
        };
      });
      rankingDetails[schoolId] = schoolStudents;
    }

    return {
      globalRanking: bestRank > 0 ? bestRank : null,
      rankingDetails
    };
  }, [exams, submissions, students, schools]);

  // ─── Full global top-20 list ───────────────────────────────────────────────
  const globalTop20 = useMemo(() => {
    const closedExams = exams.filter(e => e.status === 'closed');
    const allStudentsAvgScores: Record<string, { totalScore: number; examCount: number }> = {};

    closedExams.forEach(exam => {
      const results = recalculateAllScores(exam, submissions);
      results.forEach(res => {
        if (!allStudentsAvgScores[res.studentId]) {
          allStudentsAvgScores[res.studentId] = { totalScore: 0, examCount: 0 };
        }
        allStudentsAvgScores[res.studentId].totalScore += parseFloat(res.triScore);
        allStudentsAvgScores[res.studentId].examCount++;
      });
    });

    // Group by schools that the current user is enrolled in
    const mySchoolIds = [...new Set(students.map(s => s.schoolId))];

    return mySchoolIds.map(schoolId => {
      const school = schools.find(s => s.id === schoolId);

      // All students from this school
      const schoolStudents = [...students].filter(st => st.schoolId === schoolId);
      const schoolStudentIds = new Set(schoolStudents.map(s => s.id));

      // Also gather all other students referenced by submissions for same-school exams
      const schoolExams = exams.filter(e => e.schoolId === schoolId && e.status === 'closed');
      const schoolExamIds = new Set(schoolExams.map(e => e.id));
      const allParticipantIds = new Set<string>();
      submissions.forEach(sub => {
        if (schoolExamIds.has(sub.examId)) allParticipantIds.add(sub.studentId);
      });

      const ranked = Object.entries(allStudentsAvgScores)
        .filter(([sid]) => allParticipantIds.has(sid))
        .map(([studentId, data]) => {
          const stu = students.find(s => s.id === studentId);
          return {
            studentId,
            name: stu?.name || `Aluno ${studentId.slice(0, 6)}`,
            averageTRI: data.examCount > 0 ? data.totalScore / data.examCount : 0,
            isSelf: students.some(s => s.id === studentId)
          };
        })
        .sort((a, b) => b.averageTRI - a.averageTRI)
        .slice(0, 20)
        .map((r, idx) => ({ ...r, position: idx + 1 }));

      return { schoolId, schoolName: school?.name || 'Curso', ranked };
    });
  }, [exams, submissions, students, schools]);

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-white font-bold">
              S
            </div>
            <h1 className="text-xl font-bold text-gray-900">SimuladosPro</h1>
          </div>
          <button
            onClick={onLogout}
            className="flex items-center gap-2 text-gray-500 hover:text-red-600 transition-colors text-sm font-medium"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Sair</span>
          </button>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full">
        {globalRanking !== null && (
          <button
            onClick={() => setShowRankingModal(true)}
            className="w-full mb-8 text-left bg-gradient-to-r from-yellow-500 to-amber-600 rounded-2xl p-5 sm:p-6 text-white shadow-lg flex items-center justify-between hover:from-yellow-600 hover:to-amber-700 transition-all group"
          >
            <div className="flex-1 min-w-0">
              <p className="text-yellow-100 font-medium text-xs sm:text-sm mb-1 uppercase tracking-wider">Ranking Global 2026</p>
              <h2 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
                <Trophy className="w-6 h-6 sm:w-8 sm:h-8 text-yellow-200" />
                Sua posição: {globalRanking}º
              </h2>
              <p className="text-yellow-50 mt-1 text-xs sm:text-sm">Clique para ver os Top 20 do seu curso</p>
            </div>
            <div className="hidden sm:block ml-4 shrink-0">
              <Trophy className="w-24 h-24 text-white opacity-20 group-hover:opacity-30 transition-opacity" />
            </div>
          </button>
        )}

        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900">Meus Cursos</h2>
          <p className="text-gray-600 mt-1">Selecione um curso para acessar seus simulados ou analisar sua evolução.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {students.map(student => {
            const { school, cls } = getCourseInfo(student);
            if (!school || !cls) return null;

            return (
              <div
                key={student.id}
                onClick={() => onSelectCourse(student)}
                className="bg-white rounded-2xl border border-gray-100 p-6 hover:shadow-lg hover:border-primary/30 transition-all cursor-pointer group relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                  <SchoolIcon className="w-24 h-24 text-primary transform rotate-12 translate-x-4 -translate-y-4" />
                </div>

                <div className="relative z-10 flex flex-col h-full">
                  <div className="flex items-start gap-4 mb-6">
                    <div className="w-14 h-14 bg-white rounded-xl flex items-center justify-center text-primary shrink-0 group-hover:bg-primary group-hover:text-white transition-all shadow-sm border border-gray-100 group-hover:border-primary overflow-hidden">
                      {school.logo ? (
                        <img src={school.logo} alt={school.name} className="w-full h-full object-contain p-1 group-hover:brightness-0 group-hover:invert transition-all" />
                      ) : (
                        <SchoolIcon className="w-7 h-7" />
                      )}
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-gray-900 group-hover:text-primary transition-colors">
                        {school.name}
                      </h3>
                      <div className="flex items-center gap-2 mt-2 text-gray-500">
                        <GraduationCap className="w-4 h-4" />
                        <span className="font-medium">{cls.name}</span>
                      </div>
                      <div className="mt-4 flex items-center text-xs font-medium text-gray-500 bg-gray-50 inline-flex px-2 py-1 rounded-md border border-gray-100">
                        Matrícula: {student.code}
                      </div>
                    </div>
                  </div>

                  <div className="mt-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onViewPlanner) onViewPlanner(student);
                      }}
                      className="flex-1 flex items-center justify-center gap-2 bg-orange-50 text-orange-700 hover:bg-orange-600 hover:text-white font-bold py-2.5 rounded-xl transition-colors border border-orange-100 hover:border-orange-600"
                    >
                      <BookOpen className="w-4 h-4" />
                      Planner de Estudos
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onViewEvolution) onViewEvolution(student);
                      }}
                      className="flex-1 flex items-center justify-center gap-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white font-bold py-2.5 rounded-xl transition-colors border border-indigo-100 hover:border-indigo-600"
                    >
                      <TrendingUp className="w-4 h-4" />
                      Ver Evolução
                    </button>
                    <button
                      onClick={() => onSelectCourse(student)}
                      className="flex-1 flex items-center justify-center gap-2 bg-gray-50 text-gray-700 group-hover:bg-primary group-hover:text-white font-bold py-2.5 rounded-xl transition-colors border border-gray-100 group-hover:border-primary"
                    >
                      Acessar Simulados
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* ─── Ranking Modal ─────────────────────────────────────────────────────── */}
      {showRankingModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-2xl sm:rounded-2xl shadow-2xl flex flex-col max-h-[92vh] sm:max-h-[85vh] rounded-t-2xl">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-yellow-500 to-amber-600 p-5 sm:rounded-t-2xl rounded-t-2xl">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-yellow-100 text-xs font-bold uppercase tracking-wider">Ranking Global</p>
                  <h2 className="text-white text-xl font-bold flex items-center gap-2 mt-1">
                    <Trophy className="w-5 h-5 text-yellow-200" />
                    Top 20 por Curso
                  </h2>
                </div>
                <button
                  onClick={() => setShowRankingModal(false)}
                  className="p-2 rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Content */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-6">
              {globalTop20.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  <Trophy className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <p className="font-medium">Nenhum simulado encerrado ainda</p>
                  <p className="text-sm mt-1">O ranking estará disponível após o encerramento de simulados.</p>
                </div>
              ) : (
                globalTop20.map(({ schoolId, schoolName, ranked }) => (
                  <div key={schoolId}>
                    <div className="flex items-center gap-2 mb-3">
                      <SchoolIcon className="w-4 h-4 text-primary" />
                      <h3 className="font-bold text-gray-800 text-base">{schoolName}</h3>
                    </div>
                    <div className="space-y-1.5">
                      {ranked.map(entry => {
                        const isSelf = entry.isSelf;
                        const isTop3 = entry.position <= 3;
                        const medalColors = ['text-yellow-500', 'text-gray-400', 'text-amber-600'];

                        return (
                          <div
                            key={entry.studentId}
                            className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-all ${isSelf
                              ? 'bg-primary/5 border-primary/30 ring-1 ring-primary/20'
                              : 'bg-white border-gray-100 hover:bg-gray-50'
                              }`}
                          >
                            {/* Position */}
                            <div className="w-8 flex-shrink-0 text-center">
                              {isTop3 ? (
                                <Medal className={`w-5 h-5 mx-auto ${medalColors[entry.position - 1]}`} />
                              ) : (
                                <span className="text-sm font-bold text-gray-400">{entry.position}º</span>
                              )}
                            </div>

                            {/* Avatar */}
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${isSelf ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600'}`}>
                              {entry.name.charAt(0).toUpperCase()}
                            </div>

                            {/* Name */}
                            <div className="flex-1 min-w-0">
                              <span className={`font-semibold text-sm truncate block ${isSelf ? 'text-primary' : 'text-gray-800'}`}>
                                {entry.name} {isSelf && <span className="text-xs font-bold text-primary">(você)</span>}
                              </span>
                            </div>

                            {/* TRI Score */}
                            <div className="text-right shrink-0">
                              <span className={`text-base font-bold ${isTop3 ? 'text-amber-600' : (isSelf ? 'text-primary' : 'text-gray-700')}`}>
                                {entry.averageTRI.toFixed(1)}
                              </span>
                              <span className="text-[10px] text-gray-400 block">média TRI</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentDashboard;
