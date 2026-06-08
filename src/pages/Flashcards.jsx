import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getDecks, getFlashcards, updateFlashcardSM2, recordStudyActivity } from '../services/db';
import { 
  Plus, 
  Sparkles, 
  Layers, 
  ArrowRight, 
  ArrowLeft,
  RotateCw, 
  ThumbsUp, 
  CheckCircle,
  AlertCircle,
  HelpCircle,
  Flame,
  ChevronRight
} from 'lucide-react';

const Flashcards = () => {
  const { currentUser, refreshStats } = useAuth();
  const [decks, setDecks] = useState([]);
  const [activeDeck, setActiveDeck] = useState(null);
  const [cards, setCards] = useState([]);
  const [currentCardIdx, setCurrentCardIdx] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [sessionCompleted, setSessionCompleted] = useState(false);
  const [reviewsDone, setReviewsDone] = useState(0);

  // Load decks
  const loadDecks = async () => {
    if (currentUser) {
      const userDecks = await getDecks(currentUser.uid);
      setDecks(userDecks);
    }
  };

  useEffect(() => {
    loadDecks();
  }, [currentUser]);

  // Start active review session
  const handleStartSession = async (deck) => {
    if (!currentUser) return;
    setActiveDeck(deck);
    setCards([]);
    setCurrentCardIdx(0);
    setIsFlipped(false);
    setSessionCompleted(false);
    setReviewsDone(0);

    const deckCards = await getFlashcards(currentUser.uid, deck.deckId);
    
    // Filter cards due today (or all cards if none are due)
    const today = new Date();
    const dueCards = deckCards.filter(c => {
      if (!c.nextDueDate) return true;
      return new Date(c.nextDueDate) <= today;
    });

    // Fallback to all cards if none are strictly due
    setCards(dueCards.length > 0 ? dueCards : deckCards);
    setIsSessionActive(true);
  };

  // SM-2 Algorithm Calculation
  const handleGradeCard = async (quality) => {
    if (cards.length === 0) return;
    const card = cards[currentCardIdx];
    
    let { repetition, interval, efactor } = card.sm2 || { repetition: 0, interval: 1, efactor: 2.5 };

    if (quality >= 3) {
      if (repetition === 0) {
        interval = 1;
      } else if (repetition === 1) {
        interval = 4; // 4 days instead of 6 for rapid early reviews
      } else {
        interval = Math.ceil(interval * efactor);
      }
      repetition++;
    } else {
      repetition = 0;
      interval = 1;
    }

    // E-factor calculation formula
    efactor = efactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
    if (efactor < 1.3) efactor = 1.3;

    // Calculate next due date
    const nextDueDate = new Date();
    nextDueDate.setDate(nextDueDate.getDate() + interval);

    // Save SM-2 updates to database
    await updateFlashcardSM2(card.cardId, { repetition, interval, efactor }, nextDueDate.toISOString());
    setReviewsDone(prev => prev + 1);

    // Next Card
    if (currentCardIdx + 1 < cards.length) {
      setIsFlipped(false);
      // Wait for flip back transition to end before switching text
      setTimeout(() => {
        setCurrentCardIdx(currentCardIdx + 1);
      }, 200);
    } else {
      // Completed session
      setSessionCompleted(true);
      await recordStudyActivity(currentUser.uid, cards.length * 2); // 2 minutes study per card
      refreshStats();
    }
  };

  const handleEndSession = () => {
    setIsSessionActive(false);
    setActiveDeck(null);
    setCards([]);
    loadDecks();
  };

  return (
    <div className="space-y-8 animate-fade-in select-none">
      
      {/* View 1: Decks Overview Catalog */}
      {!isSessionActive && (
        <>
          <div className="flex items-center justify-between border-b border-slate-border/20 pb-4">
            <div>
              <h2 className="font-display font-extrabold text-2xl text-white">Study Decks</h2>
              <p className="text-gray-400 text-xs mt-1">Review active decks to enhance knowledge retention via Spaced Repetition.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {decks.length === 0 ? (
              <div className="col-span-full glass-panel rounded-3xl p-12 text-center border border-slate-border/30">
                <Layers className="h-12 w-12 text-slate-border mx-auto mb-4" />
                <h3 className="font-semibold text-white">No Decks Found</h3>
                <p className="text-xs text-gray-400 mt-2 max-w-sm mx-auto">Click "Auto-Extract Study Decks" inside any of your AI Summarized notes to automatically build spaced repetition cards.</p>
              </div>
            ) : (
              decks.map((deck) => (
                <div 
                  key={deck.deckId}
                  className="glass-panel border border-slate-border/30 rounded-2xl p-5 hover:border-indigo-primary/30 transition-all hover:-translate-y-0.5 flex flex-col justify-between"
                >
                  <div>
                    <span className="text-[10px] text-gray-500 font-mono font-bold uppercase">Spaced Repetition Deck</span>
                    <h3 className="font-display font-bold text-md text-white mt-1">{deck.title}</h3>
                    
                    <div className="flex items-center gap-3 mt-4">
                      <span className="text-xs text-indigo-primary font-bold px-2 py-0.5 rounded-lg bg-indigo-primary/10 border border-indigo-primary/20">
                        {deck.cardsCount || 0} Cards
                      </span>
                      <span className="text-xs text-gray-400">
                        Created {new Date(deck.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleStartSession(deck)}
                    disabled={deck.cardsCount === 0}
                    className="w-full mt-6 py-2.5 rounded-xl bg-indigo-primary/15 border border-indigo-primary/30 hover:bg-indigo-primary/25 disabled:bg-slate-border/10 disabled:border-transparent disabled:text-gray-500 text-indigo-primary font-semibold text-xs transition-colors flex items-center justify-center gap-1.5"
                  >
                    Start Study Session <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </>
      )}

      {/* View 2: Active Flashcard Reviewer Session */}
      {isSessionActive && (
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="flex items-center justify-between border-b border-slate-border/20 pb-4">
            <div>
              <span className="text-[10px] text-indigo-primary font-bold uppercase tracking-wider">Active Session</span>
              <h2 className="font-display font-bold text-xl text-white">{activeDeck?.title}</h2>
            </div>
            <button 
              onClick={handleEndSession}
              className="text-xs text-gray-400 hover:text-white font-semibold"
            >
              Exit Session
            </button>
          </div>

          {!sessionCompleted ? (
            cards.length > 0 ? (
              <div className="space-y-6">
                
                {/* Session Progress Header */}
                <div className="flex items-center justify-between text-xs text-gray-400">
                  <span>Progress: {currentCardIdx + 1} / {cards.length} cards</span>
                  <span>{reviewsDone} reviews this session</span>
                </div>

                {/* Progress bar */}
                <div className="w-full h-1.5 rounded-full bg-slate-border/20 overflow-hidden">
                  <div 
                    className="h-full bg-indigo-primary transition-all duration-300 ease-out"
                    style={{ width: `${((currentCardIdx + 1) / cards.length) * 100}%` }}
                  />
                </div>

                {/* 3D Flappable Card Wrapper */}
                <div 
                 className="relative h-80 w-full cursor-pointer perspective-1000"
                  onClick={() => setIsFlipped(!isFlipped)}
                >
                  <div className={`
                    absolute inset-0 w-full h-full rounded-3xl transition-transform duration-500 transform-style-3d relative
                    ${isFlipped ? 'rotate-y-180' : ''}
                  `}>
                    
                    {/* CARD FRONT: The Question */}
                    <div className="absolute inset-0 w-full h-full backface-hidden glass-panel border border-slate-border/50 rounded-3xl p-8 flex flex-col justify-between shadow-2xl">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-indigo-primary font-bold uppercase tracking-widest">Question</span>
                        <HelpCircle className="h-5 w-5 text-indigo-primary" />
                      </div>
                      
                      <p className="text-center text-sm md:text-md text-gray-100 font-semibold px-4 my-auto select-text leading-relaxed">
                        {cards[currentCardIdx].question}
                      </p>

                      <span className="text-center text-[10px] text-gray-500 font-medium">Click Card to Flip & Reveal Answer</span>
                    </div>

                    {/* CARD BACK: The Answer */}
                    <div className="absolute inset-0 w-full h-full backface-hidden rotate-y-180 glass-panel border border-indigo-primary/30 rounded-3xl p-8 flex flex-col justify-between shadow-2xl bg-indigo-primary/5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-emerald-success font-bold uppercase tracking-widest">Answer Key</span>
                        <CheckCircle className="h-5 w-5 text-emerald-success" />
                      </div>
                      
                      <p className="text-center text-xl text-red-500 font-bold">
                               {cards[currentCardIdx].answer}
                        </p>

                      <span className="text-center text-[10px] text-gray-500 font-medium">Click Card to Flip Back</span>
                    </div>

                  </div>
                </div>

                {/* SM-2 Difficulty Evaluation buttons (Only visible when flipped) */}
                <div className={`
                  grid grid-cols-3 gap-4 pt-4 transition-all duration-300
                  ${isFlipped ? 'opacity-100 pointer-events-auto' : 'opacity-20 pointer-events-none'}
                `}>
                  <button
                    onClick={() => handleGradeCard(2)} // Again (Hard)
                    className="py-3 rounded-xl border border-red-danger/30 bg-red-danger/5 hover:bg-red-danger/10 text-red-danger font-semibold text-xs transition-all flex flex-col items-center gap-1"
                  >
                    <span className="text-xs">Again</span>
                    <span className="text-[9px] text-red-danger/70 font-normal">Review soon</span>
                  </button>

                  <button
                    onClick={() => handleGradeCard(4)} // Good (Medium)
                    className="py-3 rounded-xl border border-indigo-primary/30 bg-indigo-primary/5 hover:bg-indigo-primary/10 text-indigo-primary font-semibold text-xs transition-all flex flex-col items-center gap-1"
                  >
                    <span className="text-xs">Good</span>
                    <span className="text-[9px] text-indigo-primary/70 font-normal">Medium delay</span>
                  </button>

                  <button
                    onClick={() => handleGradeCard(5)} // Easy (Pass)
                    className="py-3 rounded-xl border border-emerald-success/30 bg-emerald-success/5 hover:bg-emerald-success/10 text-emerald-success font-semibold text-xs transition-all flex flex-col items-center gap-1"
                  >
                    <span className="text-xs">Easy</span>
                    <span className="text-[9px] text-emerald-success/70 font-normal">Long delay</span>
                  </button>
                </div>

              </div>
            ) : (
              <div className="glass-panel rounded-3xl p-12 text-center border border-slate-border/30">
                <AlertCircle className="h-12 w-12 text-slate-border mx-auto mb-4" />
                <h3 className="font-semibold text-white">No Due Cards</h3>
                <p className="text-xs text-gray-400 mt-2 max-w-xs mx-auto">You've cleared all scheduled study cards for today. Keep up the great work!</p>
                <button 
                  onClick={handleEndSession}
                  className="mt-6 px-4 py-2 rounded-xl bg-indigo-primary text-white font-semibold text-xs hover:bg-indigo-primary/90 transition"
                >
                  Return to Decks
                </button>
              </div>
            )
          ) : (
            // Session Completion Screen
            <div className="glass-panel border border-emerald-success/20 bg-emerald-success/5 rounded-3xl p-8 text-center space-y-6">
              <div className="h-16 w-16 rounded-full bg-emerald-success/10 border border-emerald-success/30 flex items-center justify-center mx-auto text-emerald-success">
                <CheckCircle className="h-8 w-8" />
              </div>

              <div>
                <h3 className="font-display font-extrabold text-2xl text-white">Session Completed!</h3>
                <p className="text-xs text-gray-400 mt-1.5">You reviewed {cards.length} cards and scheduled them for future study.</p>
              </div>

              {/* Study stats update notice */}
              <div className="max-w-xs mx-auto p-4 rounded-2xl bg-black/20 border border-slate-border/30 flex items-center justify-center gap-4">
                <div className="text-center">
                  <span className="block text-[10px] text-gray-500 uppercase">Minutes Gained</span>
                  <span className="text-lg font-bold font-mono text-emerald-success">+{cards.length * 2} MIN</span>
                </div>
                <div className="h-8 w-px bg-slate-border/40" />
                <div className="text-center">
                  <span className="block text-[10px] text-gray-500 uppercase">Cards Reviewed</span>
                  <span className="text-lg font-bold font-mono text-indigo-primary">{cards.length}</span>
                </div>
              </div>

              <button
                onClick={handleEndSession}
                className="px-6 py-2.5 rounded-xl bg-indigo-primary hover:bg-indigo-primary/95 text-white font-semibold text-xs transition-colors"
              >
                Close Session
              </button>
            </div>
          )}
        </div>
      )}

    </div>
  );
};

export default Flashcards;
