import React, { useEffect, useState } from 'react';
import { collection, getDocs, doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Badge } from './ui/badge';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { Button } from './ui/button';
import { Shield, Zap, Building2 } from 'lucide-react';
import { toast } from 'sonner';

export const TenantManager = () => {
  const [tenants, setTenants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTenants = async () => {
    try {
      const snapshot = await getDocs(collection(db, 'tenants'));
      setTenants(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (err) {
      toast.error("Erro ao carregar dados.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTenants();
  }, []);

  const handleUpdateStatus = async (tenantId: string, newStatus: string) => {
    try {
      await updateDoc(doc(db, 'tenants', tenantId), { status: newStatus });
      toast.success(`${newStatus === 'active' ? 'Ativado' : 'Inativado'} com sucesso`);
      fetchTenants();
    } catch (err) {
      toast.error("Erro ao atualizar status.");
    }
  };

  const handleUpdatePlan = async (tenantId: string, newPlan: string) => {
    try {
      await updateDoc(doc(db, 'tenants', tenantId), { plan: newPlan });
      toast.success(`Plano atualizado para ${newPlan.toUpperCase()}`);
      fetchTenants();
    } catch (err) {
      toast.error("Erro ao atualizar plano.");
    }
  };

  const getStatusBadge = (status: string) => {
    const s = status?.toLowerCase();
    if (s === 'active' || s === 'ativo') return <Badge className="bg-emerald-600 text-[10px] font-black uppercase tracking-widest px-2 py-0.5 border-none">Ativo</Badge>;
    if (s === 'blocked' || s === 'inativo') return <Badge className="bg-red-600 text-[10px] font-black uppercase tracking-widest px-2 py-0.5 border-none">Inativo</Badge>;
    if (s === 'trial' || s === 'teste') return <Badge className="bg-amber-500 text-[10px] font-black uppercase tracking-widest px-2 py-0.5 border-none">Teste</Badge>;
    if (s === 'unlocked' || s === 'desbloqueado') return <Badge className="bg-blue-600 text-[10px] font-black uppercase tracking-widest px-2 py-0.5 border-none">Desbloqueado</Badge>;
    return <Badge className="bg-slate-400 text-[10px] font-black uppercase tracking-widest px-2 py-0.5 border-none">Sem Status</Badge>;
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-blue-600 rounded-xl text-white shadow-lg shadow-blue-600/20">
            <Building2 size={24} />
          </div>
          <div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tighter italic uppercase underline decoration-blue-500/30 underline-offset-8">Condomínios</h1>
            <p className="text-slate-500 font-medium italic mt-1">Gestão de Escritórios e Licenças SaaS</p>
          </div>
        </div>
        <div className="flex gap-2">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm text-center">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Condomínios</p>
            <p className="text-2xl font-black text-slate-900 tracking-tighter">{tenants.length}</p>
          </div>
        </div>
      </div>

      <Card className="border-slate-200 shadow-xl rounded-[2.5rem] overflow-hidden">
        <CardHeader className="p-8 border-b border-slate-100 flex flex-row items-center justify-between">
          <CardTitle className="text-xl font-black uppercase tracking-tighter italic">Gestão de Safra / Saídas</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow>
                <TableHead className="font-black uppercase text-[10px] tracking-widest pl-8">Condomínio / Escritório</TableHead>
                <TableHead className="font-black uppercase text-[10px] tracking-widest text-center">Status</TableHead>
                <TableHead className="font-black uppercase text-[10px] tracking-widest text-center">Plano Ativo</TableHead>
                <TableHead className="font-black uppercase text-[10px] tracking-widest">Vencimento</TableHead>
                <TableHead className="font-black uppercase text-[10px] tracking-widest text-right pr-8">Ações de Controle</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={5} className="text-center py-16 text-slate-400 italic">Estabelecendo conexão mestre...</TableCell></TableRow>
              ) : tenants.map((t) => (
                <TableRow key={t.id} className="hover:bg-slate-50 transition-colors group">
                  <TableCell className="py-6 pl-8">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center border border-slate-200 group-hover:text-blue-600 transition-colors">
                        <Building2 size={20} />
                      </div>
                      <div>
                        <p className="font-black text-slate-800 uppercase tracking-tighter italic">{t.name}</p>
                        <p className="text-[10px] font-bold text-slate-400">UUID: {t.id.slice(0, 8)}...</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-center italic">
                    {getStatusBadge(t.status)}
                  </TableCell>
                  <TableCell className="text-center">
                    <select 
                      className="bg-transparent text-[11px] font-black uppercase text-slate-900 outline-none border-b-2 border-dashed border-slate-200 focus:border-blue-500 transition-colors cursor-pointer"
                      value={t.plan}
                      onChange={(e) => handleUpdatePlan(t.id, e.target.value)}
                    >
                      <option value="basic">Basic - R$197</option>
                      <option value="pro">Pro - R$497</option>
                      <option value="enterprise">Enterprise - R$997</option>
                    </select>
                  </TableCell>
                  <TableCell className="text-[11px] font-bold text-slate-500">
                    <div className="flex flex-col">
                      <span className="flex items-center gap-1"><Zap size={10} className="text-amber-500" /> {t.status === 'trial' ? 'Fim Trial' : 'Prox. Fat.'}</span>
                      <span className="font-black text-slate-900 mt-0.5">
                        {t.status === 'trial' ? new Date(t.trialEndsAt).toLocaleDateString() : new Date(t.paymentDueAt).toLocaleDateString()}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right pr-8">
                    <div className="flex justify-end gap-2">
                       {t.status === 'blocked' || t.status === 'inativo' ? (
                         <Button 
                           size="sm" 
                           className="bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase text-[10px] tracking-widest px-4 h-9 rounded-xl shadow-lg shadow-emerald-600/20"
                           onClick={() => handleUpdateStatus(t.id, 'active')}
                         >
                           Desbloquear
                         </Button>
                       ) : (
                         <Button 
                           size="sm" 
                           variant="outline"
                           className="text-red-600 border-red-200 hover:bg-red-50 font-black uppercase text-[10px] tracking-widest px-4 h-9 rounded-xl"
                           onClick={() => handleUpdateStatus(t.id, 'blocked')}
                         >
                           Bloquear
                         </Button>
                       )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};

const cn = (...classes: any[]) => classes.filter(Boolean).join(' ');
