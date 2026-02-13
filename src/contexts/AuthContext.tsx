import React, { createContext, useContext, useState, useCallback } from "react";

export type AppRole = "scrum_master" | "product_owner" | "developer" | "freelancer" | "admin";
export type ProficiencyLevel = "beginner" | "intermediate" | "advanced" | "expert";
export type AvailabilityStatus = "open" | "not_available";

export interface UserSkill {
  name: string;
  proficiency: ProficiencyLevel;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  countryCode: string;
  address: string;
  role: AppRole;
  skills: UserSkill[];
  yearsOfExperience: number;
  githubUrl: string;
  portfolioUrl: string;
  availability: AvailabilityStatus;
  profilePicture: string;
  isPublic: boolean;
  hourlyRate: number;
  bio: string;
  services: string[];
  createdAt: string;
}

interface AuthContextType {
  user: UserProfile | null;
  isAuthenticated: boolean;
  signIn: (email: string, password: string) => boolean;
  signInWithGoogle: (payload: { fullName: string; email: string; profilePicture?: string; role?: AppRole; google?: boolean }) => { success: boolean; created: boolean; user?: UserProfile };
  signUp: (profile: Omit<UserProfile, "id" | "createdAt">, password: string) => boolean;
  signOut: () => void;
  updateProfile: (updates: Partial<UserProfile>) => void;
  allUsers: UserProfile[];
}

const AuthContext = createContext<AuthContextType | null>(null);

const USERS_KEY = "scrumflow_users";
const SESSION_KEY = "scrumflow_session";
const PASSWORDS_KEY = "scrumflow_passwords";

function loadUsers(): UserProfile[] {
  try {
    const data = localStorage.getItem(USERS_KEY);
    return data ? JSON.parse(data) : [];
  } catch { return []; }
}

function saveUsers(users: UserProfile[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function loadPasswords(): Record<string, string> {
  try {
    const data = localStorage.getItem(PASSWORDS_KEY);
    return data ? JSON.parse(data) : {};
  } catch { return {}; }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [allUsers, setAllUsers] = useState<UserProfile[]>(loadUsers);
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const sessionId = localStorage.getItem(SESSION_KEY);
      if (!sessionId) return null;
      const users = loadUsers();
      return users.find(u => u.id === sessionId) || null;
    } catch { return null; }
  });

  const signIn = useCallback((email: string, password: string): boolean => {
    const users = loadUsers();
    const passwords = loadPasswords();
    const found = users.find(u => u.email === email);
    if (found && passwords[found.id] === password) {
      setUser(found);
      localStorage.setItem(SESSION_KEY, found.id);
      return true;
    }
    return false;
  }, []);

  const signUp = useCallback((profile: Omit<UserProfile, "id" | "createdAt">, password: string): boolean => {
    const users = loadUsers();
    if (users.find(u => u.email === profile.email)) return false;
    const newUser: UserProfile = {
      ...profile,
      id: `user_${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    const updated = [...users, newUser];
    saveUsers(updated);
    setAllUsers(updated);
    const passwords = loadPasswords();
    passwords[newUser.id] = password;
    localStorage.setItem(PASSWORDS_KEY, JSON.stringify(passwords));
    setUser(newUser);
    localStorage.setItem(SESSION_KEY, newUser.id);
    return true;
  }, []);

  const signInWithGoogle = useCallback((payload: { fullName: string; email: string; profilePicture?: string; role?: AppRole; google?: boolean }) => {
    const users = loadUsers();
    const existing = users.find(u => u.email === payload.email);
    if (existing) {
      setUser(existing);
      localStorage.setItem(SESSION_KEY, existing.id);
      return { success: true, created: false, user: existing };
    }

    const newUser: UserProfile = {
      id: `user_${Date.now()}`,
      fullName: payload.fullName,
      email: payload.email,
      phone: "",
      countryCode: "",
      address: "",
      role: payload.role || "developer",
      skills: [],
      yearsOfExperience: 0,
      githubUrl: "",
      portfolioUrl: "",
      availability: "open",
      profilePicture: payload.profilePicture || "",
      isPublic: true,
      hourlyRate: 0,
      bio: "",
      services: [],
      createdAt: new Date().toISOString(),
    };

    const updated = [...users, newUser];
    saveUsers(updated);
    setAllUsers(updated);
    setUser(newUser);
    localStorage.setItem(SESSION_KEY, newUser.id);
    return { success: true, created: true, user: newUser };
  }, []);

  const signOut = useCallback(() => {
    setUser(null);
    localStorage.removeItem(SESSION_KEY);
  }, []);

  const updateProfile = useCallback((updates: Partial<UserProfile>) => {
    setUser(prev => {
      if (!prev) return prev;
      const updated = { ...prev, ...updates };
      const users = loadUsers().map(u => u.id === updated.id ? updated : u);
      saveUsers(users);
      setAllUsers(users);
      return updated;
    });
  }, []);

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, signIn, signInWithGoogle, signUp, signOut, updateProfile, allUsers }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
