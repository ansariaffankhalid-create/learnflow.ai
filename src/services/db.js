import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy 
} from 'firebase/firestore';
import { db, isDemoMode } from './firebase';

// Helper to generate IDs
const generateId = () => Math.random().toString(36).substring(2, 11);

// Initialize localStorage structure if empty
const initLocalStorage = () => {
  if (!localStorage.getItem('lf_notes')) localStorage.setItem('lf_notes', JSON.stringify([]));
  if (!localStorage.getItem('lf_decks')) localStorage.setItem('lf_decks', JSON.stringify([]));
  if (!localStorage.getItem('lf_flashcards')) localStorage.setItem('lf_flashcards', JSON.stringify([]));
  if (!localStorage.getItem('lf_quizzes')) localStorage.setItem('lf_quizzes', JSON.stringify([]));
  if (!localStorage.getItem('lf_tasks')) localStorage.setItem('lf_tasks', JSON.stringify([]));
  if (!localStorage.getItem('lf_stats')) {
    localStorage.setItem('lf_stats', JSON.stringify({
      currentStreak: 0,
      longestStreak: 0,
      lastStudyDay: "",
      totalStudyMinutes: 0,
      notesCount: 0,
      quizzesTaken: 0,
      heatmapData: {}
    }));
  }
};

if (isDemoMode) {
  initLocalStorage();
}

// ==========================================
// 1. NOTES OPERATIONS
// ==========================================
export const getNotes = async (userId) => {
  if (isDemoMode) {
    const notes = JSON.parse(localStorage.getItem('lf_notes'));
    return notes.filter(n => n.userId === userId);
  }
  try {
    const q = query(collection(db, 'notes'), where('userId', '==', userId), orderBy('updatedAt', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ noteId: doc.id, ...doc.data() }));
  } catch (e) {
    console.error("Firestore getNotes error, using fallback:", e);
    const notes = JSON.parse(localStorage.getItem('lf_notes')) || [];
    return notes.filter(n => n.userId === userId);
  }
};

export const saveNote = async (userId, note) => {
  const noteId = note.noteId || generateId();
  const timestamp = new Date().toISOString();
  const noteData = {
    noteId,
    userId,
    title: note.title || "Untitled Note",
    content: note.content || "",
    tags: note.tags || [],
    aiSummary: note.aiSummary || null,
    updatedAt: timestamp,
    createdAt: note.createdAt || timestamp
  };

  if (isDemoMode) {
    let notes = JSON.parse(localStorage.getItem('lf_notes'));
    const index = notes.findIndex(n => n.noteId === noteId);
    if (index >= 0) {
      notes[index] = { ...notes[index], ...noteData, updatedAt: timestamp };
    } else {
      notes.push(noteData);
    }
    localStorage.setItem('lf_notes', JSON.stringify(notes));
    updateLocalStatsCount(userId, 'notesCount', notes.filter(n => n.userId === userId).length);
    return noteData;
  }

  const docRef = doc(db, 'notes', noteId);
  await setDoc(docRef, noteData, { merge: true });
  return noteData;
};

export const deleteNote = async (userId, noteId) => {
  if (isDemoMode) {
    let notes = JSON.parse(localStorage.getItem('lf_notes'));
    notes = notes.filter(n => n.noteId !== noteId);
    localStorage.setItem('lf_notes', JSON.stringify(notes));
    updateLocalStatsCount(userId, 'notesCount', notes.filter(n => n.userId === userId).length);
    return true;
  }
  await deleteDoc(doc(db, 'notes', noteId));
  return true;
};

// ==========================================
// 2. FLASHCARD DECKS & CARDS
// ==========================================
export const getDecks = async (userId) => {
  if (isDemoMode) {
    const decks = JSON.parse(localStorage.getItem('lf_decks'));
    return decks.filter(d => d.userId === userId);
  }
  const q = query(collection(db, 'flashcardDecks'), where('userId', '==', userId));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ deckId: doc.id, ...doc.data() }));
};

