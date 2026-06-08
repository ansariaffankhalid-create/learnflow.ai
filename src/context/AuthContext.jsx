import React, { createContext, useState, useEffect, useContext } from 'react';
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut,
  signInWithPopup,
  GoogleAuthProvider
} from 'firebase/auth';
import { auth, isDemoMode } from '../services/firebase';
import { getUserStats } from '../services/db';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isDemo, setIsDemo] = useState(isDemoMode);
  const [userStats, setUserStats] = useState(null);

  // Demo user template
  const DEMO_USER = {
    uid: "demo-student-123",
    email: "student@learnflow.ai",
    displayName: "Elena (Demo Student)",
    photoURL: "https://api.dicebear.com/7.x/adventurer/svg?seed=Elena"
  };

  useEffect(() => {
    if (isDemo) {
      // Load mock demo user
      const savedUser = localStorage.getItem('lf_user');
      if (savedUser) {
        setCurrentUser(JSON.parse(savedUser));
      } else {
        setCurrentUser(null);
      }
      setLoading(false);
    } else {
      // Firebase listener
      const unsubscribe = onAuthStateChanged(auth, async (user) => {
        if (user) {
          setCurrentUser(user);
        } else {
          setCurrentUser(null);
        }
        setLoading(false);
      });
      return unsubscribe;
    }
  }, [isDemo]);

  // Load stats when user changes
  useEffect(() => {
    const fetchStats = async () => {
      if (currentUser) {
        const stats = await getUserStats(currentUser.uid);
        setUserStats(stats);
      } else {
        setUserStats(null);
      }
    };
    fetchStats();
  }, [currentUser]);

  // Helper to refresh stats locally
  const refreshStats = async () => {
    if (currentUser) {
      const stats = await getUserStats(currentUser.uid);
      setUserStats(stats);
    }
  };

  // Sign up
  const signup = async (email, password, displayName) => {
    if (isDemo) {
      const newUser = {
        ...DEMO_USER,
        email,
        displayName: displayName || "New Learner"
      };
      localStorage.setItem('lf_user', JSON.stringify(newUser));
      setCurrentUser(newUser);
      return newUser;
    }

    const credentials = await createUserWithEmailAndPassword(auth, email, password);
    // Real Firebase allows updating profile name after signup
    return credentials.user;
  };

  // Login
  const login = async (email, password) => {
    if (isDemo) {
      if (email && password) {
        const user = {
          ...DEMO_USER,
          email
        };
        localStorage.setItem('lf_user', JSON.stringify(user));
        setCurrentUser(user);
        return user;
      }
      throw new Error("Invalid login email or password");
    }

    const credentials = await signInWithEmailAndPassword(auth, email, password);
    return credentials.user;
  };

  // Google SSO
  const loginWithGoogle = async () => {
    if (isDemo) {
      localStorage.setItem('lf_user', JSON.stringify(DEMO_USER));
      setCurrentUser(DEMO_USER);
      return DEMO_USER;
    }
    const provider = new GoogleAuthProvider();
    const credentials = await signInWithPopup(auth, provider);
    return credentials.user;
  };

  // Logout
  const logout = async () => {
    if (isDemo) {
      localStorage.removeItem('lf_user');
      setCurrentUser(null);
      return;
    }
    await signOut(auth);
  };

  const toggleDemoMode = (enable) => {
    setIsDemo(enable);
    localStorage.removeItem('lf_user');
    setCurrentUser(null);
  };

  const value = {
    currentUser,
    userStats,
    loading,
    isDemo,
    signup,
    login,
    loginWithGoogle,
    logout,
    toggleDemoMode,
    refreshStats
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
