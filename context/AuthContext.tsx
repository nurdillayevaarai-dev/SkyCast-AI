import React, { createContext, useContext, useState, useEffect } from 'react';

type AuthContextType = {
  token: string | null;
  userId: number | null;
  email: string | null;
  isLoggedIn: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(
    localStorage.getItem('skycast_token')
  );
  const [userId, setUserId] = useState<number | null>(
    localStorage.getItem('skycast_userId') ? Number(localStorage.getItem('skycast_userId')) : null
  );
  const [email, setEmail] = useState<string | null>(
    localStorage.getItem('skycast_email')
  );

  const API_BASE = (import.meta as any).env?.VITE_API_BASE || 'http://127.0.0.1:5000';

  const login = async (userEmail: string, password: string) => {
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userEmail, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || 'Login failed');
    
    setToken(data.token);
    setUserId(data.user_id);
    setEmail(userEmail);
    localStorage.setItem('skycast_token', data.token);
    localStorage.setItem('skycast_userId', data.user_id);
    localStorage.setItem('skycast_email', userEmail);
  };

  const register = async (userEmail: string, password: string, name: string) => {
    const res = await fetch(`${API_BASE}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: userEmail, password, name }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || 'Registration failed');
    
    setToken(data.token);
    setUserId(data.user_id);
    setEmail(userEmail);
    localStorage.setItem('skycast_token', data.token);
    localStorage.setItem('skycast_userId', data.user_id);
    localStorage.setItem('skycast_email', userEmail);
  };

  const logout = () => {
    setToken(null);
    setUserId(null);
    setEmail(null);
    localStorage.removeItem('skycast_token');
    localStorage.removeItem('skycast_userId');
    localStorage.removeItem('skycast_email');
  };

  return (
    <AuthContext.Provider value={{ token, userId, email, isLoggedIn: !!token, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