export const saveDeck = async (userId, deckTitle, noteId = null) => {
  const deckId = generateId();
  const deckData = {
    deckId,
    userId,
    noteId,
    title: deckTitle,
    createdAt: new Date().toISOString(),
    cardsCount: 0
  };

  if (isDemoMode) {
    let decks = JSON.parse(localStorage.getItem('lf_decks'));
    decks.push(deckData);
    localStorage.setItem('lf_decks', JSON.stringify(decks));
    return deckData;
  }
  await setDoc(doc(db, 'flashcardDecks', deckId), deckData);
  return deckData;
};

export const getFlashcards = async (userId, deckId) => {
  if (isDemoMode) {
    const cards = JSON.parse(localStorage.getItem('lf_flashcards'));
    return cards.filter(c => c.userId === userId && c.deckId === deckId);
  }
  const q = query(collection(db, 'flashcards'), where('deckId', '==', deckId), where('userId', '==', userId));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ cardId: doc.id, ...doc.data() }));
};

export const saveFlashcardsBatch = async (userId, deckId, cardsArray) => {
  const formattedCards = cardsArray.map(c => ({
    cardId: generateId(),
    deckId,
    userId,
    question: c.question,
    answer: c.answer,
    sm2: {
      interval: 1,
      repetition: 0,
      efactor: 2.5
    },
    nextDueDate: new Date().toISOString(),
    lastReviewed: null
  }));

  if (isDemoMode) {
    let cards = JSON.parse(localStorage.getItem('lf_flashcards'));
    cards = [...cards, ...formattedCards];
    localStorage.setItem('lf_flashcards', JSON.stringify(cards));

    // Update deck card count
    let decks = JSON.parse(localStorage.getItem('lf_decks'));
    const deckIdx = decks.findIndex(d => d.deckId === deckId);
    if (deckIdx >= 0) {
      decks[deckIdx].cardsCount = cards.filter(c => c.deckId === deckId).length;
      localStorage.setItem('lf_decks', JSON.stringify(decks));
    }

    return formattedCards;
  }

  for (const card of formattedCards) {
    await setDoc(doc(db, 'flashcards', card.cardId), card);
  }
  // Update parent deck count
  const deckRef = doc(db, 'flashcardDecks', deckId);
  await updateDoc(deckRef, { cardsCount: cardsArray.length });
  return formattedCards;
};

export const updateFlashcardSM2 = async (cardId, sm2Data, nextDueDate) => {
  if (isDemoMode) {
    let cards = JSON.parse(localStorage.getItem('lf_flashcards'));
    const idx = cards.findIndex(c => c.cardId === cardId);
    if (idx >= 0) {
      cards[idx].sm2 = sm2Data;
      cards[idx].nextDueDate = nextDueDate;
      cards[idx].lastReviewed = new Date().toISOString();
      localStorage.setItem('lf_flashcards', JSON.stringify(cards));
    }
    return true;
  }
  const cardRef = doc(db, 'flashcards', cardId);
  await updateDoc(cardRef, { 
    sm2: sm2Data, 
    nextDueDate,
    lastReviewed: new Date().toISOString() 
  });
  return true;
};

// ==========================================
// 3. QUIZZES OPERATIONS
// ==========================================
export const getQuizzes = async (userId) => {
  if (isDemoMode) {
    const quizzes = JSON.parse(localStorage.getItem('lf_quizzes'));
    return quizzes.filter(q => q.userId === userId);
  }
  const q = query(collection(db, 'quizzes'), where('userId', '==', userId), orderBy('completedAt', 'desc'));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ quizId: doc.id, ...doc.data() }));
};

export const saveQuizResult = async (userId, score, correctCount, totalQuestions, noteId = null) => {
  const quizId = generateId();
  const quizData = {
    quizId,
    userId,
    noteId,
    score,
    correctCount,
    totalQuestions,
    completedAt: new Date().toISOString()
  };

  if (isDemoMode) {
    let quizzes = JSON.parse(localStorage.getItem('lf_quizzes'));
    quizzes.push(quizData);
    localStorage.setItem('lf_quizzes', JSON.stringify(quizzes));
    updateLocalStatsCount(userId, 'quizzesTaken', quizzes.filter(q => q.userId === userId).length);
    recordStudyActivity(userId, 15); // Log 15 minutes of study per quiz completed
    return quizData;
  }
  await setDoc(doc(db, 'quizzes', quizId), quizData);
  return quizData;
};

