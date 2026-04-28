import React, { useEffect, useState } from 'react';
import { collection, query, where, getDocs, limit, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/auth';
import { Badge } from './ui/badge';
import { 
  Briefcase, 
  Users, 
  Clock, 
  AlertTriangle, 
  ArrowUpRight, 
  CheckCircle,
  TrendingUp,
  Activity,
  Zap,
  Building2,
  ChevronRight,
  ArrowRightCircle,
  Landmark
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
} from 'recharts';

import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const dummyData = [
  { name: 'Jan', processos: 12 },
  { name: 'Fev', processos: 19 },
  { name: 'Mar', processos: 15 },
  { name: 'Abr', processos: 22 },
];

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444'];

export const Dashboard = () => {
  const { tenant } = useAuth();
  const [stats, setStats] = useState({
    activeProcesses: 0,
    totalClients: 0,
    pendingLeads: 0,
    cartorioProtocols: 0,
    avgTime: '45 dias'
  });

  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!tenant) return;
      
      try {
        // Stats
        const pQuery = query(collection(db, 'processes'), where('tenantId', '==', tenant.id));
        const pSnapshot = await getDocs(pQuery);
        
        const lQuery = query(collection(db, 'leads'), where('tenantId', '==', tenant.id), where('status', '==', 'new'));
        const lSnapshot = await getDocs(lQuery);

        const clQuery = query(collection(db, 'clients'), where('tenantId', '==', tenant.id));
        const clSnapshot = await getDocs(clQuery);
        
        let protocolCount = 0;
        pSnapshot.docs.forEach(doc => {
            const data = doc.data();
            if (data.protocols) protocolCount += data.protocols.length;
        });

        setStats(prev => ({
          ...prev,
          activeProcesses: pSnapshot.size,
          totalClients: clSnapshot.size,
          pendingLeads: lSnapshot.size,
          cartorioProtocols: protocolCount
        }));
      } catch (err) {
        console.error("Dashboard data fetch error:", err);
      }
    };

    fetchDashboardData();
  }, [tenant]);

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-6 duration-700 pb-20 px-1">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-3">
            <Badge className="bg-blue-600 text-white border-none font-black text-[10px] uppercase tracking-[0.2em] px-3 py-1 shadow-lg shadow-blue-500/20">
              Operational Control
            </Badge>
            <div className="h-px w-8 bg-slate-200" />
            <Badge className={cn(
              "border-none font-black text-[10px] uppercase tracking-[0.2em] px-3 py-1",
              tenant?.plan === 'pro' ? "bg-amber-500 text-slate-950" : 
              tenant?.plan === 'enterprise' ? "bg-emerald-500 text-slate-950" : 
              "bg-slate-200 text-slate-600"
            )}>
              {tenant?.plan || 'Basic'} Tier 
            </Badge>
          </div>
          <h1 className="text-5xl font-black text-slate-950 tracking-tighter uppercase italic leading-none">
            Dashboard <span className="text-blue-600">Principal</span>
          </h1>
          <p className="text-slate-400 font-bold uppercase tracking-widest text-[11px] mt-2 italic flex items-center gap-2">
            <Activity size={14} className="text-blue-500" />
            Performance do Escritório: <span className="text-slate-950">{tenant?.name}</span>
          </p>
        </div>
        <div className="hidden xl:flex items-center gap-4 text-slate-400 text-xs font-black bg-white/50 backdrop-blur-md px-6 py-3 rounded-2xl border border-slate-100 shadow-xl shadow-slate-200/20 italic">
          <Clock size={16} className="text-blue-500" />
          {format(new Date(), "EEEE, dd 'de' MMMM", { locale: ptBR })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          icon={TrendingUp} 
          label="Novos Leads" 
          value={stats.pendingLeads} 
          trend="Pipeline" 
          color="amber"
          isAlert={stats.pendingLeads > 5}
        />
        <StatCard 
          icon={Briefcase} 
          label="Processos Ativos" 
          value={stats.activeProcesses} 
          trend="+12%" 
          color="blue"
        />
        <StatCard 
          icon={Landmark} 
          label="Protocolos Cartório" 
          value={stats.cartorioProtocols} 
          trend="Sincronizado" 
          color="green"
        />
        <StatCard 
          icon={Zap} 
          label="Tempo Ciclo" 
          value={stats.avgTime} 
          trend="-2 dias" 
          color="purple"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 flex flex-col gap-8">
          <Card className="rounded-[2.5rem] shadow-2xl border-none bg-white p-2">
            <div className="p-8 pb-4 flex items-center justify-between">
              <div>
                <h3 className="text-2xl font-black italic uppercase tracking-tighter text-slate-950">Volume Operacional</h3>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Escala de produtividade mensal</p>
              </div>
              <div className="flex gap-2">
                <Badge className="bg-slate-100 text-slate-500 border-none font-bold text-[10px] px-3">2024</Badge>
              </div>
            </div>
            <CardContent className="h-[350px] pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dummyData}>
                  <defs>
                    <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3b82f6" />
                      <stop offset="100%" stopColor="#1d4ed8" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="1 4" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} fontWeight="bold" tickLine={false} axisLine={false} dy={10} />
                  <YAxis stroke="#94A3B8" fontSize={11} fontWeight="bold" tickLine={false} axisLine={false} />
                  <Tooltip 
                    cursor={{ fill: '#f8fafc' }}
                    contentStyle={{ backgroundColor: '#0f172a', borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)' }}
                    itemStyle={{ color: '#fff', fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase' }}
                  />
                  <Bar dataKey="processos" fill="url(#barGradient)" radius={[10, 10, 2, 2]} barSize={50} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {tenant?.plan === 'basic' && (
            <Card className="bg-slate-950 border-none shadow-2xl shadow-blue-900/40 rounded-[2.5rem] overflow-hidden group">
              <CardContent className="p-10 flex flex-col md:flex-row items-center justify-between gap-8 relative">
                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/20 blur-[100px] -translate-y-1/2 translate-x-1/2" />
                <div className="relative z-10 flex flex-col gap-2">
                  <Badge className="bg-blue-600 text-white w-fit font-black text-[9px] uppercase tracking-widest italic py-1 px-3">Unlock Pro Assets</Badge>
                  <h2 className="text-4xl font-black text-white uppercase italic tracking-tighter leading-tight">
                    Upgrade para<br/><span className="text-blue-500 text-5xl">Performance Máxima</span>
                  </h2>
                  <p className="text-slate-400 font-bold text-sm italic max-w-md">Elimine barreiras técnicas e burocráticas. Desbloqueie armazenamento ilimitado e automação IA avançada.</p>
                </div>
                <button 
                  onClick={() => window.location.href = '/pricing'}
                  className="relative z-10 bg-white text-slate-950 px-10 py-5 rounded-2xl font-black uppercase tracking-widest text-xs hover:scale-105 active:scale-95 transition-all shadow-xl shadow-white/10 flex items-center gap-3 shrink-0"
                >
                  Fazer Upgrade
                  <ArrowRightCircle size={18} />
                </button>
                <Zap className="absolute left-0 bottom-0 text-white/[0.03] w-96 h-96 -translate-x-1/2 translate-y-1/2 rotate-12 group-hover:rotate-45 transition-transform duration-1000" />
              </CardContent>
            </Card>
          )}
        </div>

        <div className="lg:col-span-4 flex flex-col gap-6">
          <Card className="rounded-[2.5rem] shadow-2xl border-none bg-blue-600 p-2 text-white overflow-hidden relative">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 blur-[50px] -translate-y-1/2 translate-x-1/2" />
            <div className="p-8 pb-2">
              <h3 className="text-xl font-black italic uppercase tracking-tighter text-white">Insights IA</h3>
              <p className="text-[10px] font-black uppercase tracking-widest text-blue-200 italic">Previsão estratégica de demanda</p>
            </div>
            <CardContent className="pt-4 space-y-6">
              <TypeIndicator label="Usucapião" percentage={45} color="bg-white" textColor="text-blue-100" />
              <TypeIndicator label="Desmembramento" percentage={25} color="bg-blue-300" textColor="text-blue-100" />
              <TypeIndicator label="Retificação" percentage={20} color="bg-blue-400" textColor="text-blue-100" />
              <TypeIndicator label="Averbação" percentage={10} color="bg-blue-900/30" textColor="text-blue-100" />
              
              <div className="p-4 rounded-3xl bg-white/10 backdrop-blur-md border border-white/10 mt-4">
                <p className="text-[10px] font-bold italic leading-relaxed text-blue-50 leading-relaxed">
                  "Observamos um aumento de 15% na demanda por Usucapião Extrajudicial neste trimestre. Considere escalonar o time técnico."
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ icon: Icon, label, value, trend, color, isAlert }: any) => {
  const colorMap: any = {
    blue: 'bg-blue-600 text-white shadow-xl shadow-blue-600/20',
    green: 'bg-emerald-500 text-white shadow-xl shadow-emerald-500/20',
    amber: 'bg-amber-500 text-slate-950 shadow-xl shadow-amber-500/20',
    purple: 'bg-slate-950 text-white shadow-xl shadow-slate-900/20'
  };

  return (
    <Card className="rounded-[2rem] border-none shadow-2xl shadow-slate-200/50 hover:scale-[1.02] transition-all bg-white relative overflow-hidden group p-1">
      <CardContent className="p-6">
        <div className="flex justify-between items-center mb-6">
          <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center", colorMap[color])}>
            <Icon size={28} />
          </div>
          <div className="flex flex-col items-end">
            <span className={cn(
              "text-[9px] px-2 py-1 rounded-full font-black uppercase tracking-tighter mb-1",
              isAlert ? "bg-red-100 text-red-600" : "bg-emerald-100 text-emerald-600"
            )}>
              {trend}
            </span>
            <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Global Trend</span>
          </div>
        </div>
        <div className="space-y-0.5">
          <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest italic">{label}</p>
          <h3 className="text-4xl font-black text-slate-950 tracking-tighter italic">{value}</h3>
        </div>
      </CardContent>
    </Card>
  );
};

const TypeIndicator = ({ label, percentage, color, textColor = "text-slate-500" }: any) => (
  <div className="space-y-2">
    <div className={cn("flex justify-between text-[10px] font-black uppercase tracking-widest italic", textColor)}>
      <span>{label}</span>
      <span>{percentage}%</span>
    </div>
    <div className="h-1.5 w-full bg-black/5 rounded-full overflow-hidden">
      <div className={cn("h-full rounded-full transition-all duration-1000", color)} style={{ width: `${percentage}%` }} />
    </div>
  </div>
);
