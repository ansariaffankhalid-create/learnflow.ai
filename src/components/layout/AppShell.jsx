import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { 
  BookOpen, 
  Layers, 
  Award, 
  Calendar, 
  BarChart3, 
  LogOut, 
  Menu, 
  X, 
  Flame, 
  Search, 
  Bell, 
  Sparkles,
  ChevronRight,
  Database
} from 'lucide-react';

const AppShell = ({ activePage, setActivePage, children }) => {
  const { currentUser, logout, isDemo, toggleDemoMode, userStats } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Sparkles },
    { id: 'notes', label: 'My Notes', icon: BookOpen },
    { id: 'flashcards', label: 'Flashcards', icon: Layers },
    { id: 'quiz', label: 'AI Quizzes', icon: Award },
    { id: 'planner', label: 'Study Planner', icon: Calendar },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 }
  ];

  return (
    <div className="min-h-screen bg-abyss text-gray-100 flex font-sans">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden transition-opacity duration-300"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar Navigation */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-64 glass-panel border-r border-slate-border/50
        flex flex-col transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:flex
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Brand Logo Header */}
        <div className="h-16 flex items-center justify-between px-6 border-b border-slate-border/40">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-xl bg-indigo-primary flex items-center justify-center shadow-lg shadow-indigo-primary/40">
              <Sparkles className="h-5 w-5 text-white animate-pulse" />
            </div>
            <div>
              <span className="font-display font-extrabold text-lg tracking-tight bg-gradient-to-r from-white via-gray-100 to-indigo-primary bg-clip-text text-transparent">
                LearnFlow AI
              </span>
              <span className="block text-[10px] text-indigo-primary/80 font-bold uppercase tracking-widest mt-[-2px]">
                STUDY SUITE
              </span>
            </div>
          </div>
          <button 
            className="lg:hidden p-1 rounded-lg text-gray-400 hover:bg-slate-border/30 hover:text-white"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Database Mode Notice */}
        {isDemo && (
          <div className="mx-4 mt-4 px-3 py-2 rounded-xl bg-amber-streak/10 border border-amber-streak/20 flex items-center justify-between gap-2 text-xs text-amber-streak">
            <span className="flex items-center gap-1.5 font-medium">
              <Database className="h-3.5 w-3.5" />
              Running in Demo Mode
            </span>
            {currentUser && !import.meta.env.VITE_FIREBASE_API_KEY && (
              <span className="text-[10px] bg-amber-streak/20 px-1.5 py-0.5 rounded font-bold uppercase">LOCAL</span>
            )}
          </div>
        )}

        {/* Nav Links */}
        <nav className="flex-1 py-6 px-4 space-y-1.5 overflow-y-auto">
          {menuItems.map((item) => {
            const IconComponent = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActivePage(item.id);
                  setSidebarOpen(false);
                }}
                className={`
                  w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 group
                  ${isActive 
                    ? 'active-nav-item shadow-inner shadow-indigo-primary/10' 
                    : 'text-gray-400 hover:bg-slate-border/20 hover:text-gray-100'
                  }
                `}
              >
                <div className="flex items-center gap-3">
                  <IconComponent className={`h-4.5 w-4.5 transition-transform duration-200 group-hover:scale-110 ${isActive ? 'text-indigo-primary' : ''}`} />
                  <span>{item.label}</span>
                </div>
                {isActive && <ChevronRight className="h-4 w-4 text-indigo-primary" />}
              </button>
            );
          })}
        </nav>

        {/* User Footer Profile */}
        {currentUser && (
          <div className="p-4 border-t border-slate-border/40 bg-slate-border/10">
            <div className="flex items-center gap-3 mb-4">
              <img 
                src={currentUser.photoURL || `https://api.dicebear.com/7.x/initials/svg?seed=${currentUser.displayName}`} 
                alt="Avatar" 
                className="h-10 w-10 rounded-xl border border-slate-border shadow-inner"
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-100 truncate">{currentUser.displayName}</p>
                <p className="text-xs text-gray-400 truncate">{currentUser.email}</p>
              </div>
            </div>
            
            <button
              onClick={() => logout()}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-border/40 hover:bg-red-danger/10 hover:border-red-danger/30 hover:text-red-danger transition-colors duration-200 text-xs font-semibold text-gray-300"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        )}
      </aside>

      {/* Main Layout Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        
        {/* Top Header Bar */}
        <header className="h-16 border-b border-slate-border/40 bg-abyss/85 backdrop-blur-md flex items-center justify-between px-6 z-30">
          <div className="flex items-center gap-4">
            <button
              className="lg:hidden p-2 rounded-xl text-gray-400 hover:bg-slate-border/20 hover:text-white"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Quick search */}
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-border/20 border border-slate-border/40 w-64 focus-within:w-80 transition-all duration-300 focus-within:border-indigo-primary/50">
              <Search className="h-4 w-4 text-gray-400" />
              <input 
                type="text" 
                placeholder="Global notes search..." 
                className="bg-transparent border-none text-xs text-gray-200 focus:outline-none w-full"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {/* Stats, Notification & Actions */}
          <div className="flex items-center gap-4">
            {/* Streak indicator */}
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-streak/10 border border-amber-streak/20 text-amber-streak">
              <Flame className="h-4.5 w-4.5 fill-amber-streak animate-pulse" />
              <span className="text-xs font-bold font-mono">
                {userStats?.currentStreak || 0} DAY STREAK
              </span>
            </div>

            {/* Notifications */}
            <button className="relative p-2 rounded-xl text-gray-400 hover:bg-slate-border/20 hover:text-white transition-colors">
              <Bell className="h-4.5 w-4.5" />
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-indigo-primary animate-ping" />
            </button>
          </div>
        </header>

        {/* View Content Workspace */}
        <main className="flex-1 overflow-y-auto p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
};

export default AppShell;
