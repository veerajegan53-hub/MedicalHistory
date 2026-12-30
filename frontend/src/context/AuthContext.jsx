import React, { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => {
    const stored = localStorage.getItem('medmango_auth');
    return stored ? JSON.parse(stored) : null;
  });

  const login = (token, role, profile) => {
    const value = { token, role, profile };
    setAuth(value);
    localStorage.setItem('medmango_auth', JSON.stringify(value));
  };

  const logout = () => {
    setAuth(null);
    localStorage.removeItem('medmango_auth');
  };

  return (
    <AuthContext.Provider value={{ auth, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
