import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getTasks, saveTask, deleteTask, recordStudyActivity } from '../services/db';
import { 
  Plus, 
  Trash2, 
  Check, 
  ArrowRight, 
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ListTodo,
  TrendingUp,
  Tag
} from 'lucide-react';

const Planner = () => {
  const { currentUser, refreshStats } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('Study');
  const [newDueDate, setNewDueDate] = useState('');
  const [loading, setLoading] = useState(false);

  const loadTasks = async () => {
    if (currentUser) {
      const userTasks = await getTasks(currentUser.uid);
      setTasks(userTasks);
    }
  };

  useEffect(() => {
    loadTasks();
  }, [currentUser]);

  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!newTitle.trim() || !currentUser) return;
    setLoading(true);

    const task = {
      title: newTitle.trim(),
      category: newCategory,
      dueDate: newDueDate || new Date().toISOString().split('T')[0],
      completed: false,
      status: 'todo' // todo | in-progress | completed
    };

    await saveTask(currentUser.uid, task);
    setNewTitle('');
    setNewDueDate('');
    loadTasks();
    setLoading(false);
  };

  // Move task status
  const handleMoveTask = async (task, newStatus) => {
    if (!currentUser) return;
    
    // Auto complete if moved to completed
    const completed = newStatus === 'completed';
    const updated = { 
      ...task, 
      status: newStatus,
      completed
    };

    await saveTask(currentUser.uid, updated);
    loadTasks();

    // Award XP for completion
    if (completed && !task.completed) {
      await recordStudyActivity(currentUser.uid, 10); // 10 minutes study value for finishing a task
      refreshStats();
    }
  };

  const handleDelete = async (taskId) => {
    if (!currentUser) return;
    await deleteTask(currentUser.uid, taskId);
    loadTasks();
  };

  // Group tasks by status
  const todoTasks = tasks.filter(t => t.status === 'todo' || (!t.status && !t.completed));
  const inProgressTasks = tasks.filter(t => t.status === 'in-progress');
  const completedTasks = tasks.filter(t => t.status === 'completed' || t.completed && t.status !== 'todo' && t.status !== 'in-progress');

  const categories = ['Study', 'Exam Prep', 'Personal', 'General'];

  return (
    <div className="space-y-8 animate-fade-in select-none">
      
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-border/20 pb-4 gap-4">
        <div>
          <h2 className="font-display font-extrabold text-2xl text-white">Study Planner</h2>
          <p className="text-gray-400 text-xs mt-1">Organize your goals, exams, and checklists using an interactive Kanban board.</p>
        </div>
      </div>

      {/* Task Creation Form Panel */}
      <div className="glass-panel border border-slate-border/30 rounded-2xl p-5">
        <form onSubmit={handleAddTask} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div className="space-y-1 md:col-span-2">
            <label className="text-[10px] text-gray-400 uppercase tracking-widest font-bold">Task Title</label>
            <input 
              type="text" 
              placeholder="E.g., Read biology chapter 4 summary..." 
              className="w-full bg-slate-border/15 border border-slate-border/30 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-primary text-gray-200"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] text-gray-400 uppercase tracking-widest font-bold">Category</label>
            <select
              className="w-full bg-slate-border/15 border border-slate-border/30 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-primary text-gray-300"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
            >
              {categories.map(c => <option key={c} value={c} className="bg-charcoal text-gray-300">{c}</option>)}
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 rounded-xl bg-indigo-primary hover:bg-indigo-primary/95 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1 shadow-lg shadow-indigo-primary/20"
          >
            <Plus className="h-4 w-4" /> Add Task
          </button>
        </form>
      </div>

      {/* 3-Column Kanban Board Layout */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
        
        {/* Column 1: TO DO */}
        <div className="glass-panel border border-slate-border/30 rounded-2xl p-4 flex flex-col h-[500px]">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-border/25">
            <h3 className="font-bold text-xs text-gray-200 flex items-center gap-1.5 uppercase tracking-wider">
              <span className="h-2 w-2 rounded-full bg-indigo-primary shrink-0" />
              To Do ({todoTasks.length})
            </h3>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 pr-1">
            {todoTasks.map((task) => (
              <div key={task.taskId} className="p-4 rounded-xl bg-slate-border/10 border border-slate-border/25 flex flex-col justify-between gap-3 group transition-all hover:border-slate-border/50">
                <div>
                  <span className="text-[9px] font-semibold px-2 py-0.5 rounded bg-indigo-primary/10 border border-indigo-primary/20 text-indigo-primary">
                    {task.category || 'Study'}
                  </span>
                  <p className="text-xs font-semibold text-gray-200 mt-2 leading-relaxed">{task.title}</p>
                </div>

                <div className="flex items-center justify-between border-t border-slate-border/20 pt-2">
                  <button 
                    onClick={() => handleDelete(task.taskId)}
                    className="p-1 rounded text-gray-500 hover:text-red-danger hover:bg-red-danger/10 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>

                  <button 
                    onClick={() => handleMoveTask(task, 'in-progress')}
                    className="px-2 py-1 rounded bg-indigo-primary/10 border border-indigo-primary/20 hover:bg-indigo-primary/20 text-indigo-primary text-[10px] font-bold transition-all flex items-center gap-1"
                  >
                    In Progress <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Column 2: IN PROGRESS */}
        <div className="glass-panel border border-slate-border/30 rounded-2xl p-4 flex flex-col h-[500px]">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-border/25">
            <h3 className="font-bold text-xs text-gray-200 flex items-center gap-1.5 uppercase tracking-wider">
              <span className="h-2 w-2 rounded-full bg-amber-streak shrink-0 animate-pulse" />
              In Progress ({inProgressTasks.length})
            </h3>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 pr-1">
            {inProgressTasks.map((task) => (
              <div key={task.taskId} className="p-4 rounded-xl bg-slate-border/10 border border-slate-border/25 flex flex-col justify-between gap-3 group transition-all hover:border-slate-border/50">
                <div>
                  <span className="text-[9px] font-semibold px-2 py-0.5 rounded bg-amber-streak/10 border border-amber-streak/20 text-amber-streak">
                    {task.category || 'Study'}
                  </span>
                  <p className="text-xs font-semibold text-gray-200 mt-2 leading-relaxed">{task.title}</p>
                </div>

                <div className="flex items-center justify-between border-t border-slate-border/20 pt-2">
                  <button 
                    onClick={() => handleMoveTask(task, 'todo')}
                    className="px-2 py-1 rounded bg-slate-border/20 hover:bg-slate-border/30 text-gray-300 text-[10px] font-bold transition-all flex items-center gap-1"
                  >
                    <ArrowLeft className="h-3 w-3" /> Back
                  </button>

                  <button 
                    onClick={() => handleMoveTask(task, 'completed')}
                    className="px-2 py-1 rounded bg-emerald-success/10 border border-emerald-success/20 hover:bg-emerald-success/20 text-emerald-success text-[10px] font-bold transition-all flex items-center gap-1"
                  >
                    Done <Check className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Column 3: COMPLETED */}
        <div className="glass-panel border border-slate-border/30 rounded-2xl p-4 flex flex-col h-[500px]">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-border/25">
            <h3 className="font-bold text-xs text-gray-200 flex items-center gap-1.5 uppercase tracking-wider">
              <span className="h-2 w-2 rounded-full bg-emerald-success shrink-0" />
              Completed ({completedTasks.length})
            </h3>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 pr-1">
            {completedTasks.map((task) => (
              <div key={task.taskId} className="p-4 rounded-xl bg-slate-border/5 border border-slate-border/10 opacity-75 flex flex-col justify-between gap-3 group transition-all">
                <div>
                  <span className="text-[9px] font-semibold px-2 py-0.5 rounded bg-emerald-success/10 border border-emerald-success/20 text-emerald-success">
                    {task.category || 'Study'}
                  </span>
                  <p className="text-xs font-semibold text-gray-400 line-through mt-2 leading-relaxed">{task.title}</p>
                </div>

                <div className="flex items-center justify-between border-t border-slate-border/10 pt-2">
                  <button 
                    onClick={() => handleDelete(task.taskId)}
                    className="p-1 rounded text-gray-600 hover:text-red-danger hover:bg-red-danger/10 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>

                  <button 
                    onClick={() => handleMoveTask(task, 'in-progress')}
                    className="px-2 py-1 rounded bg-slate-border/20 hover:bg-slate-border/30 text-gray-400 text-[10px] font-bold transition-all flex items-center gap-1"
                  >
                    <ArrowLeft className="h-3 w-3" /> Reopen
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
      
    </div>
  );
};

export default Planner;
