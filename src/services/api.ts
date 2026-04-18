import { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  doc, 
  getDocs, 
  setDoc,
  deleteDoc,
  serverTimestamp,
  orderBy,
} from 'firebase/firestore';
import { 
  signInAnonymously,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup
} from 'firebase/auth';

// ... (rest of imports)

export const signInWithGoogle = async (roleIfNew: Role = 'student', accessKey?: string): Promise<User> => {
  const provider = new GoogleAuthProvider();
  try {
    const result = await signInWithPopup(auth, provider);
    const firebaseUser = result.user;
    
    // Check if user exists in Firestore
    const userDoc = await getDocs(query(collection(db, 'users'), where('email', '==', firebaseUser.email)));
    
    if (!userDoc.empty) {
      // Existing user: Sync ID and return
      let userData = userDoc.docs[0].data() as User;
      const oldId = userDoc.docs[0].id;
      
      if (oldId !== firebaseUser.uid) {
        userData = { ...userData, id: firebaseUser.uid };
        await setDoc(doc(db, 'users', firebaseUser.uid), userData);
      }
      return userData;
    } else {
      // New user: Validate role
      if (roleIfNew === 'teacher' && accessKey !== 'TEACHER2026') {
        // Sign out if role validation fails
        await auth.signOut();
        throw new Error('Invalid teacher access key');
      }

      const newUser: User = { 
        id: firebaseUser.uid, 
        name: firebaseUser.displayName || 'Unnamed User', 
        email: firebaseUser.email || '', 
        role: roleIfNew 
      };
      
      await setDoc(doc(db, 'users', firebaseUser.uid), newUser);
      return newUser;
    }
  } catch (err: any) {
    console.error('Google Sign-In Error:', err);
    if (err.code === 'auth/popup-blocked') {
      throw new Error('Sign-In popup was blocked by your browser. Please allow popups for this site.');
    }
    throw new Error(err.message || 'Google Sign-In failed');
  }
};
import { db, auth } from '../lib/firebase';
import { User, AttendanceRecord, AuthResponse, Role, Student, AppNotification } from '../types';
import { v4 as uuidv4 } from 'uuid';

export const useAttendance = (user: User | null) => {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;

    let attendanceUnsubscribe: () => void;
    let studentsUnsubscribe: () => void;
    let notificationsUnsubscribe: () => void;

    const startListeners = async () => {
      // Ensure we are actually authenticated and have a UID mapping
      const currentUser = auth.currentUser;
      if (!currentUser) return;

      setLoading(true);

      // Listen for notification updates
      const nq = query(collection(db, 'notifications'), orderBy('timestamp', 'desc'));
      notificationsUnsubscribe = onSnapshot(nq, 
        (snapshot) => {
          const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as AppNotification));
          setNotifications(docs);
        },
        (error) => {
          console.error("Notifications listener error:", error);
        }
      );

      // Listen for attendance updates
      let q = query(collection(db, 'attendance'), orderBy('timestamp', 'desc'));
      
      if (user.role === 'student') {
        q = query(
          collection(db, 'attendance'), 
          where('studentId', '==', user.id),
          orderBy('timestamp', 'desc')
        );
      }

      attendanceUnsubscribe = onSnapshot(q, 
        (snapshot) => {
          const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as AttendanceRecord));
          setRecords(docs);
          setLoading(false);
        },
        (error) => {
          console.error("Attendance listener error:", error);
          if (error.code === 'permission-denied') {
            // Log for debugging but don't crash
          }
        }
      );

      // Listen for student roster updates - ONLY for teachers
      if (user.role === 'teacher') {
        const sq = query(collection(db, 'students'), orderBy('addedAt', 'desc'));
        studentsUnsubscribe = onSnapshot(sq, 
          (snapshot) => {
            const docs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Student));
            setStudents(docs);
          },
          (error) => {
            console.error("Students listener error:", error);
          }
        );
      }
    };

    startListeners();

    return () => {
      if (attendanceUnsubscribe) attendanceUnsubscribe();
      if (studentsUnsubscribe) studentsUnsubscribe();
      if (notificationsUnsubscribe) notificationsUnsubscribe();
    };
  }, [user]);

  const addStudent = async (studentId: string, name: string, email: string) => {
    try {
      const id = uuidv4();
      await setDoc(doc(db, 'students', id), {
        id,
        studentId,
        name,
        email,
        addedAt: Date.now()
      });
    } catch (err) {
      console.error('Failed to add student', err);
      throw err;
    }
  };

  const notifyAttendance = async (data: { studentName: string; studentEmail: string; status: string; date: string; teacherName: string }) => {
    try {
      await fetch('/api/send-attendance-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });
    } catch (err) {
      console.error('Failed to send notification email', err);
    }
  };

  const deleteStudent = async (studentId: string) => {
    try {
      await deleteDoc(doc(db, 'students', studentId));
    } catch (err) {
      console.error('Failed to delete student', err);
      throw err;
    }
  };

  const addNotification = async (notif: Omit<AppNotification, 'id' | 'timestamp' | 'read'>) => {
    try {
      const id = uuidv4();
      await setDoc(doc(db, 'notifications', id), {
        id,
        ...notif,
        read: false,
        timestamp: Date.now()
      });
    } catch (err) {
      console.error('Failed to add notification', err);
    }
  };

  const markNotificationRead = async (id: string) => {
    try {
      await updateDoc(doc(db, 'notifications', id), { read: true });
    } catch (err) {
      console.error('Failed to mark notification read', err);
    }
  };

  const saveAttendance = async (newRecords: Partial<AttendanceRecord>[]) => {
    try {
      for (const record of newRecords) {
        // Find existing record for student on this date
        const q = query(
          collection(db, 'attendance'), 
          where('studentId', '==', record.studentId),
          where('date', '==', record.date)
        );
        const snapshot = await getDocs(q);
        
        const recordData = {
          ...record,
          timestamp: Date.now()
        };

        if (!snapshot.empty) {
          await updateDoc(doc(db, 'attendance', snapshot.docs[0].id), recordData);
        } else {
          await addDoc(collection(db, 'attendance'), {
            ...recordData,
            id: uuidv4()
          });
        }
      }
    } catch (err) {
      console.error('Failed to save attendance', err);
      throw err;
    }
  };

  return { records, students, notifications, loading, saveAttendance, addStudent, deleteStudent, notifyAttendance, addNotification, markNotificationRead };
};

