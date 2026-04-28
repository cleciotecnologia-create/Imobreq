import React from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users, 
  FileText, 
  Landmark, 
  Settings, 
  LogOut, 
  ClipboardCheck, 
  ShieldAlert, 
  CreditCard, 
  Zap, 
  Globe,
  Building2,
  History,
  User,
  MessageSquare,
  Briefcase,
  FileStack
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';
import { auth } from '@/lib/firebase';
import { useAuth } from '@/lib/auth';

const menuItems = [
  { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
  { icon: MessageSquare, label: 'CRM / Leads', path: '/crm' },
  { icon: Zap, label: 'Produção', path: '/production' },
  { icon: ClipboardCheck, label: 'Processos', path: '/processes' },
  { icon: Briefcase, label: 'Serviços', path: '/services' },
  { icon: FileStack, label: 'Formulários', path: '/forms' },
  { icon: Users, label: 'Clientes', path: '/clients' },
  { icon: FileText, label: 'Documentos', path: '/documents' },
  { icon: Landmark, label: 'Financeiro', path: '/finance' },
  { icon: CreditCard, label: 'Assinatura', path: '/pricing' },
  { icon: Settings, label: 'Configurações', path: '/settings' },
];

export const Sidebar = () => {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const isSuperAdmin = profile?.role === 'superAdmin';
  const isClient = profile?.role === 'client';

  const [viewMode, setViewMode] = React.useState<'production' | 'admin'>(() => {
    return (localStorage.getItem('imobireq_view_mode') as 'production' | 'admin') || 'production';
  });

  const handleModeSwitch = (mode: 'production' | 'admin') => {
    setViewMode(mode);
    localStorage.setItem('imobireq_view_mode', mode);
    if (mode === 'admin') navigate('/admin/dashboard');
    else navigate('/dashboard');
  };

  const adminItems = [
    { icon: LayoutDashboard, label: 'Painel Geral', path: '/admin/dashboard' },
    { icon: Globe, label: 'Escritórios (Tenants)', path: '/admin/tenants' },
    { icon: Users, label: 'Usuários', path: '/admin/users' },
    { icon: Briefcase, label: 'Catálogo de Serviços', path: '/services' },
    { icon: CreditCard, label: 'Planos & SaaS', path: '/pricing' },
    { icon: History, label: 'Auditoria', path: '/admin/audit' },
    { icon: Settings, label: 'Configurações', path: '/settings' },
    { icon: User, label: 'Meu Perfil', path: '/profile' },
    { icon: MessageSquare, label: 'Suporte SaaS', path: '/support' },
  ];

  return (
    <div className="w-68 bg-slate-950 text-white h-screen flex flex-col fixed left-0 top-0 z-50 border-r border-white/5 shadow-2xl">
      <div className="p-8 pb-4">
        <div className="flex items-center gap-3">
          <Link to="/" className="flex flex-col group">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-xl shadow-blue-600/20 group-hover:rotate-12 transition-transform duration-500">
                <span className="text-2xl font-black text-white italic">iR</span>
              </div>
              <span className="text-2xl font-black uppercase italic tracking-tighter text-white">
                Imobi<span className="text-blue-500">Req</span>
              </span>
            </div>
            <div className="flex items-center gap-2 mt-2">
              <div className="h-[1px] flex-1 bg-gradient-to-r from-blue-500/50 to-transparent" />
              <p className="text-[8px] font-black uppercase tracking-[0.3em] text-slate-500 whitespace-nowrap">Regularização Imobiliária</p>
            </div>
          </Link>
        </div>
      </div>
      
      <nav className="flex-1 px-4 py-2 space-y-1 overflow-y-auto custom-scrollbar">
        {isClient ? (
          <NavLink
            to="/portal"
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 px-6 py-4 rounded-2xl transition-all group",
                isActive ? "bg-blue-600 text-white shadow-xl shadow-blue-600/20" : "text-slate-400 hover:bg-white/5 hover:text-white"
              )
            }
          >
            <LayoutDashboard size={20} className="group-hover:rotate-12 transition-transform" />
            <span className="font-bold text-sm uppercase tracking-tight">Meu Portal</span>
          </NavLink>
        ) : (
          (isSuperAdmin && viewMode === 'admin' ? adminItems : menuItems).map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 px-6 py-3.5 rounded-2xl transition-all group relative overflow-hidden",
                  isActive 
                    ? (viewMode === 'admin' ? "bg-amber-600 text-white shadow-xl shadow-amber-600/20" : "bg-blue-600 text-white shadow-xl shadow-blue-600/20") 
                    : "text-slate-500 hover:bg-white/5 hover:text-white"
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && <div className="absolute left-0 top-0 bottom-0 w-1 bg-white/20" />}
                  <item.icon size={18} className={cn("transition-all duration-500 group-hover:scale-125 group-hover:rotate-6", isActive ? "scale-110" : "opacity-70 group-hover:opacity-100")} />
                  <span className="font-black text-[11px] uppercase tracking-wider">{item.label}</span>
                  {isActive && <div className="absolute -right-2 -bottom-2 w-8 h-8 bg-white/10 rounded-full blur-xl" />}
                </>
              )}
            </NavLink>
          ))
        )}
      </nav>

      <div className="p-4 border-t border-slate-800">
        <Button 
          variant="ghost" 
          className="w-full justify-start text-slate-400 hover:text-white hover:bg-slate-800"
          onClick={async () => {
            await auth.signOut();
            navigate('/');
          }}
        >
          <LogOut size={20} className="mr-3" />
          Sair
        </Button>
      </div>
    </div>
  );
};
