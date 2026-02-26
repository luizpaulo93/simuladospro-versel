import { Exam, ExamSubmission } from '../../types';

export interface TRIQuestionData {
  qNum: number;
  isCorrect: boolean;
  difficultyLabel: 'FÁCIL' | 'MÉDIA' | 'DIFÍCIL';
  hitRate: number; // 0 to 100 — used for continuous coherence weight
}

export interface QuestionStatistic {
  qNum: number;
  correctCount: number;
  totalAttempts: number;
  hitRate: number; // 0 to 100
  difficultyLabel: 'FÁCIL' | 'MÉDIA' | 'DIFÍCIL';
  alternativesDistribution: Record<string, number>; // e.g. { 'A': 10, 'B': 50, ... }
}

export interface StudentResultProcessed {
  studentId: string;
  rawScore: number; // Acertos brutos
  triScore: string; // Nota calculada
  pedagogicalCoherence: number; // 0 to 100
  questions: TRIQuestionData[]; // Detalhe questão a questão
}

// Mapeamento das tabelas ENEM 2024 fornecidas
// Formato: { [Acertos]: { min: number, mean: number, max: number } }
type TRITableRow = { min: number, mean: number, max: number };
type TRITable = Record<number, TRITableRow>;

const TRI_DATA: Record<string, TRITable> = {
  // LINGUAGENS
  'LI': {
    1: { min: 327.3, mean: 337.3, max: 341.1 },
    2: { min: 336.3, mean: 346.3, max: 351.1 },
    3: { min: 345.3, mean: 355.3, max: 361.1 },
    4: { min: 354.3, mean: 364.3, max: 371.1 },
    5: { min: 363.3, mean: 373.3, max: 381.1 },
    6: { min: 372.3, mean: 382.3, max: 391.1 },
    7: { min: 381.3, mean: 391.3, max: 401.2 },
    8: { min: 399.0, mean: 400.3, max: 411.2 },
    9: { min: 406.5, mean: 409.3, max: 421.2 },
    10: { min: 414.0, mean: 418.3, max: 431.2 },
    11: { min: 421.5, mean: 427.2, max: 441.2 },
    12: { min: 429.0, mean: 436.2, max: 451.3 },
    13: { min: 436.5, mean: 445.2, max: 461.3 },
    14: { min: 444.0, mean: 454.2, max: 471.3 },
    15: { min: 451.5, mean: 463.2, max: 481.3 },
    16: { min: 478.9, mean: 487.9, max: 493.3 },
    17: { min: 477.6, mean: 488.7, max: 498.3 },
    18: { min: 513.8, mean: 513.8, max: 513.8 },
    19: { min: 465.2, mean: 465.2, max: 465.2 },
    20: { min: 490.8, mean: 532.6, max: 596.4 },
    21: { min: 502.7, mean: 525.0, max: 556.0 },
    22: { min: 518.6, mean: 533.3, max: 562.8 },
    23: { min: 519.2, mean: 541.8, max: 550.1 },
    24: { min: 524.1, mean: 548.6, max: 568.8 },
    25: { min: 544.7, mean: 557.1, max: 574.1 },
    26: { min: 543.7, mean: 566.1, max: 594.6 },
    27: { min: 545.6, mean: 568.5, max: 621.2 },
    28: { min: 554.3, mean: 577.3, max: 597.0 },
    29: { min: 532.9, mean: 576.3, max: 612.0 },
    30: { min: 553.9, mean: 588.3, max: 621.3 },
    31: { min: 568.3, mean: 597.2, max: 633.5 },
    32: { min: 533.3, mean: 601.7, max: 649.0 },
    33: { min: 574.3, mean: 610.5, max: 650.7 },
    34: { min: 556.7, mean: 618.6, max: 690.4 },
    35: { min: 560.9, mean: 626.7, max: 730.8 },
    36: { min: 570.6, mean: 634.8, max: 666.8 },
    37: { min: 585.6, mean: 646.1, max: 683.9 },
    38: { min: 575.0, mean: 654.2, max: 699.2 },
    39: { min: 619.6, mean: 665.8, max: 701.5 },
    40: { min: 633.9, mean: 678.2, max: 710.1 },
    41: { min: 630.9, mean: 690.4, max: 740.2 },
    42: { min: 665.5, mean: 709.3, max: 748.6 },
    43: { min: 684.1, mean: 726.6, max: 795.8 },
    44: { min: 707.0, mean: 753.0, max: 777.4 },
    45: { min: 795.8, mean: 795.8, max: 795.8 },
  },
  // CIÊNCIAS HUMANAS
  'CH': {
    1: { min: 362.9, mean: 345.8, max: 352.3 },
    2: { min: 370.6, mean: 355.6, max: 362.9 },
    3: { min: 378.3, mean: 365.3, max: 373.5 },
    4: { min: 386.1, mean: 375.1, max: 384.1 },
    5: { min: 393.8, mean: 384.8, max: 394.7 },
    6: { min: 401.6, mean: 394.6, max: 405.3 },
    7: { min: 409.3, mean: 404.3, max: 415.9 },
    8: { min: 417.0, mean: 414.1, max: 426.5 },
    9: { min: 424.8, mean: 423.8, max: 437.1 },
    10: { min: 432.5, mean: 433.6, max: 447.7 },
    11: { min: 440.3, mean: 443.4, max: 458.3 },
    12: { min: 448.0, mean: 453.1, max: 468.9 },
    13: { min: 455.7, mean: 462.9, max: 479.5 },
    14: { min: 463.5, mean: 472.6, max: 490.1 },
    15: { min: 471.2, mean: 482.4, max: 500.7 },
    16: { min: 505.8, mean: 505.8, max: 505.8 },
    17: { min: 511.5, mean: 523.0, max: 532.2 },
    18: { min: 512.4, mean: 528.0, max: 544.7 },
    19: { min: 492.1, mean: 526.6, max: 561.3 },
    20: { min: 508.1, mean: 538.0, max: 555.5 },
    21: { min: 522.9, mean: 543.2, max: 561.6 },
    22: { min: 558.3, mean: 563.7, max: 567.3 },
    23: { min: 536.7, mean: 563.6, max: 580.1 },
    24: { min: 546.6, mean: 565.9, max: 597.8 },
    25: { min: 534.0, mean: 571.6, max: 599.1 },
    26: { min: 562.5, mean: 588.4, max: 637.7 },
    27: { min: 571.3, mean: 595.5, max: 625.7 },
    28: { min: 550.2, mean: 600.0, max: 664.0 },
    29: { min: 561.6, mean: 603.1, max: 623.3 },
    30: { min: 591.0, mean: 617.0, max: 637.3 },
    31: { min: 596.8, mean: 627.6, max: 658.2 },
    32: { min: 596.6, mean: 633.2, max: 698.0 },
    33: { min: 592.4, mean: 640.9, max: 671.0 },
    34: { min: 562.1, mean: 651.2, max: 684.7 },
    35: { min: 587.0, mean: 661.3, max: 698.5 },
    36: { min: 624.5, mean: 670.4, max: 699.9 },
    37: { min: 617.5, mean: 682.8, max: 717.5 },
    38: { min: 598.8, mean: 694.7, max: 787.2 },
    39: { min: 625.3, mean: 707.5, max: 748.2 },
    40: { min: 660.0, mean: 722.0, max: 762.4 },
    41: { min: 665.5, mean: 736.9, max: 778.0 },
    42: { min: 688.7, mean: 754.3, max: 808.2 },
    43: { min: 677.6, mean: 773.8, max: 808.2 },
    44: { min: 758.2, mean: 797.9, max: 817.4 },
    45: { min: 819.7, mean: 819.7, max: 819.7 },
  },
  // CIÊNCIAS DA NATUREZA
  'CN': {
    1: { min: 332.1, mean: 385.4, max: 428.5 },
    2: { min: 343.1, mean: 396.4, max: 439.3 },
    3: { min: 354.1, mean: 407.4, max: 450.1 },
    4: { min: 365.1, mean: 418.4, max: 461.0 },
    5: { min: 376.1, mean: 429.4, max: 471.9 },
    6: { min: 387.1, mean: 440.4, max: 482.7 },
    7: { min: 398.1, mean: 451.4, max: 493.6 },
    8: { min: 409.1, mean: 462.4, max: 504.5 },
    9: { min: 420.1, mean: 473.4, max: 515.3 },
    10: { min: 431.1, mean: 484.4, max: 526.1 },
    11: { min: 442.1, mean: 495.3, max: 537.0 },
    12: { min: 453.1, mean: 506.3, max: 547.8 },
    13: { min: 464.1, mean: 517.2, max: 558.7 },
    14: { min: 475.1, mean: 528.1, max: 569.6 },
    15: { min: 486.1, mean: 539.0, max: 580.5 },
    16: { min: 497.1, mean: 549.9, max: 591.3 },
    17: { min: 511.0, mean: 563.7, max: 674.8 },
    18: { min: 547.5, mean: 580.9, max: 611.0 },
    19: { min: 547.7, mean: 592.2, max: 625.9 },
    20: { min: 541.9, mean: 595.6, max: 633.8 },
    21: { min: 545.6, mean: 603.7, max: 631.7 },
    22: { min: 562.1, mean: 612.7, max: 648.0 },
    23: { min: 585.3, mean: 623.8, max: 655.9 },
    24: { min: 516.1, mean: 629.4, max: 655.9 },
    25: { min: 560.6, mean: 636.1, max: 681.9 },
    26: { min: 516.7, mean: 643.0, max: 669.8 },
    27: { min: 549.8, mean: 650.1, max: 681.2 },
    28: { min: 594.1, mean: 656.7, max: 683.9 },
    29: { min: 610.8, mean: 665.4, max: 704.7 },
    30: { min: 622.5, mean: 673.8, max: 766.8 },
    31: { min: 644.6, mean: 681.4, max: 705.5 },
    32: { min: 623.6, mean: 689.1, max: 720.7 },
    33: { min: 641.6, mean: 698.6, max: 730.7 },
    34: { min: 652.7, mean: 708.8, max: 740.6 },
    35: { min: 646.0, mean: 716.1, max: 751.6 },
    36: { min: 652.5, mean: 727.1, max: 754.2 },
    37: { min: 689.2, mean: 737.0, max: 770.8 },
    38: { min: 650.5, mean: 746.7, max: 784.3 },
    39: { min: 730.7, mean: 762.2, max: 799.2 },
    40: { min: 709.3, mean: 775.2, max: 805.9 },
    41: { min: 755.6, mean: 790.9, max: 818.0 },
    42: { min: 767.1, mean: 812.5, max: 844.5 },
    43: { min: 801.9, mean: 836.7, max: 854.0 },
    44: { min: 867.2, mean: 867.2, max: 867.2 },
    45: { min: 900.0, mean: 900.0, max: 900.0 }, // Fallback for 45 in CN if missing
  },
  // MATEMÁTICA
  'MA': {
    1: { min: 343.3, mean: 458.4, max: 506.5 },
    2: { min: 355.6, mean: 469.1, max: 516.7 },
    3: { min: 367.8, mean: 479.8, max: 526.9 },
    4: { min: 380.0, mean: 490.5, max: 537.0 },
    5: { min: 392.3, mean: 501.2, max: 547.2 },
    6: { min: 404.5, mean: 511.9, max: 557.4 },
    7: { min: 416.8, mean: 522.6, max: 567.6 },
    8: { min: 429.0, mean: 533.3, max: 577.8 },
    9: { min: 441.2, mean: 544.0, max: 587.9 },
    10: { min: 453.5, mean: 554.7, max: 598.1 },
    11: { min: 465.7, mean: 565.4, max: 608.3 },
    12: { min: 477.9, mean: 576.1, max: 618.5 },
    13: { min: 490.2, mean: 586.8, max: 628.7 },
    14: { min: 502.4, mean: 597.5, max: 638.8 },
    15: { min: 514.6, mean: 608.2, max: 649.0 },
    16: { min: 572.2, mean: 625.9, max: 657.1 },
    17: { min: 499.6, mean: 617.9, max: 678.0 },
    18: { min: 559.0, mean: 650.5, max: 695.6 },
    19: { min: 490.0, mean: 655.9, max: 686.8 },
    20: { min: 579.4, mean: 666.3, max: 717.5 },
    21: { min: 644.3, mean: 686.7, max: 713.2 },
    22: { min: 620.9, mean: 688.3, max: 716.8 },
    23: { min: 678.4, mean: 705.8, max: 720.7 },
    24: { min: 599.4, mean: 707.3, max: 746.0 },
    25: { min: 612.7, mean: 716.8, max: 754.2 },
    26: { min: 678.5, mean: 725.2, max: 752.2 },
    27: { min: 679.0, mean: 736.7, max: 765.3 },
    28: { min: 699.0, mean: 742.9, max: 770.0 },
    29: { min: 719.3, mean: 753.3, max: 773.8 },
    30: { min: 730.6, mean: 762.0, max: 814.7 },
    31: { min: 696.1, mean: 771.4, max: 796.1 },
    32: { min: 622.6, mean: 778.5, max: 820.9 },
    33: { min: 742.0, mean: 791.1, max: 814.6 },
    34: { min: 702.5, mean: 800.8, max: 840.1 },
    35: { min: 716.1, mean: 809.8, max: 852.2 },
    36: { min: 712.9, mean: 820.1, max: 849.8 },
    37: { min: 775.8, mean: 833.4, max: 909.7 },
    38: { min: 779.6, mean: 842.4, max: 875.6 },
    39: { min: 775.1, mean: 856.6, max: 890.5 },
    40: { min: 824.4, mean: 870.3, max: 896.9 },
    41: { min: 822.0, mean: 885.3, max: 911.4 },
    42: { min: 848.8, mean: 902.6, max: 931.2 },
    43: { min: 881.2, mean: 919.7, max: 940.6 },
    44: { min: 904.9, mean: 938.1, max: 951.8 },
    45: { min: 961.9, mean: 961.9, max: 979.9 },
  }
};

