import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth, AuthProvider } from './lib/auth';
import { Layout } from './components/Layout';
import { Login } from './components/Login';
import { Dashboard } from './components/Dashboard';
import { ProcessList } from './components/ProcessList';
import { ClientList } from './components/ClientList';
import { TenantManager } from './components/TenantManager';
import { ClientPortal } from './components/ClientPortal';
import { Pricing } from './components/Pricing';
import { LandingPage } from './components/LandingPage';
import { SaaSAdmin } from './components/SaaSAdmin';
import { ProductionBoard } from './components/ProductionBoard';
import { ServiceList } from './components/ServiceList';
import { FormManager } from './components/FormManager';
import { LeadList } from './components/LeadList';
import { GlobalDocumentManager } from './components/GlobalDocumentManager';
import { FinanceManager } from './components/FinanceManager';
import { SettingsManager } from './components/SettingsManager';

const ProtectedRoute = ({ children, requireSuper, requireClient }: { children: React.ReactNode, requireSuper?: boolean, requireClient?: boolean }) => {
  const { user, profile, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/" />;
  if (requireSuper && profile?.role !== 'superAdmin') return <Navigate to="/dashboard" />;
  if (requireClient && profile?.role !== 'client') return <Navigate to="/dashboard" />;
  
  // If a standard user tries to access /portal, redirect to dashboard
  if (!requireClient && !requireSuper && profile?.role === 'client' && window.location.pathname !== '/portal') {
    return <Navigate to="/portal" />;
  }

  return <Layout>{children}</Layout>;
};

const AuthRedirect = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/dashboard" />;
  return <>{children}</>;
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<AuthRedirect><Login /></AuthRedirect>} />
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/portal" element={<ProtectedRoute requireClient><ClientPortal /></ProtectedRoute>} />
          <Route path="/crm" element={<ProtectedRoute><LeadList /></ProtectedRoute>} />
          <Route path="/processes" element={<ProtectedRoute><ProcessList /></ProtectedRoute>} />
          <Route path="/services" element={<ProtectedRoute><ServiceList /></ProtectedRoute>} />
          <Route path="/forms" element={<ProtectedRoute><FormManager /></ProtectedRoute>} />
          <Route path="/clients" element={<ProtectedRoute><ClientList /></ProtectedRoute>} />
          <Route path="/pricing" element={<ProtectedRoute><Pricing /></ProtectedRoute>} />
          <Route path="/production" element={<ProtectedRoute><ProductionBoard /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><div className="p-8 font-black uppercase italic tracking-tighter"><h1>Meu Perfil</h1><p className="mt-4 text-slate-500">Gerencie suas informações pessoais e segurança.</p></div></ProtectedRoute>} />
          <Route path="/documents" element={<ProtectedRoute><GlobalDocumentManager /></ProtectedRoute>} />
          <Route path="/finance" element={<ProtectedRoute><FinanceManager /></ProtectedRoute>} />
          <Route path="/settings" element={<ProtectedRoute><SettingsManager /></ProtectedRoute>} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
