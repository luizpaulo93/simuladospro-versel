import React from 'react';

export type ProfileType = 'aluno' | 'curso' | 'colab' | 'admin';

export interface ProfileOption {
  id: ProfileType;
  label: string;
  icon: React.ReactNode;
}

export interface School {
  id: string;
  name: string;
  login: string;
  password?: string; // Optional for display, kept for creation
  studentCount: number;
  maxStudents: number;
  expirationDate: string;
  daysRemaining: number;
  status: 'active' | 'blocked';
  createdAt: string;
  collaboratorId?: string; // Link to collaborator
  logo?: string;
}

export interface Class {
  id: string;
  schoolId: string;
  name: string;
  studentCount: number;
}

export interface Student {
  id: string;
  schoolId: string;
  classId: string;
  className?: string; // Helper for display
  name: string;
  code: string; // Generated: ABC1234
  cpf?: string; // Optional
  phone?: string; // Optional, format: 05591980461223 (international + area + number)
  birthDate?: string; // Optional, DD/MM/YYYY
  createdAt: string;
}

export interface Exam {
  id: string;
  schoolId: string;
  title: string;
  type: 'CN' | 'CH' | 'LI' | 'MA' | 'ENEM1' | 'ENEM2' | 'CESUPA' | 'LIVRE';
  date: string;
  classIds: string[]; // Assigned classes
  questionCount: number;
  status: 'active' | 'closed';
  answerKey: Record<number, string>; // Map question number to answer (A-E)
  deliveryCount?: number; // Mock stat
  questionTopics?: Record<number, {
    area: string;
    disciplines: string[];
    subjectId: string;
    customSubject?: string;
    skillId?: string;
    imageUrls?: string[];
  }>;
}

export interface ExamSubmission {
  id: string;
  examId: string;
  studentId: string;
  answers: Record<number, string>; // { 1: "A", 2: "C" ... }
  submittedAt: string;
  startedAt?: string;       // ISO timestamp when Cronômetro was clicked
  totalTimeSeconds?: number; // total exam duration in seconds
}

export interface Collaborator {
  id: string;
  name: string;
  login: string;
  password?: string;
  status: 'active' | 'blocked';
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  action: string;
  target: string;
  timestamp: string;
  type: 'success' | 'warning' | 'danger' | 'info';
}

export interface Subject {
  id: string;
  name: string;
  area: string; // e.g., "Ciências da Natureza"
  discipline: string; // e.g., "Biologia"
}

export interface Skill {
  id: string;
  code: string; // e.g., "EM13LGG102"
  description: string;
  area: string; // Link to Knowledge Area
  competence?: string; // e.g. "Competência de área 1 - Aplicar as tecnologias..."
}