const getSubjectKey = (examType: string): string => {
  if (examType === 'LI' || examType === 'ENEM1') return 'LI';
  if (examType === 'CH') return 'CH';
  if (examType === 'CN') return 'CN';
  if (examType === 'MA' || examType === 'ENEM2') return 'MA';
  return 'LI';
};

export const getDifficultyFromHitRate = (hitRate: number): 'FÁCIL' | 'MÉDIA' | 'DIFÍCIL' => {
  if (hitRate > 65) return 'FÁCIL';
  if (hitRate > 29) return 'MÉDIA';
  return 'DIFÍCIL';
};

/**
 * Calcula estatísticas globais da prova com base em TODAS as entregas.
 * Retorna um mapa onde a chave é o número da questão e o valor é a estatística.
 */
export const calculateExamStatistics = (exam: Exam, allSubmissions: ExamSubmission[]): Record<number, QuestionStatistic> => {
  const stats: Record<number, QuestionStatistic> = {};
  const submissionsForExam = allSubmissions.filter(s => s.examId === exam.id);
  const totalSubmissions = submissionsForExam.length;

  // Se ninguém entregou ainda, retorna vazio ou padrão
  if (totalSubmissions === 0) return stats;

  for (let i = 1; i <= exam.questionCount; i++) {
    let correctCount = 0;
    const correctAnswer = exam.answerKey ? exam.answerKey[i] : undefined;
    const distribution: Record<string, number> = { 'A': 0, 'B': 0, 'C': 0, 'D': 0, 'E': 0 };

    submissionsForExam.forEach(sub => {
      const studentAnswer = sub.answers[i];
      if (studentAnswer === correctAnswer) {
        correctCount++;
      }
      if (studentAnswer && distribution[studentAnswer] !== undefined) {
        distribution[studentAnswer]++;
      }
    });

    const hitRate = (correctCount / totalSubmissions) * 100;

    // Convert counts to percentages in distribution
    const alternativesDistribution: Record<string, number> = {};
    for (const key in distribution) {
      alternativesDistribution[key] = (distribution[key] / totalSubmissions) * 100;
    }

    stats[i] = {
      qNum: i,
      correctCount,
      totalAttempts: totalSubmissions,
      hitRate,
      difficultyLabel: getDifficultyFromHitRate(hitRate),
      alternativesDistribution
    };
  }

  return stats;
};

