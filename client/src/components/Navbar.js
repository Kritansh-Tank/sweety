import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <nav className="navbar">
      <span className="navbar-brand">
        Sweety – Blood Glucose Tracker
      </span>
      <div className="navbar-links">
        <NavLink to="/readings" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
          Readings
        </NavLink>
        <NavLink to="/reports" className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
          Reports
        </NavLink>
        <span style={{ fontSize: '.85rem', color: '#94a3b8', marginLeft: '.5rem' }}>
          Hi, {user?.name?.split(' ')[0]}
        </span>
        <button className="btn-logout" onClick={handleLogout}>Log out</button>
      </div>
    </nav>
  );
}

