import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getNotes, getTasks, saveTask, getUserStats, recordStudyActivity } from '../services/db';
import { 
  Flame, 
  BookOpen, 
  Award, 
  Clock, 
  Plus, 
  CheckCircle2, 
  Circle, 
  Sparkles,
  ArrowRight,
  TrendingUp,
  Brain,
  Coffee
} from 'lucide-react';

const Dashboard = ({ setActivePage, setSelectedNoteId }) => {
  const { currentUser, userStats, refreshStats } = useAuth();
  const [notes, setNotes] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [newTodoTitle, setNewTodoTitle] = useState('');
  const [todoLoading, setTodoLoading] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      if (currentUser) {
        const userNotes = await getNotes(currentUser.uid);
        setNotes(userNotes.slice(0, 3)); // show top 3 recent notes
        
        const userTasks = await getTasks(currentUser.uid);
        setTasks(userTasks.filter(t => !t.completed).slice(0, 5)); // show first 5 incomplete tasks
      }
    };
    loadData();
  }, [currentUser]);

  const handleToggleTodo = async (task) => {
    if (!currentUser) return;
    const updated = { ...task, completed: !task.completed };
    await saveTask(currentUser.uid, updated);
    
    // Refresh task list
    const userTasks = await getTasks(currentUser.uid);
    setTasks(userTasks.filter(t => !t.completed).slice(0, 5));
    
    // Award 5 minutes of study XP for checkoff
    if (!task.completed) {
      await recordStudyActivity(currentUser.uid, 5);
      refreshStats();
    }
  };

  const handleAddTodo = async (e) => {
    e.preventDefault();
    if (!newTodoTitle.trim() || !currentUser) return;
    setTodoLoading(true);
    
    await saveTask(currentUser.uid, {
      title: newTodoTitle.trim(),
      completed: false,
      category: 'Study'
    });

    setNewTodoTitle('');
    const userTasks = await getTasks(currentUser.uid);
    setTasks(userTasks.filter(t => !t.completed).slice(0, 5));
    setTodoLoading(false);
  };

  const quotes = [
    { text: "Your intelligence is not fixed; it expands with active memory recall.", author: "Cognitive Science" },
    { text: "Don't read to remember. Test yourself to verify retention.", author: "Spaced Repetition Theory" },
    { text: "Consistency beats intensity. 15 minutes daily creates compounding habits.", author: "James Clear" }
  ];
  const [quote] = useState(() => quotes[Math.floor(Math.random() * quotes.length)]);

  const stats = [
    { label: "Learning Streak", value: `${userStats?.currentStreak || 0} Days`, icon: Flame, color: "text-amber-streak", bg: "bg-amber-streak/10 border-amber-streak/20" },
    { label: "Notes Created", value: userStats?.notesCount || 0, icon: BookOpen, color: "text-indigo-primary", bg: "bg-indigo-primary/10 border-indigo-primary/20" },
    { label: "Quizzes Completed", value: userStats?.quizzesTaken || 0, icon: Award, color: "text-emerald-success", bg: "bg-emerald-success/10 border-emerald-success/20" },
    { label: "Study Time", value: `${userStats?.totalStudyMinutes || 0} Min`, icon: Clock, color: "text-purple-secondary", bg: "bg-purple-secondary/10 border-purple-secondary/20" }
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      
      {/* Welcome Greeting & Quote */}
      <div className="glass-panel rounded-3xl p-6 lg:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 border border-slate-border/30">
        <div>
          <h2 className="font-display font-extrabold text-2xl lg:text-3xl text-white flex items-center gap-2">
            Welcome back, {currentUser?.displayName?.split(' ')[0]}! <Sparkles className="h-6 w-6 text-indigo-primary animate-pulse" />
          </h2>
          <p className="text-gray-400 text-sm mt-1.5">Here is a summary of your learning progress and upcoming schedule.</p>
          
          {/* Scientific Quote */}
          <div className="mt-4 flex gap-3 items-start max-w-xl bg-slate-border/10 p-3 rounded-xl border border-slate-border/20">
            <Coffee className="h-4.5 w-4.5 text-indigo-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-xs text-gray-300 italic">"{quote.text}"</p>
              <span className="block text-[10px] text-gray-400 font-bold uppercase mt-1">— {quote.author}</span>
            </div>
          </div>
        </div>

        {/* Quick Launch Buttons */}
        <div className="flex flex-row md:flex-col gap-3 shrink-0">
          <button 
            onClick={() => setActivePage('notes')}
            className="flex-1 px-4 py-2.5 rounded-xl bg-indigo-primary hover:bg-indigo-primary/95 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5"
          >
            <Plus className="h-4 w-4" /> Create Note
          </button>
          <button 
            onClick={() => setActivePage('quiz')}
            className="flex-1 px-4 py-2.5 rounded-xl border border-slate-border/50 hover:bg-slate-border/20 text-gray-200 font-semibold text-xs transition-colors flex items-center justify-center gap-1.5"
          >
            <Brain className="h-4 w-4" /> Practice Quiz
          </button>
        </div>
      </div>

      {/* Grid: Stats Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div key={i} className={`glass-panel border rounded-2xl p-5 flex items-center gap-4 ${stat.bg}`}>
              <div className={`p-3 rounded-xl bg-black/20 ${stat.color}`}>
                <Icon className="h-6 w-6" />
              </div>
              <div>
                <p className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold">{stat.label}</p>
                <h4 className="text-xl font-bold font-mono text-white mt-1">{stat.value}</h4>
              </div>
            </div>
          );
        })}
      </div>

      {/* Columns Layout: Focus Tasks & Recent Notes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Today's Focus checklist (Kanban subset) */}
        <div className="lg:col-span-5 glass-panel rounded-2xl p-6 border border-slate-border/30 flex flex-col h-[400px]">
          <div className="flex items-center justify-between mb-4 border-b border-slate-border/20 pb-3">
            <h3 className="font-semibold text-sm text-white flex items-center gap-2">
              <CheckCircle2 className="h-4.5 w-4.5 text-indigo-primary" /> Today's Focus List
            </h3>
            <button 
              onClick={() => setActivePage('planner')}
              className="text-xs text-indigo-primary hover:underline font-semibold flex items-center gap-0.5"
            >
              Full Planner <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          {/* Add Todo inline */}
          <form onSubmit={handleAddTodo} className="flex gap-2 mb-4">
            <input 
              type="text" 
              placeholder="Add quick study task..." 
              className="flex-1 bg-slate-border/15 border border-slate-border/30 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-primary/50 text-gray-200"
              value={newTodoTitle}
              onChange={(e) => setNewTodoTitle(e.target.value)}
              disabled={todoLoading}
            />
            <button 
              type="submit" 
              className="px-3 py-2 rounded-xl bg-indigo-primary/20 border border-indigo-primary/30 hover:bg-indigo-primary/30 text-indigo-primary text-xs font-bold transition-all"
              disabled={todoLoading}
            >
              Add
            </button>
          </form>

          {/* Checklist content */}
          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
            {tasks.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-gray-400 py-8">
                <Coffee className="h-8 w-8 text-slate-border mb-2" />
                <p className="text-xs">No pending tasks for today!</p>
                <span className="block text-[10px] text-gray-500 mt-0.5">Click "Add" above to note down a task.</span>
              </div>
            ) : (
              tasks.map((task) => (
                <div 
                  key={task.taskId} 
                  onClick={() => handleToggleTodo(task)}
                  className="flex items-center gap-3 p-3 rounded-xl bg-slate-border/10 border border-slate-border/20 hover:border-indigo-primary/30 cursor-pointer transition-colors group"
                >
                  <Circle className="h-4 w-4 text-gray-400 group-hover:text-indigo-primary shrink-0" />
                  <span className="text-xs text-gray-300 font-medium truncate">{task.title}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Recent Notes */}
        <div className="lg:col-span-7 glass-panel rounded-2xl p-6 border border-slate-border/30 flex flex-col h-[400px]">
          <div className="flex items-center justify-between mb-4 border-b border-slate-border/20 pb-3">
            <h3 className="font-semibold text-sm text-white flex items-center gap-2">
              <BookOpen className="h-4.5 w-4.5 text-indigo-primary" /> Recent Study Notes
            </h3>
            <button 
              onClick={() => setActivePage('notes')}
              className="text-xs text-indigo-primary hover:underline font-semibold flex items-center gap-0.5"
            >
              All Notes <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-4 pr-1">
            {notes.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-gray-400 py-8">
                <BookOpen className="h-8 w-8 text-slate-border mb-2" />
                <p className="text-xs">Your workspace is empty.</p>
                <span className="block text-[10px] text-gray-500 mt-0.5">Create your first study note to activate AI features.</span>
              </div>
            ) : (
              notes.map((note) => (
                <div 
                  key={note.noteId}
                  onClick={() => {
                    setSelectedNoteId(note.noteId);
                    setActivePage('notes');
                  }}
                  className="p-4 rounded-2xl bg-slate-border/10 border border-slate-border/20 hover:border-indigo-primary/30 cursor-pointer transition-all hover:-translate-y-0.5 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between gap-4">
                    <h4 className="text-sm font-bold text-gray-100 truncate">{note.title}</h4>
                    <span className="text-[10px] font-mono text-gray-400">
                      {new Date(note.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                  
                  <p className="text-xs text-gray-400 mt-1.5 line-clamp-2">
                    {note.content.replace(/<[^>]*>/g, '').substring(0, 120)}
                  </p>

                  {/* Tags */}
                  {note.tags && note.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {note.tags.map((tag, i) => (
                        <span key={i} className="text-[9px] font-semibold px-2 py-0.5 rounded-md bg-indigo-primary/10 border border-indigo-primary/20 text-indigo-primary">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

      </div>
      
    </div>
  );
};

export default Dashboard;