/**
 * Calcula a nota TRI de UM aluno usando as estatísticas GLOBAIS calculadas previamente.
 */
export const calculateStudentScoreWithStats = (
  studentAnswers: Record<number, string>,
  exam: Exam,
  questionStats: Record<number, QuestionStatistic>
): StudentResultProcessed => {

  // 1. Montar array de questões com hitRate real baseado na estatística global
  const triQuestions: TRIQuestionData[] = [];
  let rawScore = 0;

  for (let i = 1; i <= exam.questionCount; i++) {
    const isCorrect = exam.answerKey ? studentAnswers[i] === exam.answerKey[i] : false;
    if (isCorrect) rawScore++;

    // Se não tiver estatística (ninguém fez a prova ou erro), assume hitRate 50 (neutro)
    const stat = questionStats[i];
    const difficulty = stat ? stat.difficultyLabel : 'MÉDIA';
    const hitRate = stat ? stat.hitRate : 50;

    triQuestions.push({
      qNum: i,
      isCorrect,
      difficultyLabel: difficulty,
      hitRate
    });
  }

  // 2. Calcular TRI usando a lógica com pesos contínuos de hitRate
  const { score, coherence } = calculateTRIScore(triQuestions, exam.type);

  return {
    studentId: '', // Será preenchido fora
    rawScore,
    triScore: score,
    pedagogicalCoherence: coherence,
    questions: triQuestions
  };
};

