import React from 'react';
import { Sidebar } from './Sidebar';
import { Toaster } from './ui/sonner';
import { useAuth } from '@/lib/auth';
import { auth } from '@/lib/firebase';
import { Activity, ShieldAlert, CreditCard, Lock } from 'lucide-react';
import { Button } from './ui/button';
import { useNavigate } from 'react-router-dom';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, tenant, loading } = useAuth();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4 text-slate-500 animate-pulse">
          <Activity size={48} className="text-blue-600 spin-in" />
          <p className="font-medium">Carregando ImobiReq...</p>
        </div>
      </div>
    );
  }

  if (!user) return <>{children}</>;

  // Blocking logic
  const isSuperAdmin = profile?.role === 'superAdmin';
  const isBlocked = tenant?.status === 'blocked';
  const isTrialExpired = tenant?.status === 'trial' && new Date(tenant.trialEndsAt) < new Date();
  const isPaymentOverdue = tenant?.status === 'active' && new Date(tenant.paymentDueAt) < new Date();

  const shouldBlock = (isBlocked || isTrialExpired || isPaymentOverdue) && !isSuperAdmin;

  if (shouldBlock) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-slate-950 p-6">
        <div className="max-w-md w-full bg-white rounded-3xl p-10 text-center shadow-2xl space-y-6">
          <div className="w-20 h-20 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <Lock size={40} />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-black text-slate-900 uppercase italic">Acesso Restrito</h1>
            <p className="text-slate-500 font-medium leading-relaxed">
              {isBlocked ? 'Sua conta foi suspensa por um administrador.' : 
               isTrialExpired ? 'Seu período de teste de 7 dias chegou ao fim.' : 
               'Identificamos uma pendência financeira em sua assinatura.'}
            </p>
          </div>
          <div className="pt-4 space-y-3">
            <Button 
              className="w-full bg-blue-600 hover:bg-blue-700 font-black uppercase tracking-widest py-6"
              onClick={() => navigate('/pricing')}
            >
              Regularizar Assinatura
            </Button>
            <Button 
              variant="ghost"
              className="w-full text-slate-400 font-bold"
              onClick={() => {
                auth.signOut();
                navigate('/');
              }}
            >
              Sair desta conta
            </Button>
            <p className="text-xs text-slate-400 italic pt-2">Dúvidas? Entre em contato com suporte@imobireq.com</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar />
      <main className="pl-64 min-h-screen">
        <header className="h-16 bg-white border-b border-slate-200 px-8 flex items-center justify-between sticky top-0 z-40">
          <div className="flex items-center gap-4">
            <h2 className="text-lg font-semibold text-slate-800 underline decoration-blue-500/30 underline-offset-8 flex items-center gap-2">
              Gestão Corporativa
              {tenant?.status === 'trial' && (
                <span className="no-underline text-[10px] bg-amber-100 text-amber-600 px-2 py-0.5 rounded-full font-black uppercase tracking-widest ml-2">
                  Período de Teste
                </span>
              )}
            </h2>
          </div>
          <div className="flex items-center gap-4 text-sm font-medium text-slate-600">
            <div className="flex flex-col items-end">
              <span className="font-bold text-slate-900">{user.email}</span>
              <span className="text-[10px] text-slate-400 uppercase font-black tracking-widest">{tenant?.name}</span>
            </div>
            <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-black shadow-inner">
              {user.email?.[0].toUpperCase()}
            </div>
          </div>
        </header>
        <div className="p-8">
          {children}
        </div>
      </main>
      <Toaster position="top-right" />
    </div>
  );
};
