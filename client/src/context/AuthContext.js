import React, { createContext, useContext, useState, useCallback } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const stored = localStorage.getItem('sweety_user');
  const [user, setUser]   = useState(stored ? JSON.parse(stored) : null);
  const [token, setToken] = useState(localStorage.getItem('sweety_token') || null);

  const login = useCallback((userData, jwt) => {
    setUser(userData);
    setToken(jwt);
    localStorage.setItem('sweety_user',  JSON.stringify(userData));
    localStorage.setItem('sweety_token', jwt);
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('sweety_user');
    localStorage.removeItem('sweety_token');
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

