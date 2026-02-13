/**
 * FRONTEND INTEGRATION - Update React to use FastAPI Backend
 * Complete code examples for integrating with MySQL-backed API
 */

export const FRONTEND_INTEGRATION_GUIDE = `

╔════════════════════════════════════════════════════════════════════════╗
║        Frontend Integration - React to FastAPI Backend                 ║
╚════════════════════════════════════════════════════════════════════════╝

This guide shows how to update your existing React frontend to use the
FastAPI backend instead of localStorage.

KEY CHANGES
===========

1. Store JWT token instead of user object
2. Send Authorization header with all requests
3. Replace localStorage session logic with API calls
4. Update AuthContext to use fetch/axios
5. Update all API calls to use backend endpoints

STEP 1: Update AuthContext.tsx
=============================

Replace localStorage session management with API-based auth:

OLD (localStorage):
  - setUser(user) and localStorage.setItem('session')
  - Read from localStorage on app load

NEW (API):
  - Get JWT token from /auth/login or /auth/google
  - Store JWT in memory or localStorage
  - Use JWT for all API requests

STEP 2: Create API Client (axios or fetch)
===========================================

Option A: Using Fetch (no extra dependency):
\\`\\`\\`typescript
// src/utils/api.ts

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

export function getAuthHeader() {
  const token = localStorage.getItem('access_token');
  if (!token) return {};
  
  return {
    'Authorization': \`Bearer \${token}\`
  };
}

export async function apiCall(
  endpoint: string,
  options?: RequestInit
) {
  const response = await fetch(\`\${API_URL}\${endpoint}\`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeader(),
      ...options?.headers
    }
  });
  
  if (response.status === 401) {
    // Token expired, clear and redirect
    localStorage.removeItem('access_token');
    window.location.href = '/signin';
    throw new Error('Unauthorized');
  }
  
  return response.json();
}

// GET request
export async function get(endpoint: string) {
  return apiCall(endpoint, { method: 'GET' });
}

// POST request
export async function post(endpoint: string, data: any) {
  return apiCall(endpoint, {
    method: 'POST',
    body: JSON.stringify(data)
  });
}

// PUT request
export async function put(endpoint: string, data: any) {
  return apiCall(endpoint, {
    method: 'PUT',
    body: JSON.stringify(data)
  });
}

// DELETE request
export async function del(endpoint: string) {
  return apiCall(endpoint, { method: 'DELETE' });
}
\\`\\`\\`

Option B: Using Axios (more features):
\\`\\`\\`typescript
// src/utils/axiosClient.ts
import axios from 'axios';

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api'
});

// Add Authorization header to all requests
client.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = \`Bearer \${token}\`;
  }
  return config;
});

// Handle 401 errors
client.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('access_token');
      window.location.href = '/signin';
    }
    return Promise.reject(error);
  }
);

export default client;
\\`\\`\\`

STEP 3: Create Updated AuthContext.tsx
======================================

\\`\\`\\`typescript
// src/contexts/AuthContext.tsx
import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import * as api from '@/utils/api';

export type AppRole = 'scrum_master' | 'product_owner' | 'developer' | 'freelancer' | 'admin';

export interface UserProfile {
  id: number;
  full_name: string;
  email: string;
  role: AppRole;
  is_active: boolean;
  created_at: string;
  profile?: {
    bio: string;
    github_url: string;
    portfolio_url: string;
    profile_picture: string;
    // ... other profile fields
  };
}

interface AuthContextType {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: (token: string, fullName?: string, email?: string) => Promise<void>;
  logout: () => void;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load current user on mount
  useEffect(() => {
    const loadUser = async () => {
      const token = localStorage.getItem('access_token');
      if (!token) {
        setIsLoading(false);
        return;
      }

      try {
        const userData = await api.get('/auth/me');
        setUser(userData);
      } catch (error) {
        console.error('Failed to load user:', error);
        localStorage.removeItem('access_token');
      } finally {
        setIsLoading(false);
      }
    };

    loadUser();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const response = await api.post('/auth/login', {
      email,
      password
    });

    localStorage.setItem('access_token', response.access_token);
    setUser(response.user);
  }, []);

  const loginWithGoogle = useCallback(async (
    token: string,
    fullName?: string,
    email?: string
  ) => {
    const response = await api.post('/auth/google', {
      token,
      full_name: fullName,
      email
    });

    localStorage.setItem('access_token', response.access_token);
    setUser(response.user);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('access_token');
    setUser(null);
  }, []);

  const updateProfile = useCallback(async (updates: Partial<UserProfile>) => {
    const response = await api.put('/users/me', updates);
    setUser(response);
  }, []);

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated: !!user,
      isLoading,
      login,
      loginWithGoogle,
      logout,
      updateProfile
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
\\`\\`\\`

STEP 4: Update SignIn.tsx
=========================

\\`\\`\\`typescript
// src/pages/SignIn.tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';
import { GoogleLogin } from '@react-oauth/google';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export default function SignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err: any) {
      toast({
        title: 'Login failed',
        description: err.message || 'Invalid email or password',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse: any) => {
    setLoading(true);
    try {
      const decoded: any = jwtDecode(credentialResponse.credential);
      
      await loginWithGoogle(
        credentialResponse.credential,
        decoded.name,
        decoded.email
      );
      
      navigate('/');
    } catch (err: any) {
      toast({
        title: 'Google login failed',
        description: err.message,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    // ... existing sign in form JSX ...
    <form onSubmit={handleSubmit}>
      {/* Email and password fields */}
    </form>
    <GoogleLogin
      onSuccess={handleGoogleSuccess}
      onError={() => console.error('Login failed')}
    />
  );
}
\\`\\`\\`

STEP 5: Update API Calls Throughout App
========================================

Replace all localStorage/mock API calls with real API calls:

Example 1: Projects
\\`\\`\\`typescript
// BEFORE (localStorage)
const projects = JSON.parse(localStorage.getItem('projects')) || [];

// AFTER (API)
const projects = await api.get('/projects');
\\`\\`\\`

Example 2: Create Project
\\`\\`\\`typescript
// BEFORE (localStorage)
const newProject = { id: Date.now(), name, ...};
projects.push(newProject);
localStorage.setItem('projects', JSON.stringify(projects));

// AFTER (API)
const newProject = await api.post('/projects', {
  name,
  description
});
\\`\\`\\`

Example 3: Update Task Status
\\`\\`\\`typescript
// BEFORE (localStorage)
const tasks = JSON.parse(localStorage.getItem('tasks'));
const task = tasks.find(t => t.id === taskId);
task.status = newStatus;
localStorage.setItem('tasks', JSON.stringify(tasks));

// AFTER (API)
await api.put(\`/tasks/\${taskId}\`, {
  status: newStatus
});
\\`\\`\\`

Example 4: Add Task
\\`\\`\\`typescript
import * as api from '@/utils/api';

const handleAddTask = async (taskData) => {
  const newTask = await api.post('/tasks', {
    project_id: projectId,
    sprint_id: sprintId,
    title: taskData.title,
    description: taskData.description,
    priority: taskData.priority
  });
  setTask(newTask);
};
\\`\\`\\`

STEP 6: Frontend .env Configuration
==================================

Create .env.local in project root:

\\`\\`\\`
VITE_API_URL=http://localhost:8000/api
VITE_GOOGLE_CLIENT_ID=your-google-client-id
\\`\\`\\`

STEP 7: Update Components for Loading States
=============================================

Most API calls are now async, so handle loading/error states:

\\`\\`\\`typescript
import { useEffect, useState } from 'react';
import * as api from '@/utils/api';

export function ProjectList() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadProjects = async () => {
      try {
        const data = await api.get('/projects');
        setProjects(data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadProjects();
  }, []);

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <div>
      {projects.map(p => <ProjectCard key={p.id} project={p} />)}
    </div>
  );
}
\\`\\`\\`

STEP 8: Testing the Integration
===============================

1. Start backend:
   cd backend && python app/main.py

2. Update frontend .env:
   VITE_API_URL=http://localhost:8000/api

3. Start frontend:
   npm run dev

4. Test flows:
   - Register new user
   - Login with email/password
   - Login with Google
   - Create project
   - Add tasks
   - Update task status
   - Create discussion

COMMON PATTERNS
==============

Pattern 1: Fetch list on component mount
\\`\\`\\`typescript
useEffect(() => {
  const load = async () => {
    const data = await api.get(\`/projects/\${projectId}/tasks\`);
    setTasks(data);
  };
  load();
}, [projectId]);
\\`\\`\\`

Pattern 2: Handle form submission
\\`\\`\\`typescript
const handleSubmit = async (data) => {
  setLoading(true);
  try {
    const result = await api.post('/tasks', data);
    toast({ title: 'Success' });
    refresh(); // Reload data
  } catch (err) {
    toast({ title: 'Error', description: err.message, variant: 'destructive' });
  } finally {
    setLoading(false);
  }
};
\\`\\`\\`

Pattern 3: Real-time updates
\\`\\`\\`typescript
// Quick update in UI, then sync with API
const updateTaskStatus = async (taskId, status) => {
  // Optimistic update
  setTasks(tasks.map(t => t.id === taskId ? {...t, status} : t));
  
  // Sync with backend
  try {
    await api.put(\`/tasks/\${taskId}\`, {status});
  } catch (err) {
    // Rollback on error
    refresh();
    toast({ title: 'Error', variant: 'destructive' });
  }
};
\\`\\`\\`

MIGRATION CHECKLIST
===================
[ ] Create API client utility (fetch or axios)
[ ] Update AuthContext to use API auth
[ ] Update SignIn with API login
[ ] Update SignUp with API registration
[ ] Replace all localStorage queries with API calls
[ ] Add loading/error states to components
[ ] Update .env configuration
[ ] Test all authentication flows
[ ] Test all CRUD operations
[ ] Verify Authorization headers are sent
[ ] Test on both desktop and mobile
[ ] Check API response times
[ ] Monitor for CORS errors

PERFORMANCE NOTES
=================
- API calls are now async, add loading states
- Cache data appropriately to reduce API calls
- Use pagination for large lists
- Consider SWR or React Query for data fetching
- Implement request debouncing where appropriate

ERROR HANDLING
==============
Common API errors and solutions:

401 Unauthorized:
- Token expired → Refresh or redirect to /signin
- Token invalid → Clear token and logout

403 Forbidden:
- User doesn't have access to resource
- Check role-based permissions

404 Not Found:
- Resource doesn't exist
- Handle gracefully with error message

500 Server Error:
- Backend error
- Log and show generic error message

CORS Error:
- Check CORS origins in backend
- Verify API_URL matches backend origin
`;

export {};
