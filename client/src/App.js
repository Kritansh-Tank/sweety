import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ReadingsPage from './pages/ReadingsPage';
import ReportsPage from './pages/ReportsPage';
import DoctorDashboardPage from './pages/DoctorDashboardPage';

function PrivateRoute({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

function RoleRoute({ role, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) {
    return <Navigate to={user.role === 'doctor' ? '/doctor' : '/readings'} replace />;
  }
  return children;
}

function PublicRoute({ children }) {
  const { user } = useAuth();
  if (!user) return children;
  return <Navigate to={user.role === 'doctor' ? '/doctor' : '/readings'} replace />;
}

function PageWrapper({ children }) {
  return (
    <main style={{ padding: '1.5rem 1rem' }}>
      <div className="container">{children}</div>
    </main>
  );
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
        {/* Public */}
        <Route path="/login"    element={<PublicRoute><LoginPage /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />

        {/* Patient only */}
        <Route path="/readings" element={
          <RoleRoute role="patient">
            <PageWrapper><ReadingsPage /></PageWrapper>
          </RoleRoute>
        } />
        <Route path="/reports" element={
          <RoleRoute role="patient">
            <PageWrapper><ReportsPage /></PageWrapper>
          </RoleRoute>
        } />

        {/* Doctor only */}
        <Route path="/doctor" element={
          <RoleRoute role="doctor">
            <PageWrapper><DoctorDashboardPage /></PageWrapper>
          </RoleRoute>
        } />

        {/* Catch-all */}
        <Route path="*" element={
          <Navigate to={user ? (user.role === 'doctor' ? '/doctor' : '/readings') : '/login'} replace />
        } />
      </Routes>
    </>
  );
}
