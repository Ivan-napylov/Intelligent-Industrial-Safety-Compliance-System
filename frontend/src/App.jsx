import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { WebSocketProvider } from './context/WebSocketContext';
import PrivateRoute from './components/Layout/PrivateRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import LiveMonitor from './pages/LiveMonitor';
import Violations from './pages/Violations';
import ViolationDetail from './pages/ViolationDetail';
import Analytics from './pages/Analytics';
import Reports from './pages/Reports';
import Cameras from './pages/Cameras';
import UserManagement from './pages/UserManagement';
import Settings from './pages/Settings';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <WebSocketProvider>
        <Toaster position="top-right" toastOptions={{ duration: 4000 }} />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
          <Route path="/live" element={<PrivateRoute><LiveMonitor /></PrivateRoute>} />
          <Route path="/violations" element={<PrivateRoute><Violations /></PrivateRoute>} />
          <Route path="/violations/:id" element={<PrivateRoute><ViolationDetail /></PrivateRoute>} />
          <Route path="/analytics" element={<PrivateRoute><Analytics /></PrivateRoute>} />
          <Route path="/reports" element={<PrivateRoute><Reports /></PrivateRoute>} />
          <Route path="/cameras" element={<PrivateRoute requiredRole="admin"><Cameras /></PrivateRoute>} />
          <Route path="/users" element={<PrivateRoute requiredRole="admin"><UserManagement /></PrivateRoute>} />
          <Route path="/settings" element={<PrivateRoute requiredRole="admin"><Settings /></PrivateRoute>} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
        </WebSocketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
