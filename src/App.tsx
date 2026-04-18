import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, 
  Calendar, 
  CheckCircle2, 
  XCircle, 
  LogOut, 
  Search, 
  PieChart as PieChartIcon,
  ChevronRight,
  User as UserIcon,
  ArrowRight,
  LayoutDashboard,
  Settings,
  History,
  BarChart as BarChartIcon,
  Sun,
  Moon,
  FileText,
  Download,
  QrCode,
  Scan,
  Maximize2,
  Minimize2,
  X,
  Plus,
  Trash2,
  Filter,
  Users2,
  Menu,
  GraduationCap,
  Bell,
  Lock,
  ShieldCheck,
  AlertTriangle
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie
} from 'recharts';
import { User, AttendanceRecord, Role, Student, AppNotification } from './types';
import { useAttendance, login, signup, signInWithGoogle } from './services/api';
import { exportAttendancePDF } from './services/pdfService';
import { QRCodeSVG } from 'qrcode.react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { auth } from './lib/firebase';
import { signOut } from 'firebase/auth';

// --- Components ---

const QRScanner = ({ onScan, onClose }: { onScan: (data: string) => void; onClose: () => void }) => {
  useEffect(() => {
    const scanner = new Html5QrcodeScanner(
      "reader",
      { fps: 10, qrbox: { width: 250, height: 250 } },
      /* verbose= */ false
    );

    scanner.render(
      (decodedText) => {
        scanner.clear();
        onScan(decodedText);
      },
      (error) => {
        // Ignore errors as they are frequent during scanning
      }
    );

    return () => {
      scanner.clear().catch(err => console.error("Failed to clear scanner", err));
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-sidebar-bg rounded-3xl p-8 border border-border-main shadow-2xl max-w-sm w-full text-center relative overflow-hidden"
      >
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-text-muted hover:text-accent transition-colors z-10"
        >
          <X size={20} />
        </button>

        <div className="mb-6">
          <h3 className="text-xl font-bold text-text-main mb-2">Scan QR Code</h3>
          <p className="text-text-muted text-sm px-4">Focus the attendance QR code within the frame to mark your presence.</p>
        </div>

        <div id="reader" className="w-full rounded-2xl overflow-hidden border border-border-main bg-bg-main mb-6 aspect-square" />

        <div className="flex items-center gap-3 p-4 bg-bg-main rounded-xl border border-border-main text-left">
          <div className="bg-blue-50 dark:bg-blue-900/20 p-2 rounded-lg text-accent">
            <Scan size={20} />
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Camera</div>
            <div className="text-xs font-bold text-accent">Scanning active...</div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

const Sidebar = ({ user, activeTab, onTabChange, onLogout, isDark, onToggleTheme, isOpen, onClose }: { user: User; activeTab: string; onTabChange: (tab: string) => void; onLogout: () => void, isDark: boolean, onToggleTheme: () => void, isOpen: boolean, onClose: () => void }) => (
  <>
    {/* Mobile Overlay */}
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/60 z-[60] md:hidden backdrop-blur-sm"
        />
      )}
    </AnimatePresence>

    <aside className={`fixed inset-y-0 left-0 w-72 bg-sidebar-bg border-r border-border-main flex flex-col p-8 z-[70] transform transition-transform duration-500 cubic-bezier(0.4, 0, 0.2, 1) md:relative md:w-64 md:translate-x-0 md:flex md:min-h-screen md:shrink-0 md:sticky md:top-0 ${isOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'}`}>
      <div className="flex items-center justify-between mb-10">
        <div className="flex items-center gap-2.5 text-accent font-bold text-xl tracking-tighter">
          <div className="bg-accent/10 p-2 rounded-xl text-accent">
            <Users size={22} />
          </div>
          <span>AttendPro</span>
        </div>
        <div className="flex items-center gap-1">
          <button 
            onClick={onToggleTheme}
            className="p-2.5 rounded-xl hover:bg-bg-main text-text-muted transition-all active:scale-95"
            title="Toggle Theme"
          >
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button 
            onClick={onClose}
            className="md:hidden p-2.5 rounded-xl hover:bg-bg-main text-text-muted transition-all active:scale-95"
          >
            <X size={18} />
          </button>
        </div>
      </div>
      
      <nav className="flex-1 space-y-1.5 overflow-y-auto pr-2 custom-scrollbar">
        {(user.role === 'teacher' ? [
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'attendance', label: 'Attendance ✅', icon: CheckCircle2 },
          { id: 'students', label: 'Students ✅', icon: GraduationCap },
          { id: 'analytics', label: 'Analytics', icon: BarChartIcon },
          { id: 'reports', label: 'Reports ✅', icon: FileText },
          { id: 'notifications', label: 'Notifications', icon: Bell },
          { id: 'history', label: 'History', icon: History },
          { id: 'settings', label: 'Settings', icon: Settings },
        ] : [
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'notifications', label: 'Notifications', icon: Bell },
          { id: 'analytics', label: 'Analytics', icon: BarChartIcon },
          { id: 'history', label: 'History', icon: History },
          { id: 'settings', label: 'Settings', icon: Settings },
        ]).map((tab) => (
          <button 
            key={tab.id}
            onClick={() => { onTabChange(tab.id); onClose(); }}
            className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-[13px] transition-all duration-200 ${
              activeTab === tab.id 
                ? 'bg-accent/10 text-accent font-bold shadow-sm' 
                : 'text-text-muted hover:bg-bg-main font-medium hover:text-text-main'
            }`}
          >
            <tab.icon size={18} />
            {tab.label}
          </button>
        ))}
      </nav>

      <div className="mt-auto p-4 bg-bg-main/50 rounded-2xl flex items-center gap-3 border border-border-main">
        <div className="w-9 h-9 rounded-xl bg-accent/10 flex items-center justify-center font-bold text-sm text-accent">
          {user.name.charAt(0)}
        </div>
        <div className="overflow-hidden">
          <div className="text-[13px] font-bold text-text-main truncate tracking-tight">{user.name}</div>
          <div className="text-[9px] text-text-muted font-black uppercase tracking-[0.1em]">{user.role} Member</div>
        </div>
        <button 
          onClick={onLogout}
          className="ml-auto text-text-muted hover:text-danger-text transition-all p-2 hover:bg-danger-bg/20 rounded-lg active:scale-95"
        >
          <LogOut size={16} />
        </button>
      </div>
    </aside>
  </>
);

const Auth = ({ onAuth, isDark, onToggleTheme }: { onAuth: (user: User) => void, isDark: boolean, onToggleTheme: () => void }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<Role>('student');
  const [accessKey, setAccessKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const validateEmail = (email: string) => {
    return String(email)
      .toLowerCase()
      .match(
        /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
      );
  };

  const handleGoogleSignIn = async () => {
    setError('');
    
    if (!isLogin && role === 'teacher' && !accessKey) {
      setError('Teacher access key is required before Google Sign-In');
      return;
    }

    setLoading(true);
    try {
      const user = await signInWithGoogle(role, accessKey);
      onAuth(user);
    } catch (err: any) {
      setError(err.message || 'Google Sign-In failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!validateEmail(email)) {
      setError('Please enter a valid email address');
      return;
    }

    if (!isLogin && !name.trim()) {
      setError('Name is required for registration');
      return;
    }

    if (!isLogin && role === 'teacher' && !accessKey) {
      setError('Teacher access key is required');
      return;
    }

    setLoading(true);
    try {
      const { user } = isLogin ? await login(email) : await signup(name, email, role, accessKey);
      onAuth(user);
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-bg-main">
      {/* Left Pane - Branding & Image */}
      <div className="hidden lg:flex w-1/2 relative bg-accent overflow-hidden">
        <div className="absolute inset-0 bg-blue-600 mix-blend-multiply opacity-20" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
        
        <div className="relative z-10 p-16 flex flex-col h-full justify-between text-white">
          <div className="flex items-center gap-3 font-bold text-2xl tracking-tighter">
            <div className="bg-white/10 backdrop-blur-md p-2 rounded-xl">
              <Users size={32} />
            </div>
            <span>AttendPro</span>
          </div>

          <div className="max-w-md">
            <h1 className="text-6xl font-black leading-[0.9] tracking-tighter mb-6 uppercase">
              Tracking <br /> Future <br /> Success.
            </h1>
            <p className="text-lg text-blue-100 font-medium max-w-sm">
              The professional standard in student attendance management. Real-time insights, secure access, and beautiful reporting.
            </p>
          </div>

          <div className="flex items-center gap-4">
             <div className="flex -space-x-3">
               {[1,2,3,4].map(i => (
                 <div key={i} className="w-10 h-10 rounded-full border-2 border-accent bg-gray-200 overflow-hidden">
                   <img 
                    src={`https://picsum.photos/seed/student${i}/100/100`} 
                    alt="user" 
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                   />
                 </div>
               ))}
             </div>
             <span className="text-sm font-semibold text-blue-100">Joined by 2,000+ educators</span>
          </div>
        </div>

        <img 
          src="https://picsum.photos/seed/college_student/1920/1080" 
          alt="Professional student" 
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-50"
        />
      </div>

      {/* Right Pane - Auth Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-bg-main relative">
        <button 
          onClick={onToggleTheme}
          className="absolute top-8 right-8 p-3 rounded-2xl bg-sidebar-bg border border-border-main text-text-muted hover:text-accent transition-all shadow-sm"
        >
          {isDark ? <Sun size={20} /> : <Moon size={20} />}
        </button>

        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md"
        >
          <div className="mb-10 lg:hidden flex items-center gap-2 text-accent font-bold text-xl justify-center">
            <Users size={24} />
            <span>AttendPro</span>
          </div>

          <div className="mb-10 text-center lg:text-left">
            <h2 className="text-3xl font-bold text-text-main tracking-tight mb-2">
              {isLogin ? 'Sign In' : 'Create Account'}
            </h2>
            <p className="text-text-muted font-medium">
              {isLogin ? 'Access your tracking dashboard' : 'Join the growing educational community'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="p-4 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-xl text-sm font-bold flex items-center gap-3 border border-red-100 dark:border-red-900/30">
                <XCircle size={18} />
                {error}
              </div>
            )}

            {!isLogin && (
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-widest text-text-muted ml-1">Full Name</label>
                <input 
                  required
                  type="text" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-4 bg-sidebar-bg border border-border-main rounded-xl focus:ring-2 focus:ring-accent outline-none transition-all text-sm font-semibold"
                  placeholder="e.g. Dr. Jane Smith"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-widest text-text-muted ml-1">Email Address</label>
              <input 
                required
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-4 bg-sidebar-bg border border-border-main rounded-xl focus:ring-2 focus:ring-accent outline-none transition-all text-sm font-semibold"
                placeholder="jane@education.edu"
              />
            </div>

            {!isLogin && (
              <div className="grid grid-cols-2 gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => setRole('student')}
                  className={`flex flex-col items-center gap-2 p-3 rounded-xl border transition-all ${role === 'student' ? 'border-accent bg-blue-50 dark:bg-blue-900/20 text-accent' : 'border-border-main text-text-muted hover:border-accent/30'}`}
                >
                  <UserIcon size={20} />
                  <span className="font-bold text-[10px] uppercase tracking-wider">Student</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('teacher')}
                  className={`flex flex-col items-center gap-2 p-3 rounded-xl border transition-all ${role === 'teacher' ? 'border-accent bg-blue-50 dark:bg-blue-900/20 text-accent' : 'border-border-main text-text-muted hover:border-accent/30'}`}
                >
                  <Users size={20} />
                  <span className="font-bold text-[10px] uppercase tracking-wider">Teacher</span>
                </button>
              </div>
            )}

            {!isLogin && role === 'teacher' && (
              <div className="space-y-1.5 animate-in slide-in-from-top-2 duration-300">
                <label className="text-[10px] font-bold uppercase tracking-widest text-text-muted ml-1">Teacher Access Key</label>
                <input 
                  required
                  type="password" 
                  value={accessKey}
                  onChange={(e) => setAccessKey(e.target.value)}
                  className="w-full px-4 py-4 bg-sidebar-bg border border-border-main rounded-xl focus:ring-2 focus:ring-accent outline-none transition-all text-sm font-mono"
                  placeholder="••••••••"
                />
                <p className="text-[10px] text-text-muted italic ml-1">* Institutional verification key required (Try TEACHER2026)</p>
              </div>
            )}

            <button 
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-accent hover:opacity-90 disabled:opacity-50 text-white rounded-xl font-bold text-sm shadow-xl shadow-accent/20 transition-all flex items-center justify-center gap-2 mt-6 active:scale-[0.98]"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  {isLogin ? 'Enter Dashboard' : 'Join Professional Network'}
                  <ArrowRight size={18} />
                </>
              )}
            </button>
            <div className="relative my-8">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border-main"></span>
              </div>
              <div className="relative flex justify-center text-[10px] uppercase tracking-widest font-bold">
                <span className="bg-bg-main px-4 text-text-muted">Or continue with</span>
              </div>
            </div>

            <button 
              type="button"
              disabled={loading}
              onClick={handleGoogleSignIn}
              className="w-full py-4 bg-sidebar-bg hover:bg-bg-main border border-border-main text-text-main rounded-xl font-bold text-sm shadow-sm transition-all flex items-center justify-center gap-3 active:scale-[0.98]"
            >
              <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-5 h-5" />
              Sign in with Google
            </button>

            <div className="mt-8 text-center text-[11px] text-text-muted">
              <p>Having issues with Sign-In? <a href="https://console.firebase.google.com/" target="_blank" rel="noopener noreferrer" className="text-accent underline">Enable Anonymous Auth</a> in your Firebase Console.</p>
            </div>
          </form>

          <div className="mt-10 text-center">
            <button 
              onClick={() => setIsLogin(!isLogin)}
              className="text-[13px] font-semibold text-text-muted hover:text-accent transition-colors underline-offset-4 hover:underline"
            >
              {isLogin ? "Need access? Request registration" : "Already have access? Secure Sign In"}
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

const HistoryView = ({ user, records }: { user: User, records: AttendanceRecord[] }) => (
  <div className="flex-1 p-8 space-y-8 max-w-6xl mx-auto w-full">
    <header className="flex justify-between items-end">
      <div>
        <h1 className="text-3xl font-black text-text-main tracking-tight">Audit Logs</h1>
        <p className="text-text-muted text-sm font-medium mt-1">{user.role === 'teacher' ? 'System activity and modification history' : 'Complete log of your recorded sessions'}</p>
      </div>
      {user.role === 'student' && (
        <button 
          onClick={() => exportAttendancePDF(user, records, 'Personal Attendance History')}
          className="px-6 py-3 bg-sidebar-bg border border-border-main text-text-main rounded-2xl font-bold text-sm flex items-center gap-2 hover:bg-bg-main active:scale-95 transition-all shadow-sm"
        >
          <Download size={18} />
          Export History PDF
        </button>
      )}
    </header>
    <div className="bg-sidebar-bg rounded-3xl border border-border-main shadow-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-bg-main">
              <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted">Date</th>
              <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted">{user.role === 'teacher' ? 'Event' : 'Status'}</th>
              {user.role === 'teacher' && <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted text-right">Details</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-border-main">
            {records.sort((a,b) => b.timestamp - a.timestamp).map((record) => (
              <tr key={record.id} className="hover:bg-bg-main/50 transition-colors">
                <td className="px-8 py-6 text-sm font-bold text-text-main">
                  {new Date(record.date).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}
                </td>
                <td className="px-8 py-6">
                   <span className={`px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${record.status === 'present' ? 'bg-success-bg text-success-text' : 'bg-danger-bg text-danger-text'}`}>
                    {record.status}
                  </span>
                </td>
                {user.role === 'teacher' && (
                  <td className="px-8 py-6 text-right text-xs font-bold text-text-muted uppercase tracking-widest">
                    ID: {record.studentId.slice(0, 8)}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {records.length === 0 && (
           <div className="p-20 text-center text-text-muted font-black uppercase tracking-widest text-xs">No records found</div>
        )}
      </div>
    </div>
  </div>
);

const NotificationsView = ({ notifications, markNotificationRead }: { notifications: AppNotification[], markNotificationRead: (id: string) => void }) => (
  <div className="flex-1 p-8 space-y-8 max-w-6xl mx-auto w-full">
    <header>
      <h1 className="text-3xl font-black text-text-main tracking-tight">System Notifications</h1>
      <p className="text-text-muted text-sm font-medium mt-1">Real-time feedback and system alerts</p>
    </header>
    <div className="space-y-4">
      {notifications.length === 0 ? (
        <div className="bg-sidebar-bg p-20 rounded-3xl border border-dashed border-border-main text-center text-text-muted text-xs font-bold uppercase tracking-widest">
          No notifications yet
        </div>
      ) : (
        notifications.map(n => (
          <motion.div 
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            key={n.id} 
            className={`p-6 bg-sidebar-bg rounded-3xl border border-border-main flex gap-4 transition-all hover:shadow-md ${!n.read ? 'border-l-4 border-l-accent' : ''}`}
          >
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              n.type === 'warning' ? 'bg-danger-bg text-danger-text' : 
              n.type === 'attendance' ? 'bg-success-bg text-success-text' : 
              'bg-accent/10 text-accent'
            }`}>
              {n.type === 'warning' ? <AlertTriangle size={18} /> : 
               n.type === 'attendance' ? <CheckCircle2 size={18} /> : 
               <Bell size={18} />}
            </div>
            <div className="flex-1">
              <div className="flex justify-between items-start mb-1">
                <h4 className="font-bold text-text-main text-sm">{n.title}</h4>
                <span className="text-[10px] text-text-muted font-bold uppercase">{new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
              <p className="text-sm font-medium text-text-muted leading-relaxed">{n.message}</p>
              {!n.read && (
                <button 
                  onClick={() => markNotificationRead(n.id)}
                  className="text-[10px] font-black text-accent uppercase tracking-widest mt-3 hover:underline"
                >
                  Mark as Read
                </button>
              )}
            </div>
          </motion.div>
        )
      ))}
    </div>
  </div>
);

const SettingsView = ({ user, isDark, onToggleTheme }: { user: User, isDark: boolean, onToggleTheme: () => void }) => (
  <div className="flex-1 p-8 space-y-8 max-w-6xl mx-auto w-full">
    <header>
      <h1 className="text-3xl font-black text-text-main tracking-tight">System Settings</h1>
      <p className="text-text-muted text-sm font-medium mt-1">Configure your personal and institutional preferences</p>
    </header>
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
      <div className="bg-sidebar-bg rounded-3xl border border-border-main p-8 shadow-card">
        <h3 className="text-lg font-bold text-text-main mb-6 flex items-center gap-2">
          <ShieldCheck size={18} className="text-accent" />
          Security & Identity
        </h3>
        <div className="space-y-6">
           <div className="flex items-center justify-between">
              <div>
                 <div className="text-sm font-bold text-text-main">Multi-Factor Authentication</div>
                 <div className="text-[10px] text-text-muted font-bold uppercase">Strong identity verification</div>
              </div>
              <div className="w-10 h-6 bg-accent rounded-full relative p-1 cursor-not-allowed">
                 <div className="w-4 h-4 bg-white rounded-full translate-x-4 transition-transform" />
              </div>
           </div>
           <div className="flex items-center justify-between">
              <div>
                 <div className="text-sm font-bold text-text-main">Role: {user.role.toUpperCase()}</div>
                 <div className="text-[10px] text-text-muted font-bold uppercase mt-1">Institutional clearance: Level 1</div>
              </div>
              <Lock size={16} className="text-text-muted" />
           </div>
        </div>
      </div>
      <div className="bg-sidebar-bg rounded-3xl border border-border-main p-8 shadow-card">
        <h3 className="text-lg font-bold text-text-main mb-6 flex items-center gap-2">
          <Sun size={18} className="text-accent" />
          Appearance
        </h3>
        <div className="space-y-6">
           <div className="flex items-center justify-between">
              <div>
                 <div className="text-sm font-bold text-text-main text-capitalize">{isDark ? 'Dark Mode' : 'Light Mode'} Enabled</div>
                 <div className="text-[10px] text-text-muted font-bold uppercase mt-1">Dynamic high-contrast interface</div>
              </div>
              <button onClick={onToggleTheme} className="px-4 py-2 bg-bg-main border border-border-main rounded-xl text-[10px] font-black uppercase tracking-widest text-text-main hover:bg-sidebar-bg transition-colors">Toggle Theme</button>
           </div>
        </div>
      </div>
    </div>
  </div>
);

const TeacherDashboard = ({ user, activeTab, onTabChange, onShowNotification, isDark, onToggleTheme }: { user: User; activeTab: string, onTabChange: (tab: string) => void, onShowNotification: (msg: string) => void, isDark: boolean, onToggleTheme: () => void }) => {
  const { students, records, notifications, saveAttendance, addStudent, deleteStudent, notifyAttendance, addNotification, markNotificationRead } = useAttendance(user);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [search, setSearch] = useState('');
  const [showQrModal, setShowQrModal] = useState(false);
  const [pendingAttendance, setPendingAttendance] = useState<Record<string, 'present' | 'absent'>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [newStudentId, setNewStudentId] = useState('');
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentEmail, setNewStudentEmail] = useState('');
  const [reportFilter, setReportFilter] = useState({ studentId: '', startDate: '', endDate: '' });

  // Sync pending attendance when date or records change, but ONLY if not currently editing?
  // Actually, let's just use a local state that persists until "Save" is clicked.
  useEffect(() => {
    const staged: Record<string, 'present' | 'absent'> = {};
    students.forEach(s => {
      const existing = records.find(r => r.studentId === s.id && r.date === selectedDate);
      if (existing) staged[s.id] = existing.status;
    });
    setPendingAttendance(staged);
  }, [selectedDate, students, records]);

  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(search.toLowerCase()) || 
    s.studentId.toLowerCase().includes(search.toLowerCase())
  );

  const toggleStatus = (studentId: string, status: 'present' | 'absent') => {
    setPendingAttendance(prev => ({
      ...prev,
      [studentId]: status
    }));
  };

  const handleSaveAttendance = async () => {
    setIsSaving(true);
    try {
      const recordsToSave = Object.entries(pendingAttendance).map(([studentId, status]) => {
        const student = students.find(s => s.id === studentId);
        return {
          studentId,
          studentName: student?.name || 'Unknown',
          date: selectedDate,
          status: status as 'present' | 'absent'
        };
      });

      await saveAttendance(recordsToSave);
      onShowNotification('✅ Attendance marked successfully');
      
      // Post a system notification
      await addNotification({
        type: 'attendance',
        title: 'Attendance Saved',
        message: `Attendance for ${recordsToSave.length} students was successfully marked for ${selectedDate}.`,
        recipientId: user.id
      });
    } catch (err) {
      onShowNotification('❌ Failed to save attendance');
    } finally {
      setIsSaving(false);
    }
  };

  const markAllPresent = () => {
    const all: Record<string, 'present'> = {};
    students.forEach(s => all[s.id] = 'present');
    setPendingAttendance(prev => ({ ...prev, ...all }));
  };

  const getStatus = (studentId: string) => {
    return pendingAttendance[studentId];
  };

  const stats = useMemo(() => {
    const today = records.filter(r => r.date === selectedDate);
    return {
      total: students.length,
      present: today.filter(r => r.status === 'present').length,
      absent: today.filter(r => r.status === 'absent').length,
    };
  }, [records, students, selectedDate]);

  const lowAttendanceStudents = useMemo(() => {
    return students.map(s => {
      const sr = records.filter(r => r.studentId === s.id);
      const present = sr.filter(r => r.status === 'present').length;
      const percentage = sr.length ? Math.round((present / sr.length) * 100) : 100; // Assume 100% if no classes yet or they just joined
      return { ...s, percentage, present, total: sr.length };
    }).filter(s => s.total > 0 && s.percentage < 75);
  }, [students, records]);

  const DashboardView = () => (
    <div className="flex-1 p-8 space-y-8 max-w-6xl mx-auto w-full">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-black text-text-main tracking-tight">Overview</h1>
          <p className="text-text-muted text-sm font-medium mt-1">Real-time system snapshot for {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
        </div>
        <button 
          onClick={() => onTabChange('attendance')}
          className="px-6 py-3 bg-accent text-white rounded-2xl font-bold text-sm shadow-xl shadow-accent/20 flex items-center gap-2 hover:opacity-90 active:scale-95 transition-all"
        >
          <CheckCircle2 size={18} />
          Quick Mark Attendance
        </button>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 tracking-tight">
        {[
          { label: 'Total Enrolled', value: stats.total, icon: GraduationCap, color: 'text-accent' },
          { label: 'Present Today', value: stats.present, icon: CheckCircle2, color: 'text-success-text' },
          { label: 'Absent Today', value: stats.absent, icon: XCircle, color: 'text-danger-text' },
          { label: 'Presence Rate', value: `${stats.total ? Math.round((stats.present / stats.total) * 100) : 0}%`, icon: BarChartIcon, color: 'text-accent' },
        ].map((stat, i) => (
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            key={i} 
            className="bg-sidebar-bg p-6 rounded-3xl border border-border-main shadow-card"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className={`p-2 rounded-xl bg-bg-main ${stat.color}`}>
                <stat.icon size={18} />
              </div>
              <span className="text-[10px] font-black uppercase tracking-[0.15em] text-text-muted">{stat.label}</span>
            </div>
            <div className={`text-4xl font-black tracking-tighter ${stat.color}`}>{stat.value}</div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-sidebar-bg p-8 rounded-3xl border border-border-main shadow-card">
           <h3 className="text-xl font-bold text-text-main mb-6 flex items-center gap-2">
             <BarChartIcon size={20} className="text-accent" />
             Weekly Attendance Activity
           </h3>
           <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyChartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border-main)" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: 'var(--color-text-muted)', fontWeight: 600 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: 'var(--color-text-muted)', fontWeight: 600 }} />
                <Tooltip cursor={{ fill: 'var(--color-bg-main)' }} contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 8px 30px rgba(0,0,0,0.12)', backgroundColor: 'var(--color-sidebar-bg)', color: 'var(--color-text-main)' }} />
                <Bar dataKey="present" fill="var(--color-accent)" radius={[6, 6, 0, 0]} barSize={24} />
              </BarChart>
            </ResponsiveContainer>
           </div>
        </div>

        <div className="bg-sidebar-bg p-8 rounded-3xl border border-border-main shadow-card flex flex-col items-center justify-center text-center">
           <div className="h-[200px] w-full">
             <ResponsiveContainer width="100%" height="100%">
               <PieChart>
                 <Pie 
                   data={[
                     { name: 'Present', value: stats.present, color: 'var(--color-success-text)' },
                     { name: 'Absent', value: stats.absent || 0.1, color: 'var(--color-danger-text)' }
                   ]} 
                   innerRadius={60} 
                   outerRadius={80} 
                   paddingAngle={8} 
                   dataKey="value"
                 >
                   <Cell key="cell-0" fill="var(--color-success-text)" />
                   <Cell key="cell-1" fill="var(--color-danger-text)" />
                 </Pie>
                 <Tooltip />
               </PieChart>
             </ResponsiveContainer>
           </div>
           <h4 className="text-3xl font-black text-text-main tracking-tighter mt-4">{stats.total ? Math.round((stats.present / stats.total) * 100) : 0}% Attendance</h4>
           <p className="text-text-muted text-sm font-medium">Daily consistency metric</p>
        </div>
      </div>
    </div>
  );

  const AttendanceView = () => (
    <div className="flex-1 p-8 space-y-8 max-w-6xl mx-auto w-full">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-text-main tracking-tight">Daily Roll Call</h1>
          <p className="text-text-muted text-sm font-medium mt-1">Status management for {selectedDate}</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={markAllPresent}
            className="px-5 py-2.5 bg-success-bg text-success-text border border-success-text/20 rounded-2xl text-xs font-bold hover:bg-success-text/10 transition-all active:scale-95"
          >
            Mark All Present
          </button>
          <button 
            onClick={() => setShowQrModal(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-accent text-white rounded-2xl text-xs font-bold hover:opacity-90 transition-all shadow-lg shadow-accent/20 active:scale-95"
          >
            <QrCode size={16} />
            Generate QR
          </button>
          <div className="bg-sidebar-bg px-4 py-2.5 rounded-2xl border border-border-main flex items-center gap-2">
            <Calendar size={16} className="text-text-muted" />
            <input 
              type="date" 
              value={selectedDate} 
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent text-xs font-bold outline-none dark:invert"
            />
          </div>
        </div>
      </header>

      <div className="bg-sidebar-bg rounded-3xl border border-border-main shadow-card overflow-hidden">
        <div className="p-6 border-b border-border-main flex items-center justify-between">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" size={18} />
            <input 
              type="text" 
              placeholder="Filter students by name..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-bg-main border border-border-main rounded-2xl text-sm font-medium outline-none focus:ring-2 focus:ring-accent/20"
            />
          </div>
          <div className="text-xs font-bold text-text-muted px-4">
             {filteredStudents.length} Students Listed
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-bg-main">
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted">ID & Name</th>
                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted text-right">Attendance Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-main font-medium">
              {filteredStudents.map(student => {
                const status = getStatus(student.id);
                return (
                  <tr key={student.id} className="hover:bg-bg-main/50 transition-colors">
                    <td className="px-8 py-6">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center font-black text-xs text-accent uppercase">
                          {student.name.charAt(0)}
                        </div>
                        <div>
                          <div className="text-[14px] text-text-main font-bold">{student.name}</div>
                          <div className="text-[10px] font-mono text-text-muted mt-0.5 uppercase">ID: {student.id.slice(0, 8)}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="inline-flex bg-bg-main p-1 rounded-xl border border-border-main gap-1">
                        <button 
                          onClick={() => toggleStatus(student.id, 'present')}
                          className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${status === 'present' ? 'bg-success-text text-white shadow-lg shadow-success-text/20' : 'text-text-muted hover:text-text-main hover:bg-gray-100 dark:hover:bg-gray-800'}`}
                        >
                          Present
                        </button>
                        <button 
                          onClick={() => toggleStatus(student.id, 'absent')}
                          className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${status === 'absent' ? 'bg-danger-text text-white shadow-lg shadow-danger-text/20' : 'text-text-muted hover:text-text-main hover:bg-gray-100 dark:hover:bg-gray-800'}`}
                        >
                          Absent
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          
          <div className="p-8 border-t border-border-main bg-bg-main/50 flex justify-end">
            <button 
              onClick={handleSaveAttendance}
              disabled={isSaving}
              className="px-8 py-4 bg-accent text-white rounded-2xl font-bold text-sm shadow-xl shadow-accent/20 flex items-center gap-2 hover:opacity-90 active:scale-95 transition-all disabled:opacity-50"
            >
              {isSaving ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : <CheckCircle2 size={18} />}
              Save Attendance Session
            </button>
          </div>
          {filteredStudents.length === 0 && (
            <div className="p-20 text-center flex flex-col items-center">
              <div className="bg-bg-main p-6 rounded-full mb-4 text-text-muted">
                <Search size={40} />
              </div>
              <h3 className="font-black text-text-main mb-1">No Students Found</h3>
              <p className="text-text-muted text-sm font-medium">Try adjusting your search or add new students</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const StudentsView = () => (
    <div className="flex-1 p-8 space-y-8 max-w-6xl mx-auto w-full">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-black text-text-main tracking-tight">Roster Management</h1>
          <p className="text-text-muted text-sm font-medium mt-1">Managing {students.length} enrolled students</p>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-1 space-y-6">
          <div className="bg-sidebar-bg p-8 rounded-3xl border border-border-main shadow-card">
            <h3 className="text-lg font-bold text-text-main mb-6">Enroll New Student</h3>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-text-muted ml-0.5">Student ID (Roll No)</label>
                <input 
                  type="text" 
                  value={newStudentId}
                  onChange={(e) => setNewStudentId(e.target.value)}
                  placeholder="e.g. CS2024-001"
                  className="w-full px-4 py-4 bg-bg-main border border-border-main rounded-2xl text-sm font-bold focus:ring-2 focus:ring-accent/20 outline-none transition-all"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-text-muted ml-0.5">Full Name</label>
                <input 
                  type="text" 
                  value={newStudentName}
                  onChange={(e) => setNewStudentName(e.target.value)}
                  placeholder="e.g. Sahil Bhandalkar"
                  className="w-full px-4 py-4 bg-bg-main border border-border-main rounded-2xl text-sm font-bold focus:ring-2 focus:ring-accent/20 outline-none transition-all"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-widest text-text-muted ml-0.5">Email Address</label>
                <input 
                  type="email" 
                  value={newStudentEmail}
                  onChange={(e) => setNewStudentEmail(e.target.value)}
                  placeholder="e.g. sahil@example.com"
                  className="w-full px-4 py-4 bg-bg-main border border-border-main rounded-2xl text-sm font-bold focus:ring-2 focus:ring-accent/20 outline-none transition-all"
                />
              </div>
              <button 
                onClick={async () => {
                  if (!newStudentName || !newStudentEmail || !newStudentId) return;
                  await addStudent(newStudentId, newStudentName, newStudentEmail);
                  setNewStudentId('');
                  setNewStudentName('');
                  setNewStudentEmail('');
                  onShowNotification(`✅ Student ${newStudentName} enrolled successfully`);
                }}
                className="w-full py-4 bg-accent text-white rounded-2xl font-bold text-sm shadow-xl shadow-accent/20 flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.98] transition-all"
              >
                <Plus size={18} />
                Enroll Student
              </button>
            </div>
          </div>
          
          <div className="p-6 bg-accent/5 rounded-3xl border border-accent/10">
            <h4 className="font-bold text-accent mb-2 flex items-center gap-2">
              <Users2 size={16} />
              Resource Note
            </h4>
            <p className="text-xs text-text-muted font-medium leading-relaxed">
              Adding a student to the roster allows you to track their attendance. Registered accounts are handled separately.
            </p>
          </div>
        </div>

        <div className="md:col-span-2 bg-sidebar-bg rounded-3xl border border-border-main shadow-card overflow-hidden">
          <div className="p-6 border-b border-border-main flex items-center justify-between">
            <div className="relative w-full max-w-xs">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" size={16} />
              <input 
                type="text" 
                placeholder="Search roster..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-bg-main border border-border-main rounded-xl text-xs font-bold outline-none focus:ring-1 focus:ring-accent"
              />
            </div>
          </div>
          <table className="w-full text-left">
            <thead>
              <tr className="bg-bg-main">
                <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted">Student Details</th>
                <th className="px-8 py-4 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-main">
              {filteredStudents.map(student => (
                <tr key={student.id} className="hover:bg-bg-main/5 transition-colors">
                  <td className="px-8 py-5">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center font-bold text-xs text-accent uppercase">
                        {student.name.charAt(0)}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-text-main">{student.name}</div>
                        <div className="text-[10px] text-text-muted font-medium uppercase mt-0.5">ID: {student.studentId} • Joined {new Date(student.addedAt).toLocaleDateString()}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-5 text-right">
                    <button 
                      onClick={() => deleteStudent(student.id)}
                      className="p-2.5 text-text-muted hover:text-danger-text hover:bg-danger-bg/20 rounded-xl transition-all active:scale-95"
                    >
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {students.length === 0 && (
            <div className="p-16 text-center text-text-muted text-xs font-bold uppercase tracking-widest">
              No students enrolled yet
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const ReportsView = () => {
    const reportData = useMemo(() => {
      let data = records;
      if (reportFilter.studentId) data = data.filter(r => r.studentId === reportFilter.studentId);
      if (reportFilter.startDate) data = data.filter(r => r.date >= reportFilter.startDate);
      if (reportFilter.endDate) data = data.filter(r => r.date <= reportFilter.endDate);
      return data.sort((a,b) => b.timestamp - a.timestamp);
    }, [records, reportFilter]);

    const exportCSV = (data: any[]) => {
      const headers = ["Date", "Student Name", "Status"];
      const csvRows = data.map(r => `${r.date},"${r.studentName}",${r.status}`);
      const csvContent = [headers.join(","), ...csvRows].join("\n");
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `AttendPro_Report_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      onShowNotification("✅ CSV Report downloaded successfully");
    };

    const studentWiseStats = useMemo(() => {
      return students.map(s => {
        const sr = records.filter(r => r.studentId === s.id);
        const present = sr.filter(r => r.status === 'present').length;
        return {
          id: s.id,
          name: s.name,
          total: sr.length,
          present,
          percentage: sr.length ? Math.round((present / sr.length) * 100) : 0
        };
      }).sort((a,b) => b.percentage - a.percentage);
    }, [records, students]);

    return (
      <div className="flex-1 p-8 space-y-8 max-w-6xl mx-auto w-full">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h1 className="text-3xl font-black text-text-main tracking-tight">System Reports</h1>
            <p className="text-text-muted text-sm font-medium mt-1">Exportable aggregate data & filtering</p>
          </div>
          <div className="flex items-center gap-3">
             <button 
               onClick={() => exportCSV(reportData)}
               className="px-6 py-3 bg-sidebar-bg border border-border-main text-text-main rounded-2xl font-bold text-sm flex items-center gap-2 hover:bg-bg-main active:scale-95 transition-all shadow-sm"
             >
               <Download size={18} />
               Export CSV
             </button>
             <button 
               onClick={() => exportAttendancePDF(user, reportData, 'Custom Attendance Report')}
               className="px-6 py-3 bg-accent text-white rounded-2xl font-bold text-sm flex items-center gap-2 hover:opacity-90 active:scale-95 transition-all shadow-lg shadow-accent/20"
             >
               <FileText size={18} />
               Export PDF
             </button>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4 space-y-8">
            <div className="bg-sidebar-bg p-8 rounded-3xl border border-border-main shadow-card">
               <h3 className="text-lg font-bold text-text-main mb-6 flex items-center gap-2">
                 <Filter size={18} className="text-accent" />
                 Report Filters
               </h3>
               <div className="space-y-5">
                 <div className="space-y-1.5">
                   <label className="text-[10px] font-black uppercase tracking-widest text-text-muted">Date Range</label>
                   <input 
                     type="date" 
                     value={reportFilter.startDate} 
                     onChange={(e) => setReportFilter(prev => ({ ...prev, startDate: e.target.value }))}
                     className="w-full px-4 py-3 bg-bg-main border border-border-main rounded-xl text-xs font-bold outline-none dark:invert"
                   />
                 </div>
                 <div className="space-y-1.5">
                   <label className="text-[10px] font-black uppercase tracking-widest text-text-muted">Specific Student</label>
                   <select 
                     value={reportFilter.studentId}
                     onChange={(e) => setReportFilter(prev => ({ ...prev, studentId: e.target.value }))}
                     className="w-full px-4 py-3 bg-bg-main border border-border-main rounded-xl text-xs font-bold outline-none"
                   >
                     <option value="">All Students</option>
                     {students.map(s => (
                       <option key={s.id} value={s.id}>{s.name}</option>
                     ))}
                   </select>
                 </div>
                 <button 
                  onClick={() => setReportFilter({ studentId: '', startDate: '', endDate: '' })}
                  className="w-full py-3 text-[10px] font-black uppercase tracking-widest text-text-muted hover:text-accent transition-colors"
                 >
                   Reset All Filters
                 </button>
               </div>
            </div>

            <div className="bg-sidebar-bg p-8 rounded-3xl border border-border-main shadow-card">
              <h3 className="text-lg font-bold text-text-main mb-6">Student Leaders</h3>
              <div className="space-y-6">
                {studentWiseStats.slice(0, 5).map((s, i) => (
                  <div key={s.id} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-bg-main flex items-center justify-center font-bold text-[10px] text-text-muted">{i+1}</div>
                      <div className="text-xs font-bold text-text-main">{s.name}</div>
                    </div>
                    <div className="text-[10px] font-black text-success-text">{s.percentage}%</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 space-y-8">
             <div className="bg-sidebar-bg rounded-3xl border border-border-main shadow-card overflow-hidden">
                <div className="p-6 border-b border-border-main bg-bg-main/20">
                   <h3 className="font-bold text-text-main text-sm">Attendance Analysis Summary</h3>
                </div>
                <div className="overflow-x-auto">
                   <table className="w-full text-left">
                     <thead>
                       <tr className="bg-bg-main">
                         <th className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-text-muted">Student Name</th>
                         <th className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-text-muted">Total Classes</th>
                         <th className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-text-muted">Present Days</th>
                         <th className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-text-muted text-right">Attendance %</th>
                       </tr>
                     </thead>
                     <tbody className="divide-y divide-border-main">
                        {studentWiseStats.map(s => (
                          <tr key={s.id} className="hover:bg-bg-main/50 transition-colors">
                            <td className="px-8 py-5 text-sm font-bold text-text-main">{s.name}</td>
                            <td className="px-8 py-5 text-sm font-bold text-text-muted">{s.total}</td>
                            <td className="px-8 py-5 text-sm font-bold text-text-muted">{s.present}</td>
                            <td className="px-8 py-5 text-right">
                              <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${s.percentage < 75 ? 'bg-danger-bg text-danger-text' : 'bg-success-bg text-success-text'}`}>
                                {s.percentage}%
                              </span>
                            </td>
                          </tr>
                        ))}
                     </tbody>
                   </table>
                </div>
             </div>

             <div className="bg-sidebar-bg rounded-3xl border border-border-main shadow-card overflow-hidden">
                <div className="p-6 border-b border-border-main bg-bg-main/20">
                   <h3 className="font-bold text-text-main text-sm">Detailed Record Logs ({reportData.length})</h3>
                </div>
                <div className="overflow-x-auto h-[400px] overflow-y-auto custom-scrollbar">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-bg-main sticky top-0 z-10">
                      <th className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-text-muted">Date</th>
                      <th className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-text-muted">Student</th>
                      <th className="px-8 py-4 text-[10px] font-black uppercase tracking-widest text-text-muted text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-main">
                    {reportData.map(r => (
                      <tr key={r.id} className="hover:bg-bg-main/50 transition-colors">
                        <td className="px-8 py-5 text-xs font-bold text-text-muted">{r.date}</td>
                        <td className="px-8 py-5 text-sm font-bold text-text-main">{r.studentName}</td>
                        <td className="px-8 py-5 text-right">
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${r.status === 'present' ? 'bg-success-bg text-success-text' : 'bg-danger-bg text-danger-text'}`}>
                            {r.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
             </div>
          </div>
        </div>
      </div>
    </div>
    );
  };

  const NotificationsView = () => (
    <div className="flex-1 p-8 space-y-8 max-w-6xl mx-auto w-full">
      <header>
        <h1 className="text-3xl font-black text-text-main tracking-tight">System Notifications</h1>
        <p className="text-text-muted text-sm font-medium mt-1">Real-time feedback and system alerts</p>
      </header>
      <div className="space-y-4">
        {notifications.length === 0 ? (
          <div className="bg-sidebar-bg p-20 rounded-3xl border border-dashed border-border-main text-center text-text-muted text-xs font-bold uppercase tracking-widest">
            No notifications yet
          </div>
        ) : (
          notifications.map(n => (
            <motion.div 
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              key={n.id} 
              className={`p-6 bg-sidebar-bg rounded-3xl border border-border-main flex gap-4 transition-all hover:shadow-md ${!n.read ? 'border-l-4 border-l-accent' : ''}`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                n.type === 'warning' ? 'bg-danger-bg text-danger-text' : 
                n.type === 'attendance' ? 'bg-success-bg text-success-text' : 
                'bg-accent/10 text-accent'
              }`}>
                {n.type === 'warning' ? <AlertTriangle size={18} /> : 
                 n.type === 'attendance' ? <CheckCircle2 size={18} /> : 
                 <Bell size={18} />}
              </div>
              <div className="flex-1">
                <div className="flex justify-between items-start mb-1">
                  <h4 className="font-bold text-text-main text-sm">{n.title}</h4>
                  <span className="text-[10px] text-text-muted font-bold uppercase">{new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <p className="text-sm font-medium text-text-muted leading-relaxed">{n.message}</p>
                {!n.read && (
                  <button 
                    onClick={() => markNotificationRead(n.id)}
                    className="text-[10px] font-black text-accent uppercase tracking-widest mt-3 hover:underline"
                  >
                    Mark as Read
                  </button>
                )}
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );

  const HistoryView = () => (
    <div className="flex-1 p-8 space-y-8 max-w-6xl mx-auto w-full">
      <header>
        <h1 className="text-3xl font-black text-text-main tracking-tight">Audit Logs</h1>
        <p className="text-text-muted text-sm font-medium mt-1">System activity and modification history</p>
      </header>
      <div className="bg-sidebar-bg rounded-3xl border border-border-main p-8 shadow-card">
        <div className="flex flex-col items-center justify-center py-20 gap-4">
           <div className="w-16 h-16 bg-bg-main rounded-full flex items-center justify-center text-text-muted">
              <History size={32} />
           </div>
           <p className="text-text-muted text-xs font-black uppercase tracking-widest italic">Temporal indexing in progress...</p>
        </div>
      </div>
    </div>
  );

  const SettingsView = () => (
    <div className="flex-1 p-8 space-y-8 max-w-6xl mx-auto w-full">
      <header>
        <h1 className="text-3xl font-black text-text-main tracking-tight">System Settings</h1>
        <p className="text-text-muted text-sm font-medium mt-1">Configure your personal and institutional preferences</p>
      </header>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-sidebar-bg rounded-3xl border border-border-main p-8 shadow-card">
          <h3 className="text-lg font-bold text-text-main mb-6 flex items-center gap-2">
            <ShieldCheck size={18} className="text-accent" />
            Security & Identity
          </h3>
          <div className="space-y-6">
             <div className="flex items-center justify-between">
                <div>
                   <div className="text-sm font-bold text-text-main">Multi-Factor Authentication</div>
                   <div className="text-[10px] text-text-muted font-bold uppercase">Strong identity verification</div>
                </div>
                <div className="w-10 h-6 bg-accent rounded-full relative p-1 cursor-not-allowed">
                   <div className="w-4 h-4 bg-white rounded-full translate-x-4 transition-transform" />
                </div>
             </div>
             <div className="flex items-center justify-between">
                <div>
                   <div className="text-sm font-bold text-text-main">Role: {user.role.toUpperCase()}</div>
                   <div className="text-[10px] text-text-muted font-bold uppercase mt-1">Limited to institutional access</div>
                </div>
                <Lock size={16} className="text-text-muted" />
             </div>
          </div>
        </div>
        <div className="bg-sidebar-bg rounded-3xl border border-border-main p-8 shadow-card">
          <h3 className="text-lg font-bold text-text-main mb-6 flex items-center gap-2">
            <Sun size={18} className="text-accent" />
            Appearance
          </h3>
          <div className="space-y-6">
             <div className="flex items-center justify-between">
                <div>
                   <div className="text-sm font-bold text-text-main text-capitalize">{isDark ? 'Dark Mode' : 'Light Mode'} Enabled</div>
                   <div className="text-[10px] text-text-muted font-bold uppercase mt-1">Dynamic high-contrast interface</div>
                </div>
                <button onClick={onToggleTheme} className="px-4 py-2 bg-bg-main border border-border-main rounded-xl text-[10px] font-black uppercase tracking-widest text-text-main hover:bg-sidebar-bg transition-colors">Toggle</button>
             </div>
          </div>
        </div>
      </div>
    </div>
  );

  const weeklyChartData = useMemo(() => {
    const dates = Array.from(new Set(records.map(r => r.date))).sort().slice(-7);
    return dates.map((date: string) => ({
      date: new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      present: records.filter(r => r.date === date && r.status === 'present').length,
      absent: records.filter(r => r.date === date && r.status === 'absent').length,
    }));
  }, [records]);

  // Tab router
  return (
    <div className="flex-1 relative">
      <AnimatePresence>
        {showQrModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-sidebar-bg rounded-3xl p-8 border border-border-main shadow-2xl max-w-sm w-full text-center relative"
            >
              <button 
                onClick={() => setShowQrModal(false)}
                className="absolute top-4 right-4 p-2 text-text-muted hover:text-accent transition-colors"
              >
                <X size={20} />
              </button>
              
              <div className="mb-6">
                <h3 className="text-xl font-bold text-text-main mb-2">Session QR Code</h3>
                <p className="text-text-muted text-sm">Students can scan this to mark attendance for {selectedDate}</p>
              </div>

              <div className="bg-white p-6 rounded-2xl inline-block shadow-inner border border-gray-100 mb-6 transition-all transform hover:scale-105">
                <QRCodeSVG 
                  value={JSON.stringify({ date: selectedDate, teacher: user.name, secret: 'ATTENDPRO_SECURE_' + selectedDate })} 
                  size={200}
                  level="H"
                />
              </div>

              <div className="flex items-center gap-3 p-4 bg-bg-main rounded-2xl border border-border-main text-left">
                <div className="bg-blue-50 dark:bg-blue-900/20 p-2 rounded-xl text-accent">
                   <QrCode size={20} />
                </div>
                <div>
                   <div className="text-[10px] font-black uppercase tracking-widest text-text-muted">Status</div>
                   <div className="text-xs font-bold text-success-text flex items-center gap-1.5">
                     <span className="w-1.5 h-1.5 rounded-full bg-success-text animate-pulse" />
                     Live Tracking Active
                   </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        <motion.div
           key={activeTab}
           initial={{ opacity: 0, scale: 0.98 }}
           animate={{ opacity: 1, scale: 1 }}
           exit={{ opacity: 0, scale: 0.98 }}
           transition={{ duration: 0.2 }}
           className="min-h-screen"
        >
          {activeTab === 'dashboard' && <DashboardView />}
          {activeTab === 'attendance' && <AttendanceView />}
          {activeTab === 'students' && <StudentsView />}
          {activeTab === 'reports' && <ReportsView />}
          {activeTab === 'notifications' && <NotificationsView notifications={notifications} markNotificationRead={markNotificationRead} />}
          {activeTab === 'history' && <HistoryView user={user} records={records} />}
          {activeTab === 'settings' && <SettingsView user={user} isDark={isDark} onToggleTheme={onToggleTheme} />}
          {activeTab === 'analytics' && (
            <div className="flex-1 p-8 space-y-8 max-w-6xl mx-auto w-full">
               <h1 className="text-3xl font-black text-text-main">Performance Analytics</h1>
               {/* Advanced analytics can go here - inheriting from reports/dash */}
               <div className="bg-sidebar-bg p-8 rounded-3xl border border-border-main h-[500px]">
                 <ResponsiveContainer width="100%" height="100%">
                   <BarChart data={weeklyChartData}>
                     <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border-main)" />
                     <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'var(--color-text-muted)', fontWeight: 600 }} />
                     <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'var(--color-text-muted)', fontWeight: 600 }} />
                     <Tooltip cursor={{ fill: 'var(--color-bg-main)' }} contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 8px 30px rgba(0,0,0,0.12)', backgroundColor: 'var(--color-sidebar-bg)', color: 'var(--color-text-main)' }} />
                     <Bar dataKey="present" fill="var(--color-accent)" radius={[8, 8, 0, 0]} barSize={32} />
                     <Bar dataKey="absent" fill="var(--color-danger-text)" radius={[8, 8, 0, 0]} barSize={32} />
                   </BarChart>
                 </ResponsiveContainer>
               </div>
            </div>
          )}
          {activeTab === 'history' && (
            <div className="flex-1 p-8 max-w-6xl mx-auto w-full">
              <header className="mb-8 flex justify-between items-end">
                <div>
                  <h1 className="text-3xl font-black text-text-main tracking-tight">Global History</h1>
                  <p className="text-text-muted text-sm font-medium mt-1">Archived session logs across all dates</p>
                </div>
              </header>
              <div className="bg-sidebar-bg rounded-3xl border border-border-main shadow-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-bg-main">
                        <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted">Date</th>
                        <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted">Student</th>
                        <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-main">
                      {records.sort((a,b) => b.timestamp - a.timestamp).map((record) => (
                        <tr key={record.id} className="hover:bg-bg-main/50 transition-colors">
                          <td className="px-8 py-6 text-sm font-bold text-text-main">{record.date}</td>
                          <td className="px-8 py-6 text-sm font-bold text-text-muted">{record.studentName}</td>
                          <td className="px-8 py-6 text-right">
                             <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${record.status === 'present' ? 'bg-success-bg text-success-text' : 'bg-danger-bg text-danger-text'}`}>
                              {record.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
          {activeTab === 'settings' && (
            <div className="flex-1 p-8 max-w-4xl mx-auto w-full">
              <h1 className="text-3xl font-black text-text-main mb-8">Account Settings</h1>
              <div className="bg-sidebar-bg rounded-3xl border border-border-main p-10 shadow-card">
                <div className="flex items-center gap-8 mb-12 pb-12 border-b border-border-main">
                  <div className="w-24 h-24 rounded-3xl bg-accent/10 flex items-center justify-center font-black text-4xl text-accent uppercase">
                    {user.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-2xl font-black text-text-main tracking-tight">{user.name}</h3>
                    <p className="text-text-muted text-lg font-medium">{user.email}</p>
                    <span className="mt-4 inline-block px-4 py-1.5 bg-blue-50 dark:bg-blue-900/20 text-accent rounded-xl text-[10px] font-black uppercase tracking-widest">
                      {user.role} Verified
                    </span>
                  </div>
                </div>
                <div className="space-y-10">
                  <div className="space-y-4">
                    <h4 className="text-xs font-black uppercase tracking-[0.2em] text-text-muted">Environmental Control</h4>
                    <div className="p-6 bg-bg-main rounded-3xl border border-border-main flex items-center justify-between">
                      <div>
                        <div className="font-bold text-text-main">Interface Appearance</div>
                        <div className="text-xs text-text-muted font-medium">Switch between light and dark system theme</div>
                      </div>
                      {/* Interaction handled by Sidebar / App */}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

const StudentDashboard = ({ user, activeTab, onShowNotification, isDark, onToggleTheme }: { user: User; activeTab: string, onShowNotification: (msg: string) => void, isDark: boolean, onToggleTheme: () => void }) => {
  const { records, notifications, markNotificationRead, saveAttendance, notifyAttendance } = useAttendance(user);
  const [showScanner, setShowScanner] = useState(false);
  const [scanSuccess, setScanSuccess] = useState(false);

  const handleScan = async (data: string) => {
    try {
      const parsed = JSON.parse(data);
      if (parsed.secret && parsed.date) {
        const record = {
          studentId: user.id,
          studentName: user.name,
          date: parsed.date,
          status: 'present' as const
        };
        
        await saveAttendance([record]);
        
        // Send email notification
        console.log(`[AttendPro] Student scan successful. Dispatching real-time email to ${user.email}`);
        onShowNotification(`Attendance marked! Real-time confirmation sent to your email.`);
        notifyAttendance({
          studentName: user.name,
          studentEmail: user.email,
          status: 'Present',
          date: parsed.date,
          teacherName: parsed.teacher || 'System'
        });

        setShowScanner(false);
        setScanSuccess(true);
        setTimeout(() => setScanSuccess(false), 3000);
      }
    } catch (err) {
      console.error("Invalid QR Code", err);
    }
  };

  const stats = useMemo(() => {
    const total = records.length;
    if (total === 0) return { present: 0, absent: 0, percentage: 0 };
    const present = records.filter(r => r.status === 'present').length;
    return {
      present,
      absent: total - present,
      percentage: Math.round((present / total) * 100)
    };
  }, [records]);

  const barData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const data = months.map(month => ({ name: month, present: 0, absent: 0 }));
    
    records.forEach(r => {
      const date = new Date(r.date);
      const mIdx = date.getMonth();
      if (r.status === 'present') data[mIdx].present++;
      else data[mIdx].absent++;
    });

    return data.filter(d => d.present > 0 || d.absent > 0);
  }, [records]);

  const DashboardView = () => (
    <div className="flex-1 p-8 space-y-8 max-w-6xl mx-auto w-full">
      <AnimatePresence>
        {showScanner && (
          <QRScanner 
            onScan={handleScan} 
            onClose={() => setShowScanner(false)} 
          />
        )}
      </AnimatePresence>

      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-text-main tracking-tight">Student Hub</h1>
          <p className="text-text-muted text-sm font-medium mt-1">Personal attendance insights and quick actions</p>
        </div>
        <button 
          onClick={() => setShowScanner(true)}
          className="px-8 py-4 bg-accent text-white rounded-2xl font-black text-sm shadow-xl shadow-accent/20 flex items-center justify-center gap-3 hover:opacity-90 active:scale-95 transition-all"
        >
          <Scan size={20} />
          SCAN FOR ATTENDANCE
        </button>
      </header>

      {scanSuccess && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="p-4 bg-success-bg border border-success-text/20 rounded-2xl text-success-text font-bold text-center flex items-center justify-center gap-3"
        >
          <CheckCircle2 size={24} />
          Attendance marked successfully!
        </motion.div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-sidebar-bg p-8 rounded-3xl border border-border-main shadow-card">
          <div className="text-[10px] font-black uppercase tracking-[0.2em] text-text-muted mb-3">Overall Presence</div>
          <div className="text-5xl font-black text-accent tracking-tighter">{stats.percentage}%</div>
          <div className="mt-4 w-full h-3 bg-bg-main rounded-full overflow-hidden border border-border-main">
            <div 
              className="h-full bg-accent rounded-full transition-all duration-1000" 
              style={{ width: `${stats.percentage}%` }} 
            />
          </div>
        </div>
        <div className="bg-sidebar-bg p-8 rounded-3xl border border-border-main shadow-card">
          <div className="text-[10px] font-black uppercase tracking-[0.2em] text-text-muted mb-3">Present Days</div>
          <div className="text-5xl font-black text-success-text tracking-tighter">{stats.present}</div>
          <p className="text-xs text-text-muted font-medium mt-2">Days you attended classes</p>
        </div>
        <div className="bg-sidebar-bg p-8 rounded-3xl border border-border-main shadow-card">
          <div className="text-[10px] font-black uppercase tracking-[0.2em] text-text-muted mb-3">Absent Days</div>
          <div className="text-5xl font-black text-danger-text tracking-tighter">{stats.absent}</div>
          <p className="text-xs text-text-muted font-medium mt-2">Sessions marked as absent</p>
        </div>
      </div>

      <div className="bg-sidebar-bg p-10 rounded-3xl border border-border-main shadow-card">
         <h3 className="text-xl font-bold text-text-main mb-8">Recent Activity</h3>
         <div className="space-y-4">
           {records.slice(0, 5).map(r => (
             <div key={r.id} className="flex items-center justify-between p-4 bg-bg-main rounded-2xl border border-border-main">
               <div className="flex items-center gap-4">
                 <div className={`p-2.5 rounded-xl ${r.status === 'present' ? 'bg-success-bg text-success-text' : 'bg-danger-bg text-danger-text'}`}>
                   {r.status === 'present' ? <CheckCircle2 size={20} /> : <XCircle size={20} />}
                 </div>
                 <div>
                   <div className="text-sm font-bold text-text-main">{new Date(r.date).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</div>
                   <div className="text-[10px] font-black uppercase tracking-widest text-text-muted">Status: {r.status}</div>
                 </div>
               </div>
             </div>
           ))}
           {records.length === 0 && (
             <div className="p-10 text-center text-text-muted font-bold uppercase tracking-widest text-xs">No activity yet</div>
           )}
         </div>
      </div>
    </div>
  );

  return (
    <div className="flex-1 relative">
      <AnimatePresence mode="wait">
        <motion.div
           key={activeTab}
           initial={{ opacity: 0, scale: 0.98 }}
           animate={{ opacity: 1, scale: 1 }}
           exit={{ opacity: 0, scale: 0.98 }}
           transition={{ duration: 0.2 }}
           className="min-h-screen"
        >
          {activeTab === 'dashboard' && <DashboardView />}
          {activeTab === 'notifications' && <NotificationsView notifications={notifications} markNotificationRead={markNotificationRead} />}
          {activeTab === 'history' && <HistoryView user={user} records={records} />}
          {activeTab === 'settings' && <SettingsView user={user} isDark={isDark} onToggleTheme={onToggleTheme} />}
          {activeTab === 'analytics' && (
            <div className="flex-1 p-8 space-y-8 max-w-6xl mx-auto w-full">
              <header>
                <h1 className="text-3xl font-black text-text-main">Learning Analytics</h1>
                <p className="text-text-muted text-sm font-medium mt-1">Monthly attendance breakdown</p>
              </header>

              <div className="bg-sidebar-bg rounded-3xl border border-border-main shadow-card p-10 flex flex-col space-y-8">
                <div className="flex items-center justify-between">
                    <h3 className="text-xl font-bold text-text-main flex items-center gap-2">
                      <BarChartIcon size={20} className="text-accent" />
                      Attendance Trends
                    </h3>
                </div>
                <div className="h-[350px] w-full min-h-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={barData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border-main)" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'var(--color-text-muted)', fontWeight: 600 }} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'var(--color-text-muted)', fontWeight: 600 }} />
                      <Tooltip 
                        cursor={{ fill: 'var(--color-bg-main)' }}
                        contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 8px 30px rgba(0,0,0,0.12)', backgroundColor: 'var(--color-sidebar-bg)', color: 'var(--color-text-main)' }}
                      />
                      <Bar dataKey="present" fill="var(--color-accent)" radius={[8, 8, 0, 0]} barSize={40} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}
          {activeTab === 'history' && (
            <div className="flex-1 p-8 space-y-8 max-w-6xl mx-auto w-full">
              <header className="flex justify-between items-end">
                <div>
                  <h1 className="text-3xl font-black text-text-main tracking-tight">Attendance Record</h1>
                  <p className="text-text-muted text-sm font-medium mt-1">Complete log of all your recorded sessions</p>
                </div>
                <button 
                  onClick={() => exportAttendancePDF(user, records, 'Personal Attendance History')}
                  className="px-6 py-3 bg-sidebar-bg border border-border-main text-text-main rounded-2xl font-bold text-sm flex items-center gap-2 hover:bg-bg-main active:scale-95 transition-all shadow-sm"
                >
                  <Download size={18} />
                  Export History PDF
                </button>
              </header>
              <div className="bg-sidebar-bg rounded-3xl border border-border-main shadow-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-bg-main">
                        <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted">Date</th>
                        <th className="px-8 py-5 text-[10px] font-black uppercase tracking-[0.2em] text-text-muted text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-main">
                      {records.sort((a,b) => b.timestamp - a.timestamp).map((record) => (
                        <tr key={record.id} className="hover:bg-bg-main/50 transition-colors">
                          <td className="px-8 py-6 text-sm font-bold text-text-main">
                            {new Date(record.date).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}
                          </td>
                          <td className="px-8 py-6 text-right">
                             <span className={`px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${record.status === 'present' ? 'bg-success-bg text-success-text' : 'bg-danger-bg text-danger-text'}`}>
                              {record.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {records.length === 0 && (
                     <div className="p-20 text-center text-text-muted font-black uppercase tracking-widest text-xs">No records found</div>
                  )}
                </div>
              </div>
            </div>
          )}
          {activeTab === 'settings' && (
            <div className="flex-1 p-8 max-w-4xl mx-auto w-full">
              <h1 className="text-3xl font-black text-text-main mb-8">Account Settings</h1>
              <div className="bg-sidebar-bg rounded-3xl border border-border-main p-10 shadow-card">
                <div className="flex items-center gap-8 mb-12 pb-12 border-b border-border-main">
                  <div className="w-24 h-24 rounded-3xl bg-accent/10 flex items-center justify-center font-black text-4xl text-accent uppercase">
                    {user.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-2xl font-black text-text-main tracking-tight">{user.name}</h3>
                    <p className="text-text-muted text-lg font-medium">{user.email}</p>
                    <span className="mt-4 inline-block px-4 py-1.5 bg-blue-50 dark:bg-blue-900/20 text-accent rounded-xl text-[10px] font-black uppercase tracking-widest text-center">
                      Verified Student
                    </span>
                  </div>
                </div>
                <div className="space-y-4">
                  <h4 className="text-xs font-black uppercase tracking-[0.2em] text-text-muted">Environment Options</h4>
                  <div className="p-6 bg-bg-main rounded-3xl border border-border-main flex items-center justify-between">
                    <div>
                      <div className="font-bold text-text-main">Interface Theme</div>
                      <div className="text-xs text-text-muted font-medium">Auto-toggle between light and dark modes</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('theme');
    return saved === 'dark';
  });
  const [globalNotification, setGlobalNotification] = useState<string | null>(null);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  const handleAuth = (u: User) => {
    setUser(u);
    localStorage.setItem('user', JSON.stringify(u));
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setUser(null);
      setActiveTab('dashboard');
      localStorage.removeItem('user');
    } catch (err) {
      console.error("Logout failed", err);
    }
  };

  const showNotification = (msg: string) => {
    setGlobalNotification(msg);
    setTimeout(() => setGlobalNotification(null), 3000);
  };

  if (!user) {
    return <Auth onAuth={handleAuth} isDark={isDark} onToggleTheme={() => setIsDark(!isDark)} />;
  }

  return (
    <div className="min-h-screen flex bg-bg-main text-text-main font-sans selection:bg-accent/30 overflow-hidden relative">
      <AnimatePresence>
        {globalNotification && (
          <motion.div 
            initial={{ y: -100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -100, opacity: 0 }}
            className="fixed top-8 left-1/2 -translate-x-1/2 z-[100] bg-accent text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 font-bold text-sm"
          >
            <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
            {globalNotification}
          </motion.div>
        )}
      </AnimatePresence>
      <Sidebar 
        user={user} 
        activeTab={activeTab} 
        onTabChange={setActiveTab} 
        onLogout={handleLogout} 
        isDark={isDark}
        onToggleTheme={() => setIsDark(!isDark)}
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
      />
      
      <main className="flex-1 min-h-screen overflow-y-auto bg-bg-main relative">
        {/* Mobile Header */}
        <header className="md:hidden flex items-center justify-between p-4 bg-sidebar-bg border-b border-border-main sticky top-0 z-40">
           <div className="flex items-center gap-2 text-accent font-bold">
             <div className="bg-accent/10 p-1.5 rounded-lg">
               <Users size={18} />
             </div>
             <span className="tracking-tighter">AttendPro</span>
           </div>
           <button 
             onClick={() => setIsMobileMenuOpen(true)}
             className="p-2 hover:bg-bg-main rounded-xl text-text-muted transition-colors"
           >
             <Menu size={24} />
           </button>
        </header>

        <AnimatePresence mode="wait">
          <motion.div
            key={`${user.id}-${activeTab}`}
            initial={{ opacity: 0, x: 5 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -5 }}
            transition={{ duration: 0.2 }}
            className="flex-1"
          >
            {user.role === 'teacher' ? (
              <TeacherDashboard user={user} activeTab={activeTab} onTabChange={setActiveTab} onShowNotification={showNotification} isDark={isDark} onToggleTheme={() => setIsDark(!isDark)} />
            ) : (
              <StudentDashboard user={user} activeTab={activeTab} onShowNotification={showNotification} isDark={isDark} onToggleTheme={() => setIsDark(!isDark)} />
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}


