import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getQuizzes } from '../services/db';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  BarChart, 
  Bar 
} from 'recharts';
import { 
  BarChart3, 
  Clock, 
  Award, 
  Sparkles, 
  TrendingUp, 
  Calendar,
  Flame
} from 'lucide-react';

const Analytics = () => {
  const { currentUser, userStats } = useAuth();
  const [quizzes, setQuizzes] = useState([]);
  
  useEffect(() => {
    const loadQuizData = async () => {
      if (currentUser) {
        const history = await getQuizzes(currentUser.uid);
        setQuizzes(history);
      }
    };
    loadQuizData();
  }, [currentUser]);

  // Generate Recharts Line data for last 7 days study minutes
  const getStudyMinutesData = () => {
    const data = [];
    const today = new Date();
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(today.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const displayStr = date.toLocaleDateString(undefined, { weekday: 'short' });
      
      // Fetch from heatmapData
      const minutes = userStats?.heatmapData?.[dateStr] || 0;
      data.push({ name: displayStr, minutes });
    }
    return data;
  };

  // Generate Recharts Bar data for last 5 quizzes
  const getQuizPerformanceData = () => {
    if (quizzes.length === 0) {
      return [
        { name: 'Quiz 1', score: 0 },
        { name: 'Quiz 2', score: 0 },
        { name: 'Quiz 3', score: 0 }
      ];
    }
    return quizzes
      .slice(0, 5)
      .reverse()
      .map((q, idx) => ({
        name: `Quiz ${idx + 1}`,
        score: q.score
      }));
  };

  // Heatmap helper for last 12 weeks
  const getHeatmapGrid = () => {
    const grid = [];
    const today = new Date();
    
    // Scan last 60 days
    for (let i = 59; i >= 0; i--) {
      const date = new Date();
      date.setDate(today.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const activity = userStats?.heatmapData?.[dateStr] || 0;
      grid.push({ dateStr, activity });
    }
    return grid;
  };

  const studyData = getStudyMinutesData();
  const quizPerformance = getQuizPerformanceData();
  const heatmap = getHeatmapGrid();

  return (
    <div className="space-y-8 animate-fade-in select-none">
      
      {/* Header */}
      <div className="border-b border-slate-border/20 pb-4">
        <h2 className="font-display font-extrabold text-2xl text-white">Study Analytics</h2>
        <p className="text-gray-400 text-xs mt-1">Monitor your daily work output, mock scores, and active study consistency.</p>
      </div>

      {/* Grid: Study minutes Line Area chart & Quiz Bar chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Line Area Chart */}
        <div className="glass-panel border border-slate-border/30 rounded-2xl p-5 flex flex-col h-[350px]">
          <h3 className="font-bold text-xs text-gray-200 flex items-center gap-1.5 uppercase tracking-wider mb-6">
            <Clock className="h-4 w-4 text-indigo-primary" /> Study Minutes (Last 7 Days)
          </h3>
          <div className="flex-1 w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={studyData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorMinutes" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366F1" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" stroke="#475569" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#475569" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#111827', borderColor: '#1E293B', borderRadius: '12px' }}
                  labelStyle={{ color: '#9CA3AF', fontWeight: 'bold' }}
                />
                <Area type="monotone" dataKey="minutes" stroke="#6366F1" strokeWidth={2.5} fillOpacity={1} fill="url(#colorMinutes)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bar Chart: Quiz Performance */}
        <div className="glass-panel border border-slate-border/30 rounded-2xl p-5 flex flex-col h-[350px]">
          <h3 className="font-bold text-xs text-gray-200 flex items-center gap-1.5 uppercase tracking-wider mb-6">
            <Award className="h-4 w-4 text-emerald-success" /> Quiz Averages (Last 5 Sessions)
          </h3>
          <div className="flex-1 w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={quizPerformance} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                <XAxis dataKey="name" stroke="#475569" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#475569" fontSize={10} domain={[0, 100]} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#111827', borderColor: '#1E293B', borderRadius: '12px' }}
                  labelStyle={{ color: '#9CA3AF', fontWeight: 'bold' }}
                />
                <Bar dataKey="score" fill="#10B981" radius={[6, 6, 0, 0]} barSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* GitHub Contribution Heatmap Mock */}
      <div className="glass-panel border border-slate-border/30 rounded-2xl p-6">
        <h3 className="font-bold text-xs text-gray-200 flex items-center gap-1.5 uppercase tracking-wider mb-6">
          <Calendar className="h-4 w-4 text-purple-secondary" /> Learning Activity Heatmap (Last 60 Days)
        </h3>

        <div className="flex flex-wrap gap-2.5 justify-center">
          {heatmap.map((day, idx) => {
            // Determine shade of green/indigo based on study time
            let color = 'bg-slate-border/10 border-slate-border/20'; // no activity
            if (day.activity > 0 && day.activity <= 15) {
              color = 'bg-indigo-primary/20 border-indigo-primary/30';
            } else if (day.activity > 15 && day.activity <= 45) {
              color = 'bg-indigo-primary/45 border-indigo-primary/50';
            } else if (day.activity > 45) {
              color = 'bg-indigo-primary border-indigo-primary shadow-lg shadow-indigo-primary/25';
            }

            return (
              <div 
                key={idx}
                className={`h-7 w-7 rounded-lg border transition-all hover:scale-105 cursor-pointer relative group flex items-center justify-center font-mono text-[9px] font-bold ${color}`}
              >
                {/* Micro tooltip */}
                <div className="absolute bottom-full mb-2 hidden group-hover:block z-30 bg-charcoal border border-slate-border p-2 rounded-xl text-[9px] text-gray-300 w-28 text-center pointer-events-none shadow-2xl">
                  <span className="block font-bold text-white">{day.dateStr}</span>
                  <span className="block text-indigo-primary font-mono mt-0.5">{day.activity} study minutes</span>
                </div>
                {day.activity > 0 && <span className="text-white">{day.activity}</span>}
              </div>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex items-center justify-center gap-3 mt-6 text-[10px] text-gray-400 select-none">
          <span>Less Active</span>
          <div className="h-3 w-3 rounded bg-slate-border/10 border border-slate-border/20" />
          <div className="h-3 w-3 rounded bg-indigo-primary/20 border border-indigo-primary/30" />
          <div className="h-3 w-3 rounded bg-indigo-primary/45 border border-indigo-primary/50" />
          <div className="h-3 w-3 rounded bg-indigo-primary border border-indigo-primary" />
          <span>More Active</span>
        </div>
      </div>

    </div>
  );
};

export default Analytics;