export const login = async (email: string): Promise<AuthResponse> => {
  try {
    const q = query(collection(db, 'users'), where('email', '==', email));
    const snapshot = await getDocs(q);
    
    if (snapshot.empty) {
      throw new Error('User not found');
    }

    let userData = snapshot.docs[0].data() as User;
    const oldId = snapshot.docs[0].id;
    
    // Sign in anonymously
    let currentUid: string;
    try {
      const cred = await signInAnonymously(auth);
      currentUid = cred.user.uid;
    } catch (err: any) {
      if (err.code === 'auth/admin-restricted-operation') {
        throw new Error('Firebase Authentication is restricted. Please ensure "Anonymous Sign-in" is enabled in your Firebase Console (Authentication > Sign-in method).');
      }
      throw err;
    }

    // If the UID has changed (e.g. new session), sync the user document to the new UID
    // This ensures firestore.rules can find the user by request.auth.uid
    if (oldId !== currentUid) {
      const updatedUser = { ...userData, id: currentUid };
      await setDoc(doc(db, 'users', currentUid), updatedUser);
      // Optional: hide old doc or just leave it for this prototype
      userData = updatedUser;
    }
    
    return { user: userData, token: 'firebase-session' };
  } catch (err: any) {
    throw new Error(err.message || 'Login failed');
  }
};

export const signup = async (name: string, email: string, role: Role, accessKey?: string): Promise<AuthResponse> => {
  try {
    // Check if exists
    const q = query(collection(db, 'users'), where('email', '==', email));
    const snapshot = await getDocs(q);
    if (!snapshot.empty) {
      throw new Error('User already exists');
    }

    if (role === 'teacher' && accessKey !== 'TEACHER2026') {
      throw new Error('Invalid teacher access key');
    }

    // Sign in to get a UID
    let userId: string;
    try {
      const cred = await signInAnonymously(auth);
      userId = cred.user.uid;
    } catch (err: any) {
      if (err.code === 'auth/admin-restricted-operation') {
        throw new Error('Firebase Authentication is restricted. Please ensure "Anonymous Sign-in" is enabled in your Firebase Console (Authentication > Sign-in method).');
      }
      throw err;
    }

    const newUser: User = { id: userId, name, email, role };
    
    await setDoc(doc(db, 'users', userId), newUser);
    
    return { user: newUser, token: 'firebase-session' };
  } catch (err: any) {
    throw new Error(err.message || 'Signup failed');
  }
};
