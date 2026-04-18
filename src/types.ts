export type Role = 'teacher' | 'student';

export interface User {
  id: string;
  name: string;
  role: Role;
  email: string;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  studentName: string;
  date: string;
  status: 'present' | 'absent';
  timestamp: number;
}

export interface Student {
  id: string; // Internal Firestore ID
  studentId: string; // Custom Student ID (Roll Number)
  name: string;
  email: string;
  addedAt: number;
}

export interface AppNotification {
  id: string;
  type: 'system' | 'attendance' | 'warning';
  title: string;
  message: string;
  timestamp: number;
  read: boolean;
  recipientId?: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}
