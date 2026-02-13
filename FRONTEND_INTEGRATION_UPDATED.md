# Frontend Integration Guide

Complete guide for connecting the React frontend to the FastAPI backend.

## Table of Contents

1. [Overview](#overview)
2. [Environment Setup](#environment-setup)
3. [API Client Setup](#api-client-setup)
4. [Authentication Integration](#authentication-integration)
5. [Component Updates](#component-updates)
6. [Data Fetching Patterns](#data-fetching-patterns)
7. [Error Handling](#error-handling)
8. [Testing](#testing)
9. [Troubleshooting](#troubleshooting)
10. [Migration Checklist](#migration-checklist)

---

## Overview

The frontend connects to the FastAPI backend using REST API calls. Key changes:

- **Remove**: localStorage-based session persistence
- **Add**: JWT token storage in localStorage
- **Remove**: Mock data from `mock-data.ts`
- **Add**: Real API calls to backend
- **Update**: Context providers to use API endpoints
- **Add**: Loading/error states for async operations

## Environment Setup

### Create Frontend Environment File

Create `.env.local` in the project root (frontend):

```env
# Backend API URL
VITE_API_URL=http://localhost:8000/api

# Google OAuth
VITE_GOOGLE_CLIENT_ID=your-google-client-id-here

# Firebase (optional)
VITE_FIREBASE_API_KEY=your-key

# Environment
VITE_ENV=development
```

### Install Dependencies

```bash
npm install axios  # or keep using fetch
npm install --save-dev @types/node
```

---

## API Client Setup

### Create API Client Utility

Create `src/utils/api.ts`:

```typescript
import axios, { AxiosInstance, AxiosError } from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

// Create axios instance
const apiClient: AxiosInstance = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add JWT token to all requests
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle responses
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    if (error.response?.status === 401) {
      // Token expired - clear and redirect to login
      localStorage.removeItem('access_token');
      localStorage.removeItem('user');
      window.location.href = '/sign-in';
    }
    return Promise.reject(error);
  }
);

export default apiClient;
```

### Or Using Fetch

If you prefer not to add axios, use fetch with a wrapper:

Create `src/utils/api.ts`:

```typescript
interface ApiOptions extends RequestInit {
  timeout?: number;
}

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  async request<T>(endpoint: string, options: ApiOptions = {}): Promise<T> {
    const token = localStorage.getItem('access_token');
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const url = `${this.baseUrl}${endpoint}`;
    const response = await fetch(url, {
      ...options,
      headers,
    });

    if (response.status === 401) {
      localStorage.removeItem('access_token');
      localStorage.removeItem('user');
      window.location.href = '/sign-in';
      throw new Error('Unauthorized');
    }

    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
      throw new Error(error.detail || `HTTP ${response.status}`);
    }

    return response.json();
  }

  get<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET' });
  }

  post<T>(endpoint: string, data?: unknown): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  put<T>(endpoint: string, data?: unknown): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
export const api = new ApiClient(API_URL);
```

---

## Authentication Integration

### Update AuthContext

Replace `src/contexts/AuthContext.tsx`:

```typescript
import React, { createContext, useContext, useState, useEffect } from 'react';
import apiClient from '../utils/api';

interface User {
  id: number;
  full_name: string;
  email: string;
  role: 'developer' | 'product_owner' | 'scrum_master' | 'freelancer' | 'admin';
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  signUp: (fullName: string, email: string, password: string) => Promise<void>;
  signInWithGoogle: (token: string) => Promise<boolean>;
  logout: () => void;
  updateProfile: (data: Partial<User>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Check if user is logged in on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const token = localStorage.getItem('access_token');
        if (token) {
          const response = await apiClient.get<User>('/auth/me');
          setUser(response.data);
        }
      } catch {
        localStorage.removeItem('access_token');
        localStorage.removeItem('user');
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  const login = async (email: string, password: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.post<{
        access_token: string;
        user: User;
      }>('/auth/login', { email, password });

      localStorage.setItem('access_token', response.data.access_token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      setUser(response.data.user);
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || 'Login failed';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const signUp = async (fullName: string, email: string, password: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.post<{
        access_token: string;
        user: User;
      }>('/auth/register', { full_name: fullName, email, password });

      localStorage.setItem('access_token', response.data.access_token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      setUser(response.data.user);
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || 'Sign up failed';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const signInWithGoogle = async (token: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.post<{
        access_token: string;
        user: User;
        created: boolean;
      }>('/auth/google', { token });

      localStorage.setItem('access_token', response.data.access_token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
      setUser(response.data.user);

      return response.data.created; // true if new user, false if existing
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || 'Google sign-in failed';
      setError(errorMsg);
      throw new Error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user');
    setUser(null);
  };

  const updateProfile = async (data: Partial<User>) => {
    try {
      const response = await apiClient.put<User>('/users/me', {
        full_name: data.full_name,
        role: data.role,
      });

      setUser(response.data);
      localStorage.setItem('user', JSON.stringify(response.data));
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || 'Profile update failed';
      setError(errorMsg);
      throw new Error(errorMsg);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        error,
        login,
        signUp,
        signInWithGoogle,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
```

### Update SignIn Component

Replace `src/pages/SignIn.tsx`:

```typescript
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';

export const SignIn = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, signInWithGoogle } = useAuth();
  const navigate = useNavigate();

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (error) {
      // Error is handled by AuthContext
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse: any) => {
    setLoading(true);
    try {
      const isNewUser = await signInWithGoogle(credentialResponse.credential);
      if (isNewUser) {
        navigate('/select-role');
      } else {
        navigate('/');
      }
    } catch (error) {
      // Error is handled by AuthContext
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="w-full max-w-md p-8">
        <h2 className="text-2xl font-bold mb-6">Sign In</h2>

        {/* Email/Password Login */}
        <form onSubmit={handleEmailLogin} className="space-y-4 mb-6">
          <Input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={loading}
          />
          <Input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={loading}
          />
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>

        {/* Google OAuth */}
        <div className="flex justify-center">
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => console.log('Google sign-in failed')}
          />
        </div>
      </div>
    </div>
  );
};

export default SignIn;
```

---

## Component Updates

### Update ProjectContext

Create `src/contexts/ProjectContext.tsx`:

```typescript
import React, { createContext, useContext, useState } from 'react';
import apiClient from '../utils/api';

interface ProjectMember {
  id: number;
  full_name: string;
  email: string;
  role: string;
}

interface Project {
  id: number;
  name: string;
  description: string;
  created_by: number;
  created_at: string;
  updated_at: string;
  members?: ProjectMember[];
}

interface ProjectContextType {
  projects: Project[];
  loading: boolean;
  error: string | null;
  fetchProjects: () => Promise<void>;
  createProject: (data: { name: string; description: string }) => Promise<Project>;
  updateProject: (id: number, data: Partial<Project>) => Promise<void>;
  deleteProject: (id: number) => Promise<void>;
  fetchProjectDetails: (id: number) => Promise<Project>;
}

const ProjectContext = createContext<ProjectContextType | undefined>(undefined);

export const ProjectProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get<Project[]>('/projects');
      setProjects(response.data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const createProject = async (data: {
    name: string;
    description: string;
  }): Promise<Project> => {
    setLoading(true);
    try {
      const response = await apiClient.post<Project>('/projects', data);
      setProjects([...projects, response.data]);
      return response.data;
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const updateProject = async (id: number, data: Partial<Project>) => {
    try {
      const response = await apiClient.put<Project>(`/projects/${id}`, data);
      setProjects(
        projects.map((p) => (p.id === id ? response.data : p))
      );
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  const deleteProject = async (id: number) => {
    try {
      await apiClient.delete(`/projects/${id}`);
      setProjects(projects.filter((p) => p.id !== id));
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  const fetchProjectDetails = async (id: number): Promise<Project> => {
    try {
      const response = await apiClient.get<Project>(`/projects/${id}`);
      return response.data;
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  return (
    <ProjectContext.Provider
      value={{
        projects,
        loading,
        error,
        fetchProjects,
        createProject,
        updateProject,
        deleteProject,
        fetchProjectDetails,
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
};

export const useProject = () => {
  const context = useContext(ProjectContext);
  if (!context) {
    throw new Error('useProject must be used within ProjectProvider');
  }
  return context;
};
```

---

## Data Fetching Patterns

### Example: Fetching Data in Components

```typescript
import { useEffect, useState } from 'react';
import apiClient from '../utils/api';

interface Task {
  id: number;
  title: string;
  status: string;
  priority: string;
}

export const TaskList = ({ sprintId }: { sprintId: number }) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchTasks = async () => {
      try {
        const response = await apiClient.get<Task[]>(
          `/tasks/sprint/${sprintId}`
        );
        setTasks(response.data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchTasks();
  }, [sprintId]);

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <ul>
      {tasks.map((task) => (
        <li key={task.id}>{task.title}</li>
      ))}
    </ul>
  );
};
```

### Reusable Hook for Data Fetching

Create `src/hooks/useApi.ts`:

```typescript
import { useState, useEffect } from 'react';
import apiClient from '../utils/api';

interface UseApiOptions {
  skip?: boolean;
}

export const useApi = <T,>(
  endpoint: string,
  options: UseApiOptions = {}
) => {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (options.skip) return;

    const fetchData = async () => {
      setLoading(true);
      try {
        const response = await apiClient.get<T>(endpoint);
        setData(response.data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [endpoint, options.skip]);

  return { data, loading, error };
};

// Usage:
const { data: projects, loading, error } = useApi<Project[]>('/projects');
```

---

## Error Handling

### Global Error Handler

Create error handling UI component:

```typescript
import { useEffect, useState } from 'react';
import { Alert } from '../components/ui/alert';

export const ErrorBoundary = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      setError(event.message);
      setTimeout(() => setError(null), 5000);
    };

    window.addEventListener('error', handleError);
    return () => window.removeEventListener('error', handleError);
  }, []);

  return (
    <>
      {error && <Alert variant="destructive">{error}</Alert>}
      {children}
    </>
  );
};
```

---

## Testing

### Test Authentication Flow

```typescript
// __tests__/auth.test.ts
import { render, screen } from '@testing-library/react';
import { AuthProvider } from '../contexts/AuthContext';

describe('AuthContext', () => {
  it('should load user from token', async () => {
    localStorage.setItem('access_token', 'test-token');
    
    render(
      <AuthProvider>
        <div>Test</div>
      </AuthProvider>
    );

    // Should attempt to fetch /auth/me
  });
});
```

---

## Troubleshooting

### CORS Error

If you see CORS errors:

1. Ensure backend is running on http://localhost:8000
2. Check CORS configuration in `backend/app/main.py`
3. Update `.env.local` API_URL

```env
VITE_API_URL=http://localhost:8000/api
```

### Token Not Persisting

```typescript
// Verify token is saved
console.log(localStorage.getItem('access_token'));

// Check that AuthContext is wrapping your app in App.tsx
<AuthProvider>
  <BrowserRouter>
    <App />
  </BrowserRouter>
</AuthProvider>
```

### API Endpoint Not Found

1. Start backend: `python app/main.py`
2. Check endpoint in swagger: http://localhost:8000/docs
3. Verify endpoint path matches your API client call

### Google OAuth Not Working

1. Verify Google Client ID in `.env.local`
2. Add localhost to authorized origins in Google Cloud Console
3. Check browser console for Google errors

---

## Migration Checklist

- [ ] Create `.env.local` with API URL
- [ ] Create `src/utils/api.ts` API client
- [ ] Update `src/contexts/AuthContext.tsx`
- [ ] Update `src/pages/SignIn.tsx`
- [ ] Update `src/pages/SignUp.tsx`
- [ ] Create `src/contexts/ProjectContext.tsx`
- [ ] Update all components to use API calls instead of mock data
- [ ] Remove mock data imports from `src/data/mock-data.ts`
- [ ] Test authentication flow (sign-up, sign-in, Google OAuth)
- [ ] Test project CRUD operations
- [ ] Test task management
- [ ] Verify error handling
- [ ] Test token refresh on 401
- [ ] Remove localStorage usage from old auth logic
- [ ] Test with backend running
- [ ] Test with CORS enabled

---

## Key API Endpoints Needed

**Authentication**:
- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/google`
- `GET /auth/me`

**Projects**:
- `GET /projects`
- `POST /projects`
- `GET /projects/{id}`
- `PUT /projects/{id}`
- `DELETE /projects/{id}`

**Tasks**:
- `GET /tasks/sprint/{sprint_id}`
- `POST /tasks`
- `PUT /tasks/{id}`
- `DELETE /tasks/{id}`

**Sprints**:
- `GET /sprints/project/{project_id}`
- `POST /sprints`
- `PUT /sprints/{id}`

See [API_REFERENCE.md](../../backend/API_REFERENCE.md) for complete endpoint list.

---

## Next Steps

1. ✅ Backend setup complete
2. → Frontend API integration (this guide)
3. → End-to-end testing
4. → Production deployment

See [DEPLOYMENT_GUIDE.md](../../backend/DEPLOYMENT_GUIDE.md) for deployment instructions.
