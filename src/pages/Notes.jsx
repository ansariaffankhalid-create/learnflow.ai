import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getNotes, saveNote, deleteNote, saveDeck, saveFlashcardsBatch, saveQuizResult } from '../services/db';
import { generateSummary, generateFlashcards, generateQuiz } from '../services/gemini';
import { 
  Plus, 
  Search, 
  Trash2, 
  Brain, 
  Sparkles, 
  FileText, 
  ListChecks, 
  AlertCircle,
  Copy,
  Check,
  Eye,
  Edit,
  Save,
  CheckSquare,
  Bookmark
} from 'lucide-react';

const Notes = ({ selectedNoteId, setSelectedNoteId }) => {
  const { currentUser, refreshStats } = useAuth();
  const [notes, setNotes] = useState([]);
  const [activeNote, setActiveNote] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('editor'); // editor | preview
  const [aiSidebarTab, setAiSidebarTab] = useState('summary'); // summary | terms | tasks
  const [aiLoading, setAiLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  // Load notes
  const loadNotes = async () => {
    if (currentUser) {
      const userNotes = await getNotes(currentUser.uid);
      setNotes(userNotes);
      
      // Select the active note
      if (selectedNoteId) {
        const matchingNote = userNotes.find(n => n.noteId === selectedNoteId);
        if (matchingNote) setActiveNote(matchingNote);
        setSelectedNoteId(null); // Clear selection state
      } else if (userNotes.length > 0 && !activeNote) {
        setActiveNote(userNotes[0]);
      }
    }
  };

  useEffect(() => {
    loadNotes();
  }, [currentUser]);

  // Handle note selection
  const handleSelectNote = (note) => {
    // Auto save previous note before switching if needed (handled on change here)
    setActiveNote(note);
    setActiveTab('editor');
  };

  // Handle note content updates
  const handleUpdateNote = async (updates) => {
    if (!activeNote || !currentUser) return;
    
    const updatedNote = { ...activeNote, ...updates };
    setActiveNote(updatedNote);
    
    // Save to Firestore / LocalStorage
    await saveNote(currentUser.uid, updatedNote);
    
    // Refresh list locally
    setNotes(notes.map(n => n.noteId === activeNote.noteId ? updatedNote : n));
  };

  // Create new note
  const handleCreateNote = async () => {
    if (!currentUser) return;
    const newNote = await saveNote(currentUser.uid, {
      title: "New Study Note",
      content: "# New Study Note\n\nStart writing your lecture details here...",
      tags: ["General"]
    });
    
    setNotes([newNote, ...notes]);
    setActiveNote(newNote);
    setActiveTab('editor');
    refreshStats();
  };

  // Delete note
  const handleDeleteNote = async (noteId) => {
    if (!currentUser) return;
    if (confirm("Are you sure you want to delete this note?")) {
      await deleteNote(currentUser.uid, noteId);
      const remaining = notes.filter(n => n.noteId !== noteId);
      setNotes(remaining);
      
      if (activeNote?.noteId === noteId) {
        setActiveNote(remaining.length > 0 ? remaining[0] : null);
      }
      refreshStats();
    }
  };

  // Run AI summary engine
  const handleRunAISummary = async () => {
    if (!activeNote || !currentUser) return;
    setAiLoading(true);
    
    try {
      const summary = await generateSummary(activeNote.title, activeNote.content);
      const updatedNote = { ...activeNote, aiSummary: summary };
      
      await saveNote(currentUser.uid, updatedNote);
      setActiveNote(updatedNote);
      setNotes(notes.map(n => n.noteId === activeNote.noteId ? updatedNote : n));
    } catch (e) {
      console.error(e);
      alert("AI summarization failed. Please verify API configuration.");
    } finally {
      setAiLoading(false);
    }
  };

  // Auto-generate flashcard deck from note
  const handleCreateFlashcards = async () => {
    if (!activeNote || !currentUser) return;
    setAiLoading(true);
    
    try {
      const cards = await generateFlashcards(activeNote.title, activeNote.content);
      const deck = await saveDeck(currentUser.uid, `AI Deck: ${activeNote.title}`, activeNote.noteId);
      await saveFlashcardsBatch(currentUser.uid, deck.deckId, cards);
      
      alert(`Success! Created flashcard deck "${deck.title}" with ${cards.length} cards.`);
    } catch (e) {
      console.error(e);
      alert("Flashcard generation failed.");
    } finally {
      setAiLoading(false);
    }
  };

  const handleCopySummary = () => {
    if (!activeNote?.aiSummary) return;
    const text = activeNote.aiSummary.bulletPoints.join('\n');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Simple Markdown Parser for Preview Pane
  const parseMarkdown = (markdown) => {
    if (!markdown) return "";
    let html = markdown
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/^# (.*$)/gim, '<h1 class="text-xl font-bold font-display text-white mt-4 mb-2">$1</h1>')
      .replace(/^## (.*$)/gim, '<h2 class="text-lg font-bold font-display text-white mt-3 mb-2">$1</h2>')
      .replace(/^### (.*$)/gim, '<h3 class="text-md font-bold text-white mt-2 mb-1">$1</h3>')
      .replace(/^\* (.*$)/gim, '<li class="ml-4 list-disc text-gray-300 text-xs my-1">$1</li>')
      .replace(/^- (.*$)/gim, '<li class="ml-4 list-disc text-gray-300 text-xs my-1">$1</li>')
      .replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-white">$1</strong>')
      .replace(/\*(.*?)\*/g, '<em class="italic">$1</em>')
      .replace(/`([^`]+)`/g, '<code class="bg-slate-border/30 px-1 py-0.5 rounded font-mono text-xs text-indigo-primary">$1</code>')
      .replace(/\n$/gim, '<br />');
    return html;
  };

  // Filter notes
  const filteredNotes = notes.filter(note => 
    note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    note.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch h-[calc(100vh-10rem)] max-h-[700px] animate-fade-in select-none">
      
      {/* 1. Left Panel: Notes List (col-span-3) */}
      <div className="lg:col-span-3 glass-panel rounded-2xl p-4 border border-slate-border/30 flex flex-col h-full overflow-hidden">
        <div className="flex items-center justify-between mb-4 gap-2">
          <h3 className="font-semibold text-sm text-white">Study Folders</h3>
          <button 
            onClick={handleCreateNote}
            className="p-1.5 rounded-lg bg-indigo-primary hover:bg-indigo-primary/90 text-white transition-colors"
            title="Create New Note"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        {/* Search bar */}
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-border/15 border border-slate-border/30 mb-4 focus-within:border-indigo-primary/50">
          <Search className="h-4 w-4 text-gray-400" />
          <input 
            type="text" 
            placeholder="Search note titles..." 
            className="bg-transparent border-none text-xs text-gray-200 focus:outline-none w-full"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* List of Notes */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {filteredNotes.length === 0 ? (
            <div className="text-center text-gray-500 text-xs py-8">No notes found.</div>
          ) : (
            filteredNotes.map((note) => (
              <div
                key={note.noteId}
                onClick={() => handleSelectNote(note)}
                className={`
                  p-3 rounded-xl cursor-pointer border transition-all flex items-center justify-between group
                  ${activeNote?.noteId === note.noteId 
                    ? 'bg-indigo-primary/10 border-indigo-primary/30 text-white' 
                    : 'bg-transparent border-transparent hover:bg-slate-border/10 text-gray-400 hover:text-gray-200'
                  }
                `}
              >
                <div className="flex-1 min-w-0">
                  <span className="block text-xs font-bold truncate">{note.title}</span>
                  <span className="block text-[9px] text-gray-500 mt-0.5">
                    {new Date(note.updatedAt).toLocaleDateString()}
                  </span>
                </div>
                
                {/* Delete note button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteNote(note.noteId);
                  }}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-danger/20 hover:text-red-danger transition-all text-gray-500 shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 2. Middle Panel: WYSIWYG Editor (col-span-5) */}
      <div className="lg:col-span-5 glass-panel rounded-2xl border border-slate-border/30 flex flex-col h-full overflow-hidden">
        {activeNote ? (
          <>
            {/* Editor Top Toolbar */}
            <div className="px-5 py-3 border-b border-slate-border/20 flex items-center justify-between bg-slate-border/5">
              <input 
                type="text" 
                className="bg-transparent border-none text-sm font-bold text-white focus:outline-none w-2/3"
                value={activeNote.title}
                onChange={(e) => handleUpdateNote({ title: e.target.value })}
              />

              {/* View/Edit Mode Toggles */}
              <div className="flex rounded-lg bg-slate-border/20 p-0.5 border border-slate-border/40">
                <button 
                  onClick={() => setActiveTab('editor')}
                  className={`px-3 py-1 rounded-md text-[10px] font-bold flex items-center gap-1 transition-all ${activeTab === 'editor' ? 'bg-indigo-primary text-white' : 'text-gray-400 hover:text-gray-200'}`}
                >
                  <Edit className="h-3 w-3" /> Edit
                </button>
                <button 
                  onClick={() => setActiveTab('preview')}
                  className={`px-3 py-1 rounded-md text-[10px] font-bold flex items-center gap-1 transition-all ${activeTab === 'preview' ? 'bg-indigo-primary text-white' : 'text-gray-400 hover:text-gray-200'}`}
                >
                  <Eye className="h-3 w-3" /> Preview
                </button>
              </div>
            </div>

            {/* Note text field */}
            <div className="flex-1 p-5 overflow-y-auto">
              {activeTab === 'editor' ? (
                <textarea
                  className="w-full h-full bg-transparent border-none outline-none resize-none font-mono text-xs leading-relaxed text-gray-200 focus:ring-0"
                  placeholder="Write your study notes using standard Markdown..."
                  value={activeNote.content}
                  onChange={(e) => handleUpdateNote({ content: e.target.value })}
                />
              ) : (
                <div 
                  className="markdown-preview leading-relaxed text-xs text-gray-300 space-y-2.5"
                  dangerouslySetInnerHTML={{ __html: parseMarkdown(activeNote.content) }}
                />
              )}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center text-gray-500 py-12">
            <Bookmark className="h-10 w-10 text-slate-border mb-3" />
            <p className="text-xs">No Note Selected</p>
            <span className="text-[10px] block mt-0.5">Create a note on the left or select an existing one to write.</span>
          </div>
        )}
      </div>

      {/* 3. Right Panel: AI Assistant Sidebar (col-span-4) */}
      <div className="lg:col-span-4 glass-panel rounded-2xl border border-slate-border/30 flex flex-col h-full overflow-hidden relative">
        <div className="px-5 py-3 border-b border-slate-border/20 flex items-center justify-between bg-slate-border/5">
          <h3 className="font-semibold text-sm text-white flex items-center gap-2">
            <Brain className="h-4.5 w-4.5 text-indigo-primary" /> AI Study Assistant
          </h3>
          {activeNote && !activeNote.aiSummary && !aiLoading && (
            <button
              onClick={handleRunAISummary}
              className="px-2.5 py-1 rounded-lg bg-indigo-primary/20 border border-indigo-primary/30 hover:bg-indigo-primary/30 text-indigo-primary text-[10px] font-bold flex items-center gap-1 transition-all"
            >
              <Sparkles className="h-3.5 w-3.5 text-indigo-primary animate-pulse" /> Summarize
            </button>
          )}
        </div>

        {/* Loading overlay */}
        {aiLoading && (
          <div className="absolute inset-0 bg-abyss/80 backdrop-blur-sm z-20 flex flex-col items-center justify-center text-center">
            <Sparkles className="h-8 w-8 text-indigo-primary animate-spin mb-3" />
            <p className="text-sm font-semibold text-white">Synthesizing Notes...</p>
            <span className="text-xs text-gray-400 mt-1">Generating summaries, definitions, and questions</span>
          </div>
        )}

        {activeNote ? (
          activeNote.aiSummary ? (
            <div className="flex-1 flex flex-col h-full overflow-hidden">
              
              {/* Tab options: summary, vocab terms, actionable tasks */}
              <div className="grid grid-cols-3 border-b border-slate-border/20 text-center select-none text-[10px] font-semibold">
                <button 
                  onClick={() => setAiSidebarTab('summary')}
                  className={`py-2.5 border-b-2 transition-all ${aiSidebarTab === 'summary' ? 'border-indigo-primary text-white bg-slate-border/10' : 'border-transparent text-gray-400 hover:text-gray-200'}`}
                >
                  Key Points
                </button>
                <button 
                  onClick={() => setAiSidebarTab('terms')}
                  className={`py-2.5 border-b-2 transition-all ${aiSidebarTab === 'terms' ? 'border-indigo-primary text-white bg-slate-border/10' : 'border-transparent text-gray-400 hover:text-gray-200'}`}
                >
                  Definitions
                </button>
                <button 
                  onClick={() => setAiSidebarTab('tasks')}
                  className={`py-2.5 border-b-2 transition-all ${aiSidebarTab === 'tasks' ? 'border-indigo-primary text-white bg-slate-border/10' : 'border-transparent text-gray-400 hover:text-gray-200'}`}
                >
                  Tasks
                </button>
              </div>

              {/* Tab content */}
              <div className="flex-1 p-5 overflow-y-auto">
                {aiSidebarTab === 'summary' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-border/20 pb-1.5 mb-2">
                      <span className="text-[10px] font-mono text-gray-400 uppercase">Core takeaways</span>
                      <button 
                        onClick={handleCopySummary}
                        className="text-gray-400 hover:text-white p-1 rounded hover:bg-slate-border/20 transition-all"
                        title="Copy summary"
                      >
                        {copied ? <Check className="h-3.5 w-3.5 text-emerald-success" /> : <Copy className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                    <ul className="space-y-2">
                      {activeNote.aiSummary.bulletPoints.map((point, idx) => (
                        <li key={idx} className="flex gap-2 text-xs text-gray-300 items-start">
                          <span className="h-1.5 w-1.5 rounded-full bg-indigo-primary shrink-0 mt-1.5" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {aiSidebarTab === 'terms' && (
                  <div className="space-y-4">
                    <span className="block text-[10px] font-mono text-gray-400 uppercase border-b border-slate-border/20 pb-1.5 mb-2">Glossary dictionary</span>
                    {activeNote.aiSummary.keyTerms && activeNote.aiSummary.keyTerms.length > 0 ? (
                      <div className="space-y-3">
                        {activeNote.aiSummary.keyTerms.map((t, idx) => (
                          <div key={idx} className="p-3 rounded-xl bg-slate-border/10 border border-slate-border/20">
                            <span className="block text-xs font-bold text-white">{t.term}</span>
                            <span className="block text-[11px] text-gray-400 mt-1">{t.definition}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center text-gray-500 text-xs py-8">No key terms defined.</div>
                    )}
                  </div>
                )}

                {aiSidebarTab === 'tasks' && (
                  <div className="space-y-3">
                    <span className="block text-[10px] font-mono text-gray-400 uppercase border-b border-slate-border/20 pb-1.5 mb-2">Suggested review milestones</span>
                    <ul className="space-y-2">
                      {activeNote.aiSummary.actionItems && activeNote.aiSummary.actionItems.map((item, idx) => (
                        <li key={idx} className="flex gap-2.5 text-xs text-gray-300 items-start">
                          <CheckSquare className="h-4 w-4 text-indigo-primary shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Deck generation trigger footer */}
              <div className="p-4 border-t border-slate-border/20 bg-slate-border/5 space-y-2">
                <button
                  onClick={handleCreateFlashcards}
                  className="w-full py-2.5 rounded-xl bg-indigo-primary hover:bg-indigo-primary/95 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-primary/10"
                >
                  <Sparkles className="h-4 w-4 text-white animate-pulse" /> Auto-Extract Study Decks
                </button>
                
                <button
                  onClick={handleRunAISummary}
                  className="w-full py-2 border border-slate-border/40 hover:bg-slate-border/20 text-gray-300 font-semibold text-[10px] transition-colors"
                >
                  Re-Summarize Document
                </button>
              </div>

            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
              <AlertCircle className="h-10 w-10 text-slate-border mb-3 animate-pulse" />
              <p className="text-xs text-white font-semibold">No AI Synthesis Found</p>
              <p className="text-[10px] text-gray-400 mt-1 max-w-[200px]">Click the "Summarize" button in the header to generate definitions, bullets, and tasks.</p>
            </div>
          )
        ) : (
          <div className="flex-1 flex items-center justify-center text-center text-gray-500 py-12">
            <Brain className="h-10 w-10 text-slate-border mb-3" />
            <p className="text-xs">Select a note to load assistant options.</p>
          </div>
        )}
      </div>

    </div>
  );
};

export default Notes;