/**
 * Função Mestra: Recebe todas as entregas e retorna os resultados TRI recalculados para TODOS os alunos.
 */
export const recalculateAllScores = (exam: Exam, allSubmissions: ExamSubmission[]): StudentResultProcessed[] => {
  // 1. Calcular estatísticas globais (Taxa de acerto de cada questão muda conforme mais gente entrega)
  const stats = calculateExamStatistics(exam, allSubmissions);

  const submissionsForExam = allSubmissions.filter(s => s.examId === exam.id);

  // 2. Recalcular nota de cada aluno com base nas novas estatísticas
  return submissionsForExam.map(sub => {
    const result = calculateStudentScoreWithStats(sub.answers, exam, stats);
    result.studentId = sub.studentId;
    return result;
  });
};

/**
 * Lógica Core de cálculo TRI (Mantida, mas agora alimentada por dados reais)
 */
export const calculateTRIScore = (questions: TRIQuestionData[], examType: string): { score: string, coherence: number } => {
  const subjectKey = getSubjectKey(examType);
  const table = TRI_DATA[subjectKey];

  if (!table) return { score: "---", coherence: 0 };

  const totalCorrect = questions.filter(q => q.isCorrect).length;

  if (totalCorrect === 0) return { score: "0.0", coherence: 0 };

  const lookupN = Math.min(totalCorrect, 45);
  const ref = table[lookupN];

  if (!ref) return { score: "---", coherence: 0 };

  // Coerência por peso contínuo: questões fáceis (% acerto alto) têm peso maior.
  // Lógica TRI/ENEM: acertar as fáceis é o esperado de um aluno competente.
  // Errar as fáceis e acertar as difíceis = padrão incoerente (chute) = penalização.
  //
  // peso(q) = hitRate / 100
  //   - q com 90% acerto → peso 0.90 (fácil, todos devem acertar)
  //   - q com 10% acerto → peso 0.10 (difícil, não é esperado acertar)
  //
  // Dois alunos com mesmo nº de acertos mas questões diferentes terão
  // somatórios de pesos distintos → notas TRI sempre diferentes.
  const totalPossibleWeight = questions.reduce((sum, q) => {
    const w = (q.hitRate ?? 50) / 100;
    return sum + w;
  }, 0);

  const studentWeightedScore = questions
    .filter(q => q.isCorrect)
    .reduce((sum, q) => {
      const w = (q.hitRate ?? 50) / 100;
      return sum + w;
    }, 0);

  let C = 1.0; // Coerência (C)
  if (totalPossibleWeight > 0) {
    C = studentWeightedScore / totalPossibleWeight;
  }

  // Mapeamento no intervalo [min, max] da tabela TRI
  let coherenceFactor = (C - 0.05) / 0.95;
  if (coherenceFactor < 0) coherenceFactor = 0;
  if (coherenceFactor > 1) coherenceFactor = 1;

  const score = ref.min + (ref.max - ref.min) * coherenceFactor;
  return {
    score: score.toFixed(1),
    coherence: C * 100
  };
};

// Deprecated mock calculator, but kept for compatibility if needed elsewhere
export const calculateClassTRIAverage = (numberOfStudents: number, questionCount: number, examType: string): string => {
  // This assumes random stats, useful only for placeholder UI before real data exists
  // Implementation preserved but generally superseded by real calculation above
  let totalScore = 0;
  for (let i = 0; i < numberOfStudents; i++) {
    const mockQuestions: TRIQuestionData[] = Array.from({ length: questionCount }, (_, idx) => {
      const hitRate = Math.floor(Math.random() * 100);
      const difficulty = getDifficultyFromHitRate(hitRate);
      // Chance de acerto proporcional ao hitRate (questões fáceis são mais acertadas)
      const chance = hitRate / 100;
      const isCorrect = Math.random() < chance;
      return { qNum: idx + 1, difficultyLabel: difficulty, hitRate, isCorrect };
    });
    totalScore += parseFloat(calculateTRIScore(mockQuestions, examType).score);
  }
  return (totalScore / (numberOfStudents || 1)).toFixed(1);
};