// ==========================================
// 4. PLANNER TASKS
// ==========================================
export const getTasks = async (userId) => {
  if (isDemoMode) {
    const tasks = JSON.parse(localStorage.getItem('lf_tasks'));
    return tasks.filter(t => t.userId === userId);
  }
  const q = query(collection(db, 'tasks'), where('userId', '==', userId));
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({ taskId: doc.id, ...doc.data() }));
};

export const saveTask = async (userId, task) => {
  const taskId = task.taskId || generateId();
  const taskData = {
    taskId,
    userId,
    title: task.title,
    dueDate: task.dueDate || new Date().toISOString(),
    completed: task.completed || false,
    category: task.category || 'Study',
    associatedNoteId: task.associatedNoteId || null
  };

  if (isDemoMode) {
    let tasks = JSON.parse(localStorage.getItem('lf_tasks'));
    const idx = tasks.findIndex(t => t.taskId === taskId);
    if (idx >= 0) {
      tasks[idx] = taskData;
    } else {
      tasks.push(taskData);
    }
    localStorage.setItem('lf_tasks', JSON.stringify(tasks));
    return taskData;
  }
  await setDoc(doc(db, 'tasks', taskId), taskData);
  return taskData;
};

export const deleteTask = async (userId, taskId) => {
  if (isDemoMode) {
    let tasks = JSON.parse(localStorage.getItem('lf_tasks'));
    tasks = tasks.filter(t => t.taskId !== taskId);
    localStorage.setItem('lf_tasks', JSON.stringify(tasks));
    return true;
  }
  await deleteDoc(doc(db, 'tasks', taskId));
  return true;
};

// ==========================================
// 5. USER STATISTICS & HEATMAP
// ==========================================
export const getUserStats = async (userId) => {
  if (isDemoMode) {
    return JSON.parse(localStorage.getItem('lf_stats'));
  }
  const docRef = doc(db, 'userStats', userId);
  const snap = await getDoc(docRef);
  if (snap.exists()) {
    return snap.data();
  } else {
    const defaultStats = {
      userId,
      currentStreak: 0,
      longestStreak: 0,
      lastStudyDay: "",
      totalStudyMinutes: 0,
      notesCount: 0,
      quizzesTaken: 0,
      heatmapData: {}
    };
    await setDoc(docRef, defaultStats);
    return defaultStats;
  }
};

export const recordStudyActivity = async (userId, minutes) => {
  const todayStr = new Date().toISOString().split('T')[0];

  if (isDemoMode) {
    let stats = JSON.parse(localStorage.getItem('lf_stats'));
    
    // Update streak
    const lastDay = stats.lastStudyDay;
    if (lastDay !== todayStr) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];

      if (lastDay === yesterdayStr) {
        stats.currentStreak += 1;
      } else if (lastDay === "") {
        stats.currentStreak = 1;
      } else {
        stats.currentStreak = 1; // reset streak if broken
      }

      if (stats.currentStreak > stats.longestStreak) {
        stats.longestStreak = stats.currentStreak;
      }
      stats.lastStudyDay = todayStr;
    }

    stats.totalStudyMinutes += minutes;
    
    // Heatmap data
    stats.heatmapData[todayStr] = (stats.heatmapData[todayStr] || 0) + minutes;
    
    localStorage.setItem('lf_stats', JSON.stringify(stats));
    return stats;
  }

  // Under real Firebase, this would update stats doc with transaction increments
  return null;
};

// Internal helpers for local stats
const updateLocalStatsCount = (userId, fieldName, count) => {
  if (!isDemoMode) return;
  let stats = JSON.parse(localStorage.getItem('lf_stats'));
  stats[fieldName] = count;
  localStorage.setItem('lf_stats', JSON.stringify(stats));
};
