import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ReadingsPage from './pages/ReadingsPage';
import ReportsPage from './pages/ReportsPage';

function PrivateRoute({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

function PublicRoute({ children }) {
  const { user } = useAuth();
  return !user ? children : <Navigate to="/readings" replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

function AppRoutes() {
  const { user } = useAuth();
  return (
    <>
      {user && <Navbar />}
      <Routes>
        {/* Auth pages — full viewport, no container */}
        <Route path="/login"    element={<PublicRoute><LoginPage /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />

        {/* App pages — padded container */}
        <Route path="/readings" element={
          <PrivateRoute>
            <main style={{ padding: '1.5rem 1rem' }}>
              <div className="container"><ReadingsPage /></div>
            </main>
          </PrivateRoute>
        } />
        <Route path="/reports" element={
          <PrivateRoute>
            <main style={{ padding: '1.5rem 1rem' }}>
              <div className="container"><ReportsPage /></div>
            </main>
          </PrivateRoute>
        } />
        <Route path="*" element={<Navigate to={user ? '/readings' : '/login'} replace />} />
      </Routes>
    </>
  );
}

