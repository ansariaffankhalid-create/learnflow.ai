import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getNotes, saveQuizResult } from '../services/db';
import { generateQuiz } from '../services/gemini';
import { 
  Plus, 
  Sparkles, 
  Award, 
  ArrowRight, 
  CheckCircle,
  XCircle,
  Clock,
  HelpCircle,
  BookOpen,
  ChevronRight,
  TrendingUp,
  AlertCircle
} from 'lucide-react';

const Quiz = () => {
  const { currentUser, refreshStats } = useAuth();
  const [notes, setNotes] = useState([]);
  const [selectedNote, setSelectedNote] = useState(null);
  const [quizQuestions, setQuizQuestions] = useState([]);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [isAnswerSubmitted, setIsAnswerSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [quizActive, setQuizActive] = useState(false);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [quizLoading, setQuizLoading] = useState(false);
  
  // Timer state
  const [timeLeft, setTimeLeft] = useState(30); // 30 seconds per question
  const [timerIntervalId, setTimerIntervalId] = useState(null);

  useEffect(() => {
    const loadNotes = async () => {
      if (currentUser) {
        const userNotes = await getNotes(currentUser.uid);
        setNotes(userNotes);
      }
    };
    loadNotes();
  }, [currentUser]);

  // Timer tick effect
  useEffect(() => {
    if (quizActive && !quizCompleted && !isAnswerSubmitted) {
      if (timeLeft === 0) {
        // Time out, force submit
        handleSubmitAnswer(null);
      }
      const id = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
      setTimerIntervalId(id);
      return () => clearInterval(id);
    }
  }, [quizActive, isAnswerSubmitted, timeLeft, quizCompleted]);

  // Initiate Quiz Generation
  const handleStartQuiz = async () => {
    if (!selectedNote || !currentUser) return;
    setQuizLoading(true);
    setQuizQuestions([]);
    setCurrentQuestionIdx(0);
    setScore(0);
    setIsAnswerSubmitted(false);
    setSelectedOption(null);
    setQuizCompleted(false);

    try {
      const questions = await generateQuiz(selectedNote.title, selectedNote.content);
      setQuizQuestions(questions);
      setQuizActive(true);
      setTimeLeft(30);
    } catch (e) {
      console.error(e);
      alert("Failed to generate quiz. Please check API connection.");
    } finally {
      setQuizLoading(false);
    }
  };

  const handleSelectOption = (option) => {
    if (isAnswerSubmitted) return;
    setSelectedOption(option);
  };

  const handleSubmitAnswer = (chosenOpt = selectedOption) => {
    if (isAnswerSubmitted) return;
    clearInterval(timerIntervalId);
    setIsAnswerSubmitted(true);

    const isCorrect = chosenOpt === quizQuestions[currentQuestionIdx].correctAnswer;
    if (isCorrect) {
      setScore(prev => prev + 1);
    }
  };

  const handleNextQuestion = () => {
    if (currentQuestionIdx + 1 < quizQuestions.length) {
      setIsAnswerSubmitted(false);
      setSelectedOption(null);
      setCurrentQuestionIdx(prev => prev + 1);
      setTimeLeft(30); // Reset timer
    } else {
      // Quiz completed!
      handleFinishQuiz();
    }
  };

  const handleFinishQuiz = async () => {
    setQuizCompleted(true);
    clearInterval(timerIntervalId);
    
    // Save results
    if (currentUser) {
      const finalPercentage = Math.round((score / quizQuestions.length) * 100);
      await saveQuizResult(
        currentUser.uid, 
        finalPercentage, 
        score, 
        quizQuestions.length, 
        selectedNote.noteId
      );
      refreshStats();
    }
  };

  const handleExitQuiz = () => {
    setQuizActive(false);
    setQuizCompleted(false);
    setSelectedNote(null);
    setQuizQuestions([]);
  };

  return (
    <div className="space-y-8 animate-fade-in select-none">
      
      {/* 1. Setup Screen: Select note to quiz on */}
      {!quizActive && !quizCompleted && (
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="border-b border-slate-border/20 pb-4">
            <h2 className="font-display font-extrabold text-2xl text-white">AI Quiz Arena</h2>
            <p className="text-gray-400 text-xs mt-1">Generate a custom multiple-choice quiz from any of your study documents.</p>
          </div>

          <div className="glass-panel border border-slate-border/30 rounded-3xl p-6 lg:p-8 space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] text-gray-400 uppercase tracking-widest font-bold">Select Study Material</label>
              
              {notes.length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-border/10 border border-slate-border/20 text-center text-xs text-gray-500">
                  You need to create a study note before you can test your knowledge.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 max-h-48 overflow-y-auto pr-1">
                  {notes.map((note) => (
                    <div
                      key={note.noteId}
                      onClick={() => setSelectedNote(note)}
                      className={`
                        p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between
                        ${selectedNote?.noteId === note.noteId 
                          ? 'bg-indigo-primary/10 border-indigo-primary/30 text-white' 
                          : 'bg-slate-border/10 border-slate-border/20 text-gray-400 hover:text-gray-200'
                        }
                      `}
                    >
                      <span className="text-xs font-bold truncate">{note.title}</span>
                      <BookOpen className="h-4 w-4 shrink-0" />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Launch Action */}
            <button
              onClick={handleStartQuiz}
              disabled={!selectedNote || quizLoading}
              className="w-full py-3.5 rounded-xl bg-indigo-primary disabled:bg-slate-border/10 disabled:text-gray-500 disabled:border-transparent text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 shadow-lg shadow-indigo-primary/20"
            >
              {quizLoading ? (
                <>
                  <Sparkles className="h-4 w-4 animate-spin" />
                  Generating Smart Quiz...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 animate-pulse" />
                  Generate AI Quiz
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* 2. Active MCQ Session */}
      {quizActive && !quizCompleted && quizQuestions.length > 0 && (
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="flex items-center justify-between border-b border-slate-border/20 pb-4">
            <div>
              <span className="text-[10px] text-indigo-primary font-bold uppercase tracking-wider">Active Quiz</span>
              <h3 className="font-display font-bold text-md text-white truncate max-w-xs">{selectedNote?.title}</h3>
            </div>
            
            {/* Timer */}
            <div className={`
              flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold font-mono
              ${timeLeft <= 10 ? 'bg-red-danger/10 border border-red-danger/20 text-red-danger animate-pulse' : 'bg-slate-border/20 border border-slate-border/40 text-gray-300'}
            `}>
              <Clock className="h-4 w-4" />
              <span>{timeLeft}S LEFT</span>
            </div>
          </div>

          {/* Progress bar */}
          <div className="w-full h-1.5 rounded-full bg-slate-border/20 overflow-hidden">
            <div 
              className="h-full bg-indigo-primary transition-all duration-300 ease-out"
              style={{ width: `${((currentQuestionIdx + 1) / quizQuestions.length) * 100}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-xs text-gray-400">
            <span>Question {currentQuestionIdx + 1} of {quizQuestions.length}</span>
            <span>Running Score: {score}</span>
          </div>

          {/* Question Box */}
          <div className="glass-panel border border-slate-border/40 rounded-3xl p-6 lg:p-8 space-y-6">
            <h4 className="text-sm font-semibold text-gray-100 leading-relaxed">
              {quizQuestions[currentQuestionIdx].question}
            </h4>

            {/* Answer Choices */}
            <div className="space-y-3">
              {quizQuestions[currentQuestionIdx].options.map((option, idx) => {
                const isSelected = selectedOption === option;
                const isCorrect = option === quizQuestions[currentQuestionIdx].correctAnswer;
                
                // Color highlighting state
                let style = 'bg-slate-border/10 border-slate-border/20 text-gray-300 hover:border-indigo-primary/30';
                if (isAnswerSubmitted) {
                  if (isCorrect) {
                    style = 'bg-emerald-success/15 border-emerald-success/30 text-emerald-success';
                  } else if (isSelected) {
                    style = 'bg-red-danger/15 border-red-danger/30 text-red-danger';
                  } else {
                    style = 'bg-slate-border/5 border-slate-border/10 text-gray-500 pointer-events-none';
                  }
                } else if (isSelected) {
                  style = 'bg-indigo-primary/15 border-indigo-primary/30 text-indigo-primary';
                }

                return (
                  <button
                    key={idx}
                    onClick={() => handleSelectOption(option)}
                    disabled={isAnswerSubmitted}
                    className={`w-full text-left p-4 rounded-xl border transition-all text-xs font-medium flex items-center justify-between ${style}`}
                  >
                    <span>{option}</span>
                    {isAnswerSubmitted && isCorrect && <CheckCircle className="h-4 w-4 shrink-0 text-emerald-success" />}
                    {isAnswerSubmitted && isSelected && !isCorrect && <XCircle className="h-4 w-4 shrink-0 text-red-danger" />}
                  </button>
                );
              })}
            </div>

            {/* Answer explanation disclosure */}
            {isAnswerSubmitted && (
              <div className="p-4 rounded-2xl bg-indigo-primary/5 border border-indigo-primary/20 text-xs text-gray-300 leading-relaxed">
                <span className="block font-bold text-indigo-primary mb-1">AI Explains:</span>
                {quizQuestions[currentQuestionIdx].explanation}
              </div>
            )}

            {/* Controls */}
            <div className="flex justify-end pt-2">
              {!isAnswerSubmitted ? (
                <button
                  onClick={() => handleSubmitAnswer()}
                  disabled={selectedOption === null}
                  className="px-6 py-2.5 rounded-xl bg-indigo-primary disabled:bg-slate-border/15 disabled:text-gray-500 disabled:border-transparent text-white font-semibold text-xs hover:bg-indigo-primary/90 transition-colors"
                >
                  Submit Answer
                </button>
              ) : (
                <button
                  onClick={handleNextQuestion}
                  className="px-6 py-2.5 rounded-xl bg-indigo-primary hover:bg-indigo-primary/90 text-white font-semibold text-xs transition-colors flex items-center gap-1"
                >
                  {currentQuestionIdx + 1 < quizQuestions.length ? 'Next Question' : 'Finish Quiz'}
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
            </div>

          </div>
        </div>
      )}

      {/* 3. Quiz Score Dashboard (Results summary) */}
      {quizCompleted && (
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="glass-panel border border-slate-border/30 rounded-3xl p-6 lg:p-8 text-center space-y-6">
            
            {/* Radial progress mockup using styled borders */}
            <div className="relative h-28 w-28 rounded-full border-[8px] border-slate-border/20 border-t-emerald-success flex items-center justify-center mx-auto animate-spin-slow">
              <div className="absolute inset-0 flex flex-col items-center justify-center animate-counter-spin">
                <span className="text-xl font-bold font-mono text-white">
                  {Math.round((score / quizQuestions.length) * 100)}%
                </span>
                <span className="text-[9px] text-gray-500 uppercase tracking-widest font-semibold mt-0.5">Score</span>
              </div>
            </div>

            <div>
              <h3 className="font-display font-extrabold text-2xl text-white">Quiz Completed!</h3>
              <p className="text-xs text-gray-400 mt-1.5">
                You correctly answered {score} out of {quizQuestions.length} questions.
              </p>
            </div>

            {/* Score Stats Badge */}
            <div className="max-w-xs mx-auto p-4 rounded-2xl bg-black/20 border border-slate-border/30 flex items-center justify-center gap-4">
              <div className="text-center font-mono">
                <span className="block text-[9px] text-gray-500 uppercase">Correct Answers</span>
                <span className="text-md font-bold text-emerald-success">{score}</span>
              </div>
              <div className="h-8 w-px bg-slate-border/40" />
              <div className="text-center font-mono">
                <span className="block text-[9px] text-gray-500 uppercase">Study Gain</span>
                <span className="text-md font-bold text-indigo-primary">+15 MIN</span>
              </div>
            </div>

            {/* Exit controls */}
            <div className="pt-2">
              <button
                onClick={handleExitQuiz}
                className="px-6 py-2.5 rounded-xl bg-indigo-primary hover:bg-indigo-primary/95 text-white font-semibold text-xs transition-colors"
              >
                Return to Quiz Setup
              </button>
            </div>

          </div>

          {/* Question Review Accordion */}
          <div className="space-y-4">
            <h4 className="font-semibold text-xs text-gray-400 uppercase tracking-wider">Review Questions</h4>
            {quizQuestions.map((q, idx) => (
              <div key={idx} className="glass-panel border border-slate-border/20 rounded-2xl p-4 space-y-2.5">
                <span className="block text-[10px] text-gray-400">Question {idx + 1}</span>
                <p className="text-xs font-semibold text-gray-200">{q.question}</p>
                <div className="p-3 rounded-xl bg-slate-border/10 border border-slate-border/25 space-y-1">
                  <div className="text-xs">
                    <span className="font-bold text-emerald-success">Correct Answer: </span>
                    <span className="text-gray-300">{q.correctAnswer}</span>
                  </div>
                  <div className="text-xs italic text-gray-400 mt-1">
                    <span className="font-bold text-indigo-primary not-italic">Why: </span>
                    {q.explanation}
                  </div>
                </div>
              </div>
            ))}
          </div>

        </div>
      )}

    </div>
  );
};

export default Quiz;
