import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, orderBy, limit, doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { 
  Building, 
  Users, 
  Activity, 
  ShieldCheck, 
  ArrowUpRight, 
  Search, 
  Filter,
  Globe,
  Settings,
  MoreVertical,
  Zap,
  TrendingUp,
  Cpu,
  RefreshCw,
  Sparkles,
  DollarSign
} from 'lucide-react';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';

const dummyGrowth = [
  { name: 'Jan', tenants: 4, revenue: 1200 },
  { name: 'Fev', tenants: 7, revenue: 2100 },
  { name: 'Mar', tenants: 12, revenue: 3800 },
  { name: 'Abr', tenants: 18, revenue: 5400 },
];

export const SaaSAdmin = () => {
  const [tenants, setTenants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [pulse, setPulse] = useState(false);
  const [stats, setStats] = useState({
    totalTenants: 0,
    activeSubscribers: 0,
    totalProcesses: 0,
    globalRevenue: 'R$ 0'
  });

  useEffect(() => {
    const fetchGlobalData = async () => {
      try {
        const tSnap = await getDocs(collection(db, 'tenants'));
        const pSnap = await getDocs(collection(db, 'processes'));
        
        const tenantData = tSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setTenants(tenantData);

        const totalRevenue = tenantData.reduce((acc, d: any) => {
          const p = d.plan?.toLowerCase();
          if (p === 'pro') return acc + 197;
          if (p === 'enterprise') return acc + 497;
          return acc;
        }, 0);

        setStats({
          totalTenants: tSnap.size,
          activeSubscribers: tenantData.filter((d: any) => d.plan !== 'basic').length,
          totalProcesses: pSnap.size,
          globalRevenue: `R$ ${totalRevenue.toLocaleString('pt-BR')}`
        });
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchGlobalData();
  }, [pulse]);

  const togglePlan = async (tenantId: string, currentPlan: string) => {
    try {
      const nextPlan = currentPlan === 'basic' ? 'pro' : currentPlan === 'pro' ? 'enterprise' : 'basic';
      await updateDoc(doc(db, 'tenants', tenantId), { plan: nextPlan });
      toast.success(`Plano atualizado para ${nextPlan.toUpperCase()}`);
      setPulse(!pulse);
    } catch (err) {
      toast.error('Erro ao atualizar plano');
    }
  };

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-8 duration-700 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-3 mb-3">
             <Badge className="bg-amber-500 text-slate-950 border-none font-black text-[10px] uppercase tracking-[0.2em] px-3 py-1 shadow-xl shadow-amber-500/20">
              Master Control
            </Badge>
            <div className="h-px w-8 bg-slate-200" />
            <Badge className="bg-slate-950 text-white border-none font-black text-[10px] uppercase tracking-[0.2em] px-3 py-1">
              PROD-V2.5
            </Badge>
          </div>
          <h1 className="text-5xl font-black text-slate-950 tracking-tighter uppercase italic leading-none">
            Ecossistema <span className="text-amber-600">SaaS</span>
          </h1>
          <p className="text-slate-400 font-bold uppercase tracking-widest text-[11px] mt-2 italic flex items-center gap-2">
            <Cpu size={14} className="text-amber-500" />
            Infraestrutura: <span className="text-slate-950">Active Engine</span>
          </p>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="bg-white/50 backdrop-blur-md p-4 rounded-2xl border border-slate-100 flex items-center gap-4 shadow-xl shadow-slate-200/20">
            <div className="text-right">
              <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Status Global</p>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-xs font-black text-slate-950 uppercase italic tracking-tighter">Online & Sincronizado</span>
              </div>
            </div>
            <div className="w-10 h-10 bg-slate-950 rounded-xl flex items-center justify-center text-white">
              <RefreshCw size={18} />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminStatCard icon={Globe} label="Total de Tenants" value={stats.totalTenants} trend="+2 hoje" color="amber" />
        <AdminStatCard icon={Users} label="Total Processos" value={stats.totalProcesses} trend="+15%" color="blue" />
        <AdminStatCard icon={TrendingUp} label="MRR Ativo" value={stats.globalRevenue} trend="+8.2%" color="emerald" />
        <AdminStatCard icon={Activity} label="SLA Global" value="99.9" trend="stable" color="purple" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 flex flex-col gap-8">
          <Card className="rounded-[2.5rem] border-none shadow-2xl shadow-slate-200/50 overflow-hidden bg-white p-1">
            <div className="p-8 border-b border-slate-100 flex flex-col md:flex-row justify-between items-center gap-4">
              <div>
                <h3 className="text-2xl font-black italic uppercase tracking-tighter text-slate-950">Central de Tenants</h3>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Escritórios conectados à rede ImobiReq</p>
              </div>
              <div className="flex items-center gap-2 w-full md:w-auto">
                <div className="relative flex-1 md:w-64">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input className="w-full h-11 pl-12 pr-4 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-bold uppercase tracking-tight outline-none focus:ring-4 focus:ring-amber-500/5" placeholder="Filtrar base..." />
                </div>
              </div>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-50/50">
                  <tr>
                    <th className="px-8 py-5 text-left text-[10px] font-black uppercase tracking-widest text-slate-400">Escritório Requerente</th>
                    <th className="px-6 py-5 text-left text-[10px] font-black uppercase tracking-widest text-slate-400">Plano</th>
                    <th className="px-6 py-5 text-left text-[10px] font-black uppercase tracking-widest text-slate-400">Status</th>
                    <th className="px-8 py-5 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {loading ? (
                    <tr><td colSpan={4} className="p-20 text-center text-xs font-black uppercase tracking-widest text-slate-300 italic">Carregando Instâncias...</td></tr>
                  ) : tenants.map((t) => (
                    <tr key={t.id} className="group hover:bg-slate-50/50 transition-all">
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-xl bg-slate-950 flex items-center justify-center text-white group-hover:scale-110 transition-transform">
                            <Building size={18} />
                          </div>
                          <div>
                            <p className="text-sm font-black text-slate-950 uppercase italic tracking-tighter">{t.name}</p>
                            <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">ID: {t.id.slice(0, 8)}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-6">
                        <Badge 
                          onClick={() => togglePlan(t.id, t.plan || 'basic')}
                          className={cn(
                            "cursor-pointer font-black text-[9px] uppercase tracking-widest px-3 py-1 italic",
                            t.plan === 'enterprise' ? "bg-emerald-500 text-slate-950" :
                            t.plan === 'pro' ? "bg-blue-600 text-white" :
                            "bg-slate-200 text-slate-600"
                          )}
                        >
                          {t.plan?.toUpperCase() || 'BASIC'}
                        </Badge>
                      </td>
                      <td className="px-6 py-6">
                        <div className="flex items-center gap-2">
                           <ShieldCheck className="text-emerald-500" size={16} />
                           <span className="text-[10px] font-black text-slate-700 uppercase italic tracking-tight">Ativo</span>
                        </div>
                      </td>
                      <td className="px-8 py-6 text-right">
                        <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl text-slate-300 hover:text-amber-600 transition-all">
                          <ArrowUpRight size={18} />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        <div className="lg:col-span-4 flex flex-col gap-8">
           <Card className="rounded-[2.5rem] border-none shadow-2xl shadow-slate-200/50 overflow-hidden bg-slate-950 p-8 text-white relative">
              <div className="absolute -right-8 -bottom-8 w-40 h-40 bg-amber-500/10 rounded-full blur-3xl" />
              <h3 className="text-xl font-black italic uppercase tracking-tighter mb-6">Métrica de Crescimento</h3>
              <div className="h-48 -mx-4">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dummyGrowth}>
                    <defs>
                      <linearGradient id="colorAdmin" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <Area type="monotone" dataKey="tenants" stroke="#f59e0b" strokeWidth={3} fillOpacity={1} fill="url(#colorAdmin)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-6 flex justify-between items-end">
                <div>
                  <p className="text-[9px] font-black uppercase text-slate-500 mb-1 tracking-widest italic">Expansão Mensal</p>
                  <p className="text-2xl font-black italic tracking-tighter text-amber-500">+12% YoY</p>
                </div>
                <Users className="text-slate-800" size={40} />
              </div>
           </Card>

           <div className="bg-white rounded-[2.5rem] p-8 border border-slate-100 shadow-2xl shadow-slate-200/50">
             <h4 className="text-[10px] font-black uppercase text-slate-400 mb-6 tracking-widest italic">Logs do Sistema</h4>
             <div className="space-y-4">
               {[
                 { msg: 'Novo tenant: Escritório Alpha', time: '10m atrás', type: 'new' },
                 { msg: 'Upgrade de plano: Office Beta', time: '1h atrás', type: 'upgrade' },
                 { msg: 'Sincronização concluída', time: '4h atrás', type: 'sync' }
               ].map((log, i) => (
                 <div key={i} className="flex gap-4 group">
                    <div className="w-1 md:w-1.5 h-auto bg-slate-100 rounded-full group-hover:bg-amber-600 transition-colors" />
                    <div className="flex-1">
                      <p className="text-[11px] font-black text-slate-900 uppercase italic leading-none truncate">{log.msg}</p>
                      <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-1">{log.time}</p>
                    </div>
                 </div>
               ))}
             </div>
           </div>
        </div>
      </div>
    </div>
  );
};

const AdminStatCard = ({ icon: Icon, label, value, trend, color }: any) => {
  const colorMap: any = {
    amber: 'bg-amber-500 text-slate-950',
    blue: 'bg-blue-600 text-white',
    emerald: 'bg-emerald-500 text-white',
    purple: 'bg-slate-950 text-white'
  };

  return (
    <Card className="rounded-[2rem] border-none shadow-2xl shadow-slate-200/50 transition-all bg-white p-6 group">
      <div className="flex justify-between items-center mb-6">
        <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center", colorMap[color])}>
          <Icon size={28} />
        </div>
        <div className="flex flex-col items-end">
          <Badge className="bg-emerald-50 text-emerald-600 border-none font-black text-[9px] uppercase italic tracking-tighter">
            {trend}
          </Badge>
        </div>
      </div>
      <div className="space-y-0.5">
        <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest italic">{label}</p>
        <h3 className="text-4xl font-black text-slate-950 tracking-tighter italic">{value}</h3>
      </div>
    </Card>
  );
};
