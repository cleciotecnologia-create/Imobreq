import React, { useEffect, useState } from 'react';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/auth';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { 
  ClipboardList, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight,
  User,
  Zap,
  Layout
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export const ProductionBoard = () => {
  const { tenant } = useAuth();
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProduction = async () => {
      if (!tenant?.id) return;
      try {
        const q = query(
          collection(db, 'processes'),
          where('tenantId', '==', tenant.id),
          orderBy('updatedAt', 'desc')
        );
        const snap = await getDocs(q);
        setTasks(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchProduction();
  }, [tenant]);

  const columns = [
    { id: 'Inicial', label: 'Triagem', icon: ClipboardList, color: 'text-blue-500 bg-blue-50' },
    { id: 'Em Análise', label: 'Em Produção', icon: Zap, color: 'text-amber-500 bg-amber-50' },
    { id: 'Protocolado', label: 'Protocolado / Cartório', icon: Clock, color: 'text-violet-500 bg-violet-50' },
    { id: 'Concluído', label: 'Finalizado', icon: CheckCircle2, color: 'text-emerald-500 bg-emerald-50' },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <Badge className="bg-blue-100 text-blue-700 border-none font-black text-[10px] uppercase tracking-[0.2em] px-2 py-0.5 mb-2">
            Ambiente de Produção
          </Badge>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight italic uppercase">
            Gestão de <span className="text-blue-600 underline decoration-blue-500/30 underline-offset-8">Produção</span>
          </h1>
        </div>
        <div className="flex bg-white p-1.5 rounded-2xl border border-slate-200">
          <Button variant="ghost" size="sm" className="bg-slate-100 font-bold px-4 rounded-xl">Kanban</Button>
          <Button variant="ghost" size="sm" className="text-slate-400 font-bold px-4">Lista</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 overflow-x-auto pb-4 custom-scrollbar min-h-[600px]">
        {columns.map(col => (
          <div key={col.id} className="flex flex-col gap-4 min-w-[300px]">
            <div className="flex items-center justify-between px-2">
               <div className="flex items-center gap-3">
                <div className={cn("p-2 rounded-xl", col.color)}>
                  <col.icon size={18} />
                </div>
                <h3 className="font-black text-sm text-slate-900 uppercase tracking-tighter italic">{col.label}</h3>
              </div>
              <Badge variant="outline" className="text-[10px] font-bold h-6 min-w-[24px] flex justify-center border-slate-200">
                {tasks.filter(t => t.status === col.id).length}
              </Badge>
            </div>

            <div className="flex-1 space-y-4">
              {tasks.filter(t => t.status === col.id).map(task => (
                <Card key={task.id} className="group border-slate-200 shadow-sm hover:shadow-xl hover:border-blue-400 transition-all cursor-pointer rounded-2xl overflow-hidden bg-white">
                  <CardContent className="p-5 space-y-4">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                         <Badge variant="secondary" className="text-[8px] h-4 bg-slate-100 text-slate-600 border-none font-black uppercase tracking-widest">
                           {task.type}
                         </Badge>
                         <p className="text-[9px] text-slate-300 font-bold">#{task.id.slice(-4).toUpperCase()}</p>
                      </div>
                      <h4 className="font-bold text-slate-900 leading-tight group-hover:text-blue-600 transition-colors uppercase italic tracking-tighter line-clamp-2">
                        {task.title}
                      </h4>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-slate-50">
                      <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-[10px] font-black">
                        {task.clientId?.[0].toUpperCase() || 'C'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[10px] font-bold text-slate-500 italic truncate">Prioridade Alta</p>
                      </div>
                      <Clock size={12} className="text-slate-300 text-[10px]" />
                      <span className="text-[9px] font-bold text-slate-400">
                        {format(new Date(task.updatedAt), "dd/MM", { locale: ptBR })}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
              
              {tasks.filter(t => t.status === col.id).length === 0 && (
                <div className="h-24 border-2 border-dashed border-slate-100 rounded-3xl flex items-center justify-center text-slate-300 text-xs italic">
                  Vazio
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
