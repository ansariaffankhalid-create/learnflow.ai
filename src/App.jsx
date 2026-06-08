import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import AppShell from './components/layout/AppShell';
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';
import Notes from './pages/Notes';
import Flashcards from './pages/Flashcards';
import Quiz from './pages/Quiz';
import Planner from './pages/Planner';
import Analytics from './pages/Analytics';

const NavigationRouter = () => {
  const { currentUser, loading } = useAuth();
  const [activePage, setActivePage] = useState('dashboard');
  const [selectedNoteId, setSelectedNoteId] = useState(null);

  if (loading) {
    return (
      <div className="min-h-screen bg-abyss flex items-center justify-center text-gray-400 font-mono text-sm">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 rounded-full border-2 border-indigo-primary border-t-transparent animate-spin" />
          <span>Synchronizing LearnFlow Session...</span>
        </div>
      </div>
    );
  }

  // Unauthenticated Marketing/Auth view
  if (!currentUser) {
    return <Landing />;
  }

  // Authenticated Dashboard Layout & Tab Routing
  const renderContent = () => {
    switch (activePage) {
      case 'dashboard':
        return (
          <Dashboard 
            setActivePage={setActivePage} 
            setSelectedNoteId={setSelectedNoteId} 
          />
        );
      case 'notes':
        return (
          <Notes 
            selectedNoteId={selectedNoteId} 
            setSelectedNoteId={setSelectedNoteId} 
          />
        );
      case 'flashcards':
        return <Flashcards />;
      case 'quiz':
        return <Quiz />;
      case 'planner':
        return <Planner />;
      case 'analytics':
        return <Analytics />;
      default:
        return <Dashboard setActivePage={setActivePage} setSelectedNoteId={setSelectedNoteId} />;
    }
  };

  return (
    <AppShell activePage={activePage} setActivePage={setActivePage}>
      {renderContent()}
    </AppShell>
  );
};

function App() {
  return (
    <AuthProvider>
      <NavigationRouter />
    </AuthProvider>
  );
}

export default App;
