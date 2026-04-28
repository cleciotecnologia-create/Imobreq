import React, { useEffect, useState } from 'react';
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/auth';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from './ui/card';
import { Badge } from './ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { FileText, Clock, CheckCircle2, AlertCircle, ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ScrollArea } from './ui/scroll-area';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export const ClientPortal = () => {
  const { profile, user } = useAuth();
  const [processes, setProcesses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tenantInfo, setTenantInfo] = useState<any>(null);

  useEffect(() => {
    const fetchClientData = async () => {
      if (!profile?.clientId) return;
      setLoading(true);
      try {
        // Fetch Tenant Info for branding
        if (profile.tenantId) {
          const tDoc = await getDoc(doc(db, 'tenants', profile.tenantId));
          if (tDoc.exists()) setTenantInfo(tDoc.data());
        }

        // Fetch Processes
        const q = query(
          collection(db, 'processes'), 
          where('clientId', '==', profile.clientId)
        );
        const snapshot = await getDocs(q);
        const pData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setProcesses(pData);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchClientData();
  }, [profile]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500 pb-12">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <Badge variant="outline" className="mb-2 text-blue-600 border-blue-200 bg-blue-50">Portal do Cliente</Badge>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">Bem-vindo, {profile?.displayName || 'Cliente'}</h1>
          <p className="text-slate-500 mt-1">Acompanhe o status e documentos de seus processos em {tenantInfo?.name || 'seu escritório'}.</p>
        </div>
        <div className="flex items-center gap-3 bg-white p-3 rounded-xl border border-slate-200 shadow-sm">
          <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
            {profile?.displayName?.[0]?.toUpperCase() || 'C'}
          </div>
          <div className="text-sm">
            <p className="font-bold text-slate-800 leading-none">{profile?.displayName}</p>
            <p className="text-slate-500 text-xs mt-1">{user?.email}</p>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard 
          icon={Clock} 
          title="Em Andamento" 
          count={processes.length} 
          color="blue" 
        />
        <StatCard 
          icon={CheckCircle2} 
          title="Concluídos" 
          count={0} 
          color="green" 
        />
        <StatCard 
          icon={AlertCircle} 
          title="Pendências" 
          count={0} 
          color="amber" 
        />
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <FileText className="text-blue-500" />
          Seus Processos
        </h2>
        
        {processes.length === 0 ? (
          <Card className="border-dashed border-2 py-12">
            <CardContent className="flex flex-col items-center justify-center text-slate-400">
              <FileText size={48} className="mb-4 opacity-20" />
              <p>Nenhum processo vinculado ao seu perfil ainda.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-6">
            {processes.map(process => (
              <Card key={process.id} className="overflow-hidden border-slate-200 hover:border-blue-300 transition-colors shadow-sm">
                <div className="flex flex-col md:flex-row">
                  <div className="p-6 md:w-2/3 border-b md:border-b-0 md:border-r border-slate-100">
                    <div className="flex items-center justify-between mb-4">
                      <Badge variant="secondary" className="uppercase text-[10px] tracking-wider">{process.type}</Badge>
                      <Badge className="bg-blue-50 text-blue-700 border-blue-100">{process.status}</Badge>
                    </div>
                    <h3 className="text-xl font-bold text-slate-900 mb-2">{process.title}</h3>
                    <p className="text-slate-500 text-sm leading-relaxed line-clamp-2">{process.description}</p>
                    
                    <div className="mt-6">
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Linha do Tempo</h4>
                      <div className="relative pl-6 space-y-4 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-[2px] before:bg-slate-100">
                        <TimelineItem 
                          active 
                          title="Abertura do Processo" 
                          date={process.createdAt ? format(new Date(process.createdAt), "dd/MM/yyyy HH:mm", { locale: ptBR }) : '---'} 
                        />
                        <TimelineItem title="Análise Documental" current />
                        <TimelineItem title="Protocolo no Cartório" />
                      </div>
                    </div>
                  </div>
                  
                  <div className="p-6 md:w-1/3 bg-slate-50/50">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Documentos do Processo</h4>
                    <ScrollArea className="h-48 pr-4">
                      <div className="space-y-2">
                        <DocumentLink name="Matrícula do Imóvel" status="Verificado" />
                        <DocumentLink name="Memorial Descritivo" status="Em Análise" />
                        <DocumentLink name="Contrato de Compra e Venda" status="Verificado" />
                      </div>
                    </ScrollArea>
                    <div className="mt-4 pt-4 border-t border-slate-100">
                      <p className="text-[10px] text-slate-400 italic">Dúvidas sobre o processo? Entre em contato com seu consultor através de {tenantInfo?.email || 'e-mail'}.</p>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const StatCard = ({ icon: Icon, title, count, color }: any) => {
  const colors: any = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    amber: 'bg-amber-50 text-amber-600'
  };
  return (
    <Card className="border-slate-200">
      <CardContent className="p-6 flex items-center gap-4">
        <div className={cn("p-4 rounded-2xl", colors[color])}>
          <Icon size={24} />
        </div>
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="text-2xl font-black text-slate-900 leading-none mt-1">{count}</p>
        </div>
      </CardContent>
    </Card>
  );
};

const TimelineItem = ({ title, date, active, current }: any) => (
  <div className="relative">
    <div className={cn(
      "absolute -left-[19px] top-1 w-3 h-3 rounded-full border-2",
      active ? "bg-blue-600 border-blue-600" : current ? "bg-white border-blue-600 animate-pulse" : "bg-white border-slate-200"
    )} />
    <div>
      <p className={cn("text-sm font-bold", !active && !current ? "text-slate-400" : "text-slate-800")}>{title}</p>
      {date && <p className="text-[10px] text-slate-400 mt-0.5">{date}</p>}
      {current && <Badge className="text-[8px] h-4 mt-1 bg-blue-100 text-blue-600 border-none">EM ANDAMENTO</Badge>}
    </div>
  </div>
);

const DocumentLink = ({ name, status }: any) => (
  <div className="flex items-center justify-between p-2 rounded-lg hover:bg-white hover:shadow-sm border border-transparent hover:border-slate-200 transition-all cursor-pointer group">
    <div className="flex items-center gap-2 overflow-hidden">
      <FileText size={16} className="text-slate-400 shrink-0" />
      <span className="text-xs font-medium text-slate-600 truncate group-hover:text-blue-600">{name}</span>
    </div>
    <ExternalLink size={12} className="text-slate-300 group-hover:text-blue-500 transition-colors" />
  </div>
);
