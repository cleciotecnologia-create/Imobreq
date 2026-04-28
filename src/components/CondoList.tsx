import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, addDoc, doc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from './ui/dialog';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { 
  Building2, 
  Search, 
  Plus, 
  Trash2, 
  MoreVertical,
  MapPin,
  Hash,
  Layers,
  ArrowUpRight,
  Loader2,
  Filter
} from 'lucide-react';
import { toast } from 'sonner';

export const CondoList = () => {
  const { profile } = useAuth();
  const [condos, setCondos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newCondo, setNewCondo] = useState({
    name: '',
    cnpj: '',
    address: '',
    units: 0,
    description: ''
  });

  const fetchCondos = async () => {
    if (!profile?.tenantId) return;
    try {
      const q = query(
        collection(db, 'condominiums'),
        where('tenantId', '==', profile.tenantId)
      );
      const snap = await getDocs(q);
      const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setCondos(data.sort((a: any, b: any) => 
        (b.createdAt?.toDate?.() || b.createdAt || 0) - 
        (a.createdAt?.toDate?.() || a.createdAt || 0)
      ));
    } catch (err) {
      console.error(err);
      toast.error("Erro ao carregar condomínios");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCondos();
  }, [profile]);

  const handleCreate = async () => {
    if (!newCondo.name) return toast.error("Nome é obrigatório");
    try {
      await addDoc(collection(db, 'condominiums'), {
        ...newCondo,
        tenantId: profile.tenantId,
        createdAt: serverTimestamp()
      });
      toast.success("Condomínio cadastrado!");
      setIsCreateOpen(false);
      setNewCondo({ name: '', cnpj: '', address: '', units: 0, description: '' });
      fetchCondos();
    } catch (err) {
      toast.error("Erro ao cadastrar");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Remover este condomínio?")) return;
    try {
      await deleteDoc(doc(db, 'condominiums', id));
      toast.success("Condomínio removido");
      fetchCondos();
    } catch (err) {
      toast.error("Erro ao remover");
    }
  };

  const filtered = condos.filter(c => 
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.address.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-700 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-1">
          <Badge className="bg-slate-900/5 text-slate-500 border-none font-black text-[10px] uppercase tracking-[0.2em] px-2 py-0.5 mb-2">
            Base de Ativos
          </Badge>
          <div className="flex items-center gap-3">
             <div className="w-12 h-12 bg-amber-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-amber-600/20 rotate-3">
              <Building2 size={24} />
            </div>
            <h1 className="text-4xl font-black text-slate-950 tracking-tighter uppercase italic">
              Condo<span className="text-amber-600">mínios</span>
            </h1>
          </div>
        </div>

        <div className="flex gap-3">
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-amber-500 transition-colors" size={18} />
            <Input 
              placeholder="Buscar por nome ou endereço..."
              className="pl-12 w-full md:w-72 h-12 rounded-2xl border-slate-200 bg-white/50 backdrop-blur-sm focus:bg-white transition-all shadow-xl shadow-slate-200/20 font-medium"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger 
              render={
                <Button className="h-12 px-6 rounded-2xl bg-slate-950 hover:bg-slate-900 text-white font-black uppercase tracking-widest text-[10px] shadow-xl shadow-slate-900/10">
                  <Plus className="mr-2" size={16} />
                  Novo Condomínio
                </Button>
              }
            />
            <DialogContent className="max-w-md rounded-3xl border-slate-100 p-0 overflow-hidden shadow-2xl">
              <div className="bg-amber-600 p-8 text-white">
                <Badge className="bg-white/20 text-white border-none font-black text-[10px] uppercase tracking-widest px-2 py-0.5 mb-2">
                  Cadastro Técnico
                </Badge>
                <h2 className="text-3xl font-black italic uppercase tracking-tighter">Novo Ativo</h2>
                <p className="text-white/60 text-xs font-bold uppercase tracking-widest mt-2 italic">
                  Adicione um novo condomínio para gestão operacional
                </p>
              </div>
              <div className="p-8 space-y-4">
                <div className="space-y-1">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Nome do Condomínio</Label>
                  <Input 
                    className="h-12 rounded-xl border-slate-200 focus:ring-4 focus:ring-amber-500/10 font-bold"
                    placeholder="Edifício Central Park"
                    value={newCondo.name}
                    onChange={e => setNewCondo({...newCondo, name: e.target.value})}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">CNPJ</Label>
                    <Input 
                      className="h-12 rounded-xl border-slate-200 focus:ring-4 focus:ring-amber-500/10 font-bold"
                      placeholder="00.000.000/0001-00"
                      value={newCondo.cnpj}
                      onChange={e => setNewCondo({...newCondo, cnpj: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Unidades</Label>
                    <Input 
                      type="number"
                      className="h-12 rounded-xl border-slate-200 focus:ring-4 focus:ring-amber-500/10 font-bold"
                      value={newCondo.units}
                      onChange={e => setNewCondo({...newCondo, units: parseInt(e.target.value)})}
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Endereço Completo</Label>
                  <Input 
                    className="h-12 rounded-xl border-slate-200 focus:ring-4 focus:ring-amber-500/10 font-bold"
                    placeholder="Av. Paulista, 1000 - São Paulo"
                    value={newCondo.address}
                    onChange={e => setNewCondo({...newCondo, address: e.target.value})}
                  />
                </div>
                <Button 
                  onClick={handleCreate}
                  className="w-full h-14 bg-amber-600 hover:bg-amber-700 text-white font-black uppercase tracking-widest text-xs rounded-2xl shadow-xl shadow-amber-600/20 mt-4 transition-all"
                >
                  Salvar Cadastro
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          Array.from({length: 3}).map((_, i) => (
            <Card key={i} className="h-64 rounded-3xl border-slate-100 bg-slate-50 animate-pulse" />
          ))
        ) : filtered.length === 0 ? (
          <div className="col-span-full py-20 text-center space-y-4">
            <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto text-slate-300">
              <Building2 size={40} />
            </div>
            <p className="text-slate-400 font-bold uppercase tracking-widest text-xs italic">Nenhum condomínio encontrado na sua base.</p>
          </div>
        ) : filtered.map((condo) => (
          <Card key={condo.id} className="group rounded-3xl border-slate-100 bg-white/50 backdrop-blur-sm shadow-xl shadow-slate-200/50 hover:shadow-2xl hover:shadow-slate-300/50 transition-all overflow-hidden border-b-4 border-b-transparent hover:border-b-amber-500">
            <CardContent className="p-8 space-y-6">
              <div className="flex justify-between items-start">
                <div className="p-3 bg-amber-50 text-amber-600 rounded-2xl group-hover:bg-amber-600 group-hover:text-white transition-colors duration-500">
                  <Building2 size={24} />
                </div>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-300 hover:text-red-500 hover:bg-red-50" onClick={() => handleDelete(condo.id)}>
                  <Trash2 size={16} />
                </Button>
              </div>

              <div>
                <h3 className="text-xl font-black text-slate-900 uppercase italic tracking-tighter transition-colors group-hover:text-amber-600 line-clamp-1">{condo.name}</h3>
                <div className="flex items-center gap-2 mt-1">
                  <MapPin size={12} className="text-slate-400" />
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest truncate">{condo.address}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-2">
                <div className="bg-slate-50 rounded-2xl p-4 flex flex-col items-center justify-center text-center">
                  <span className="text-[8px] font-black uppercase tracking-widest text-slate-400 mb-1">Unidades</span>
                  <div className="flex items-center gap-1">
                    <Layers size={14} className="text-blue-500" />
                    <span className="text-lg font-black text-slate-900">{condo.units || 0}</span>
                  </div>
                </div>
                <div className="bg-slate-50 rounded-2xl p-4 flex flex-col items-center justify-center text-center">
                  <span className="text-[8px] font-black uppercase tracking-widest text-slate-400 mb-1">CNPJ</span>
                  <div className="flex items-center gap-1">
                    <Hash size={14} className="text-emerald-500" />
                    <span className="text-[10px] font-black text-slate-900 truncate max-w-[80px]">{condo.cnpj || 'N/A'}</span>
                  </div>
                </div>
              </div>

              <Button className="w-full h-12 bg-white border border-slate-100 rounded-2xl text-slate-400 group-hover:text-slate-950 group-hover:border-slate-200 transition-all font-black uppercase tracking-widest text-[9px] gap-2">
                Gerenciar Ativo
                <ArrowUpRight size={14} />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};
