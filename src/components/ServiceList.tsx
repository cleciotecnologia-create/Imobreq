import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, addDoc, doc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from './ui/dialog';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { 
  Search, 
  Plus, 
  Filter, 
  Mail, 
  Smartphone, 
  Briefcase, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  MoreVertical,
  Trash2,
  Send,
  Loader2,
  DollarSign
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export const ServiceList = () => {
  const { profile } = useAuth();
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('todos');
  const [filterClient, setFilterClient] = useState('todos');

  // New Service State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newService, setNewService] = useState({
    title: '',
    type: 'Transferência de Imóvel',
    clientId: '',
    description: '',
    value: '',
    status: 'Aguardando Pagamento'
  });
  
  const [clients, setClients] = useState<any[]>([]);
  const [selectedService, setSelectedService] = useState<any>(null);

  const fetchServices = async () => {
    if (!profile?.tenantId) return;
    try {
      const q = query(
        collection(db, 'services'),
        where('tenantId', '==', profile.tenantId)
      );
      const snap = await getDocs(q);
      const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setServices(data.sort((a: any, b: any) => 
        new Date(b.createdAt?.toDate?.() || b.createdAt).getTime() - 
        new Date(a.createdAt?.toDate?.() || a.createdAt).getTime()
      ));
    } catch (err) {
      console.error(err);
      toast.error("Erro ao carregar serviços");
    } finally {
      setLoading(false);
    }
  };

  const fetchClients = async () => {
    if (!profile?.tenantId) return;
    const q = query(collection(db, 'clients'), where('tenantId', '==', profile.tenantId));
    const snap = await getDocs(q);
    setClients(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
  };

  useEffect(() => {
    fetchServices();
    fetchClients();
  }, [profile]);

  const handleCreateService = async () => {
    if (!newService.title || !newService.clientId) {
      toast.error("Preencha o título e selecione um cliente");
      return;
    }

    try {
      await addDoc(collection(db, 'services'), {
        ...newService,
        tenantId: profile.tenantId,
        value: Number(newService.value) || 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      
      toast.success("Serviço registrado com sucesso!");
      setIsCreateOpen(false);
      setNewService({
        title: '',
        type: 'Transferência de Imóvel',
        clientId: '',
        description: '',
        value: '',
        status: 'Aguardando Pagamento'
      });
      fetchServices();
    } catch (err) {
      toast.error("Erro ao criar serviço");
    }
  };

  const handleUpdateStatus = async (id: string, newStatus: string) => {
    try {
      await updateDoc(doc(db, 'services', id), {
        status: newStatus,
        updatedAt: serverTimestamp()
      });
      toast.success("Status atualizado!");
      fetchServices();
    } catch (err) {
      toast.error("Erro ao atualizar status");
    }
  };

  const handleDeleteService = async (id: string) => {
    if (!confirm("Tem certeza que deseja remover este serviço?")) return;
    try {
      await deleteDoc(doc(db, 'services', id));
      toast.success("Serviço removido");
      fetchServices();
      setSelectedService(null);
    } catch (err) {
      toast.error("Erro ao remover");
    }
  };

  const sendWhatsApp = (service: any) => {
    const client = clients.find(c => c.id === service.clientId);
    if (!client?.phone) {
      toast.error("Cliente sem telefone cadastrado");
      return;
    }
    const message = `Olá ${client.name}! Passando para informar que o serviço "${service.title}" (${service.type}) está com status: ${service.status}.`;
    const encoded = encodeURIComponent(message);
    window.open(`https://wa.me/${client.phone.replace(/\D/g, '')}?text=${encoded}`);
  };

  const sendEmail = (service: any) => {
    const client = clients.find(c => c.id === service.clientId);
    if (!client?.email) {
      toast.error("Cliente sem email cadastrado");
      return;
    }
    const subject = `Atualização de Serviço - ImobiReq`;
    const body = `Olá ${client.name},\n\nO status do serviço "${service.title}" foi atualizado para: ${service.status}.\n\nDescrição: ${service.description}\n\nAtenciosamente,\nEquipe ImobiReq`;
    window.location.href = `mailto:${client.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const filteredServices = services.filter(s => {
    const clientName = clients.find(c => c.id === s.clientId)?.name || '';
    const matchesSearch = s.title.toLowerCase().includes(search.toLowerCase()) || 
                         clientName.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = filterStatus === 'todos' || s.status === filterStatus;
    const matchesClient = filterClient === 'todos' || s.clientId === filterClient;
    return matchesSearch && matchesStatus && matchesClient;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Concluído': return <Badge className="bg-emerald-100 text-emerald-700 border-none font-bold">CONCLUÍDO</Badge>;
      case 'Em Andamento': return <Badge className="bg-blue-100 text-blue-700 border-none font-bold">EM ANDAMENTO</Badge>;
      case 'Aguardando Pagamento': return <Badge className="bg-amber-100 text-amber-700 border-none font-bold uppercase">Aguardando Pagto</Badge>;
      case 'Cancelado': return <Badge className="bg-slate-100 text-slate-700 border-none font-bold">CANCELADO</Badge>;
      default: return <Badge className="bg-slate-100 text-slate-700 border-none font-bold">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <Badge className="bg-blue-100 text-blue-700 border-none font-black text-[10px] uppercase tracking-widest px-2 py-0.5 mb-2">
            Gestão Operacional
          </Badge>
          <h1 className="text-4xl font-black text-slate-900 tracking-tighter uppercase italic">
            Serviços & <span className="text-blue-600">Ordens</span>
          </h1>
        </div>

        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger
            render={
              <Button nativeButton={false} className="bg-blue-600 hover:bg-blue-700 text-white font-black uppercase tracking-widest text-xs h-12 px-8 rounded-2xl shadow-xl shadow-blue-600/20 group">
                <Plus className="mr-2 group-hover:rotate-90 transition-transform" />
                Novo Serviço
              </Button>
            }
          />
          <DialogContent className="max-w-md rounded-3xl border-slate-100 p-8">
            <DialogHeader>
              <DialogTitle className="text-2xl font-black uppercase italic tracking-tighter text-slate-900">
                Registrar <span className="text-blue-600">Serviço</span>
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label className="font-bold text-xs uppercase tracking-widest text-slate-500">Título do Serviço</Label>
                <Input 
                  placeholder="Ex: Escritura Lote 45" 
                  value={newService.title}
                  onChange={e => setNewService({...newService, title: e.target.value})}
                  className="rounded-xl border-slate-200 h-12 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="font-bold text-xs uppercase tracking-widest text-slate-500">Tipo</Label>
                  <select 
                    className="w-full h-12 px-4 rounded-xl border border-slate-200 bg-white font-medium focus:ring-4 focus:ring-blue-500/10 outline-none"
                    value={newService.type}
                    onChange={e => setNewService({...newService, type: e.target.value})}
                  >
                    <option>Transferência de Imóvel</option>
                    <option>Pagamento ITBI</option>
                    <option>Pedido de Certidão</option>
                    <option>Averbação de Casamento</option>
                    <option>Memorial Descritivo</option>
                    <option>Outros</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label className="font-bold text-xs uppercase tracking-widest text-slate-500">Valor (R$)</Label>
                  <Input 
                    type="number"
                    placeholder="0,00" 
                    value={newService.value}
                    onChange={e => setNewService({...newService, value: e.target.value})}
                    className="rounded-xl border-slate-200 h-12 font-medium"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="font-bold text-xs uppercase tracking-widest text-slate-500">Cliente</Label>
                <select 
                  className="w-full h-12 px-4 rounded-xl border border-slate-200 bg-white font-medium"
                  value={newService.clientId}
                  onChange={e => setNewService({...newService, clientId: e.target.value})}
                >
                  <option value="">Selecione um cliente...</option>
                  {clients.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label className="font-bold text-xs uppercase tracking-widest text-slate-500">Observações</Label>
                <textarea 
                  className="w-full p-4 rounded-xl border border-slate-200 bg-white font-medium min-h-[100px]"
                  placeholder="Detalhes adicionais..."
                  value={newService.description}
                  onChange={e => setNewService({...newService, description: e.target.value})}
                />
              </div>
            </div>
            <DialogFooter>
              <Button onClick={handleCreateService} className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white font-black uppercase tracking-widest text-xs rounded-2xl shadow-xl shadow-blue-600/20">
                Confirmar Registro
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="rounded-3xl border-slate-100 shadow-xl shadow-slate-200/50 overflow-hidden bg-white/50 backdrop-blur-sm">
        <CardContent className="p-0">
          <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row gap-4 items-center">
            <div className="relative flex-1 group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={18} />
              <Input 
                placeholder="Buscar por título do serviço..."
                className="pl-12 h-12 rounded-2xl border-slate-200 bg-slate-50/50 focus:bg-white transition-all shadow-none font-medium"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter size={16} className="text-slate-400" />
              <select 
                className="h-12 px-4 rounded-2xl border border-slate-200 bg-white text-sm font-bold uppercase tracking-tight outline-none focus:ring-4 focus:ring-blue-500/10"
                value={filterStatus}
                onChange={e => setFilterStatus(e.target.value)}
              >
                <option value="todos">Todos Status</option>
                <option value="Aguardando Pagamento">Pendentes</option>
                <option value="Em Andamento">Em Curso</option>
                <option value="Concluído">Finalizados</option>
                <option value="Cancelado">Cancelados</option>
              </select>
              <select 
                className="h-12 px-4 rounded-2xl border border-slate-200 bg-white text-sm font-bold uppercase tracking-tight outline-none focus:ring-4 focus:ring-blue-500/10"
                value={filterClient}
                onChange={e => setFilterClient(e.target.value)}
              >
                <option value="todos">Todos os Clientes</option>
                {clients.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent border-slate-50">
                  <TableHead className="w-[100px] text-[10px] font-black uppercase tracking-widest text-slate-400 py-6 pl-8">ID #</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400">Serviço / Cliente</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400">Tipo</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Status</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Valor</TableHead>
                  <TableHead className="w-[100px] text-right pr-8"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-40 text-center">
                      <Loader2 className="animate-spin text-blue-600 mx-auto" size={32} />
                    </TableCell>
                  </TableRow>
                ) : filteredServices.map((service) => {
                  const client = clients.find(c => c.id === service.clientId);
                  return (
                    <TableRow key={service.id} className="group hover:bg-slate-50/50 transition-colors border-slate-50">
                      <TableCell className="pl-8 text-xs font-mono font-bold text-slate-400">
                        {service.id.slice(-4).toUpperCase()}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-black text-slate-900 group-hover:text-blue-600 transition-colors uppercase italic tracking-tighter">{service.title}</span>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{client?.name || 'Cliente indisp.'}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[10px] font-bold border-slate-200 text-slate-500 uppercase tracking-tighter italic">
                          {service.type}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        {getStatusBadge(service.status)}
                      </TableCell>
                      <TableCell className="text-right pr-4 font-black text-slate-900 tracking-tighter">
                        {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(service.value)}
                      </TableCell>
                      <TableCell className="text-right pr-8">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="rounded-full hover:bg-slate-100"
                          onClick={() => setSelectedService(service)}
                        >
                          <MoreVertical size={16} className="text-slate-400" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Detail Modal */}
      <Dialog open={!!selectedService} onOpenChange={() => setSelectedService(null)}>
        <DialogContent className="max-w-2xl rounded-3xl border-slate-100 p-0 overflow-hidden">
          {selectedService && (
            <div className="flex flex-col h-full">
              <div className="bg-slate-950 p-8 text-white">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <Badge className="bg-blue-600 text-white border-none font-black text-[10px] uppercase tracking-widest px-2 py-0.5 mb-2">
                       {selectedService.id.slice(-8).toUpperCase()}
                    </Badge>
                    <h2 className="text-3xl font-black italic uppercase tracking-tighter">
                      Detalhes do <span className="text-blue-500">Serviço</span>
                    </h2>
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      size="icon" 
                      className="bg-white/10 border-white/20 text-white hover:bg-emerald-500 hover:text-white hover:border-emerald-500 transition-all rounded-xl"
                      onClick={() => sendWhatsApp(selectedService)}
                    >
                      <Smartphone size={20} />
                    </Button>
                    <Button 
                      variant="outline" 
                      size="icon" 
                      className="bg-white/10 border-white/20 text-white hover:bg-blue-500 hover:text-white hover:border-blue-500 transition-all rounded-xl"
                      onClick={() => sendEmail(selectedService)}
                    >
                      <Mail size={20} />
                    </Button>
                    <Button 
                      variant="outline" 
                      size="icon" 
                      className="bg-white/10 border-white/20 text-white hover:bg-red-500 hover:text-white hover:border-red-500 transition-all rounded-xl"
                      onClick={() => handleDeleteService(selectedService.id)}
                    >
                      <Trash2 size={20} />
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-4">
                  <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-1">Status Atual</p>
                    <p className="text-sm font-bold text-white uppercase italic tracking-tighter">{selectedService.status}</p>
                  </div>
                  <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-1">Honorários</p>
                    <p className="text-sm font-bold text-emerald-400 tracking-tighter">
                      {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(selectedService.value)}
                    </p>
                  </div>
                  <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-1">Tipo de Serviço</p>
                    <p className="text-sm font-bold text-blue-400 uppercase italic tracking-tighter">{selectedService.type}</p>
                  </div>
                  <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                    <p className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] mb-1">Data Registro</p>
                    <p className="text-sm font-bold text-slate-300">
                      {format(new Date(selectedService.createdAt?.toDate?.() || selectedService.createdAt), "dd/MM/yyyy", { locale: ptBR })}
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-8 space-y-6">
                <div>
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Informações do Cliente</h4>
                  <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <div className="w-12 h-12 rounded-2xl bg-blue-100 flex items-center justify-center text-blue-600 shadow-sm shadow-blue-600/10">
                      <Smartphone size={24} />
                    </div>
                    <div>
                      <p className="text-lg font-black text-slate-900 uppercase italic tracking-tighter leading-none">
                        {clients.find(c => c.id === selectedService.clientId)?.name}
                      </p>
                      <p className="text-xs font-bold text-slate-400 mt-1">
                        {clients.find(c => c.id === selectedService.clientId)?.phone || 'Sem telefone'} • {clients.find(c => c.id === selectedService.clientId)?.email || 'Sem email'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Alterar Status</h4>
                    <div className="flex flex-wrap gap-2">
                       {['Aguardando Pagamento', 'Em Andamento', 'Concluído', 'Cancelado'].map(st => (
                         <Button 
                          key={st}
                          variant="outline" 
                          size="sm"
                          className={cn(
                            "text-[10px] font-black uppercase tracking-tighter h-8 rounded-xl",
                            selectedService.status === st ? "bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-600/20" : "hover:bg-slate-100"
                          )}
                          onClick={() => handleUpdateStatus(selectedService.id, st)}
                         >
                           {st === 'Aguardando Pagamento' ? 'Pendência' : st}
                         </Button>
                       ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Ações rápidas</h4>
                    <div className="flex gap-2">
                      <Button onClick={() => sendWhatsApp(selectedService)} className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white font-black uppercase tracking-widest text-[10px] h-10 rounded-xl gap-2">
                         <Send size={14} /> WhatsApp
                      </Button>
                      <Button onClick={() => sendEmail(selectedService)} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-black uppercase tracking-widest text-[10px] h-10 rounded-xl gap-2">
                         <Mail size={14} /> E-mail
                      </Button>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Notas Internas</h4>
                  <p className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-sm italic text-slate-600 leading-relaxed min-h-[80px]">
                    {selectedService.description || "Nenhuma observação registrada para este serviço."}
                  </p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
