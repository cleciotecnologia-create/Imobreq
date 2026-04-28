import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, addDoc, updateDoc, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/auth';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { 
  Search, 
  Plus, 
  Sparkles, 
  Filter, 
  ChevronRight, 
  Calendar, 
  Smartphone, 
  Loader2, 
  Building2, 
  ClipboardCheck,
  Clock
} from 'lucide-react';
import { suggestRegularizationType } from '@/services/gemini';
import { toast } from 'sonner';
import { format, addMonths } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Card } from './ui/card';
import { ProcessDetailModal } from './ProcessDetailModal';

import { DEFAULT_LIFECYCLE_STEPS } from '@/constants';

export const ProcessList = () => {
  const { profile } = useAuth();
  const [processes, setProcesses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('todos');
  const [filterClient, setFilterClient] = useState<string>('todos');
  const [filterResponsible, setFilterResponsible] = useState<string>('todos');
  const [lifecycleSteps, setLifecycleSteps] = useState<string[]>(DEFAULT_LIFECYCLE_STEPS);
  const [newStepName, setNewStepName] = useState('');
  
  // New Process State
  const [newProcessTitle, setNewProcessTitle] = useState('');
  const [newProcessDesc, setNewProcessDesc] = useState('');
  const [newProcessClientId, setNewProcessClientId] = useState('');
  const [newProcessCondoId, setNewProcessCondoId] = useState('');
  const [newProcessResponsibleId, setNewProcessResponsibleId] = useState('');
  const [clients, setClients] = useState<any[]>([]);
  const [condos, setCondos] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<any>(null);

  const [selectedProcess, setSelectedProcess] = useState<any>(null);

  const handleWhatsAppNotify = (process: any) => {
    const client = clients.find(c => c.id === process.clientId);
    if (!client?.phone) return toast.error("Cliente sem telefone cadastrado");

    const message = encodeURIComponent(
      `Olá ${client.name}! 👋\n\n` +
      `Aqui é da ImobiReq. Gostaríamos de informar sobre o andamento do seu processo: *${process.title}*.\n\n` +
      `*Status Atual:* ${process.status}\n` +
      `*Tipo:* ${process.type.toUpperCase()}\n\n` +
      `Qualquer dúvida, estamos à disposição! ⚖️`
    );

    window.open(`https://wa.me/55${client.phone.replace(/\D/g, '')}?text=${message}`, '_blank');
  };

  const fetchProcesses = async () => {
    if (!profile?.tenantId) return;
    setLoading(true);
    try {
      const pQuery = query(collection(db, 'processes'), where('tenantId', '==', profile.tenantId));
      const pSnapshot = await getDocs(pQuery);
      setProcesses(pSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));

      const cQuery = query(collection(db, 'clients'), where('tenantId', '==', profile.tenantId));
      const cSnapshot = await getDocs(cQuery);
      setClients(cSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));

      const uQuery = query(collection(db, 'users'), where('tenantId', '==', profile.tenantId));
      const uSnapshot = await getDocs(uQuery);
      setUsers(uSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));

      const coQuery = query(collection(db, 'condominiums'), where('tenantId', '==', profile.tenantId));
      const coSnapshot = await getDocs(coQuery);
      setCondos(coSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));

      // Fetch dynamic lifecycle steps from tenant settings
      const settingsQuery = query(collection(db, 'tenant_settings'), where('tenantId', '==', profile.tenantId));
      const settingsSnapshot = await getDocs(settingsQuery);
      if (!settingsSnapshot.empty) {
        const settings = settingsSnapshot.docs[0].data();
        if (settings.lifecycleSteps) {
          setLifecycleSteps(settings.lifecycleSteps);
        }
      }
    } catch (err: any) {
      toast.error("Erro ao carregar dados");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProcesses();
  }, [profile]);

  const handleAiSuggest = async () => {
    if (!newProcessDesc) return toast.error("Descreva o caso primeiro");
    setIsAiLoading(true);
    try {
      const result = await suggestRegularizationType(newProcessDesc);
      setAiSuggestion(result);
    } catch (err) {
      toast.error("Erro ao consultar a IA");
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleAddStep = async () => {
    if (!newStepName.trim()) return;
    if (lifecycleSteps.includes(newStepName)) return toast.error("Etapa já existe");

    const updatedSteps = [...lifecycleSteps, newStepName.trim()];
    setLifecycleSteps(updatedSteps);
    setNewStepName('');

    try {
      // Persist to tenant settings
      const settingsQuery = query(collection(db, 'tenant_settings'), where('tenantId', '==', profile?.tenantId));
      const settingsSnapshot = await getDocs(settingsQuery);
      
      if (settingsSnapshot.empty) {
        await addDoc(collection(db, 'tenant_settings'), {
          tenantId: profile?.tenantId,
          lifecycleSteps: updatedSteps,
          updatedAt: new Date().toISOString()
        });
      } else {
        const settingsDoc = settingsSnapshot.docs[0];
        await updateDoc(doc(db, 'tenant_settings', settingsDoc.id), {
          lifecycleSteps: updatedSteps,
          updatedAt: new Date().toISOString()
        });
      }
      toast.success(`Etapa "${newStepName}" adicionada com sucesso!`);
    } catch (err) {
      console.error(err);
      toast.error("Erro ao salvar nova etapa");
    }
  };

  const handleCreateProcess = async (type: string) => {
    if (!profile?.tenantId) return;
    if (!newProcessClientId) return toast.error("Selecione um cliente");
    // Calculate estimated due date based on type
    let monthsToAdd = 1;
    const lowerType = type.toLowerCase();
    if (lowerType.includes('usucapiao')) monthsToAdd = 12;
    else if (lowerType.includes('desmembramento')) monthsToAdd = 6;
    else if (lowerType.includes('retificacao')) monthsToAdd = 3;
    else if (lowerType.includes('averbacao')) monthsToAdd = 1;

    const estimatedDueDate = addMonths(new Date(), monthsToAdd).toISOString();

    try {
      await addDoc(collection(db, 'processes'), {
        tenantId: profile.tenantId,
        title: newProcessTitle,
        description: newProcessDesc,
        type: lowerType,
        status: lifecycleSteps[0] || 'Lead',
        clientId: newProcessClientId,
        condominiumId: newProcessCondoId,
        responsibleId: newProcessResponsibleId || profile.uid,
        estimatedDueDate,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
      toast.success("Processo criado com sucesso!");
      fetchProcesses();
      setNewProcessTitle('');
      setNewProcessDesc('');
      setNewProcessClientId('');
      setNewProcessCondoId('');
      setNewProcessResponsibleId('');
      setAiSuggestion(null);
    } catch (err) {
      toast.error("Erro ao criar processo");
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-1">
          <Badge className="bg-blue-100 text-blue-700 border-none font-black text-[10px] uppercase tracking-[0.2em] px-2 py-0.5 mb-2">
            Módulo de Produção
          </Badge>
          <div className="flex items-center gap-3">
             <div className="w-12 h-12 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-blue-600/20 rotate-3">
              <ClipboardCheck size={24} />
            </div>
            <h1 className="text-4xl font-black text-slate-950 tracking-tighter uppercase italic">
              Controle de <span className="text-blue-600">Processos</span>
            </h1>
          </div>
        </div>
        
        <Dialog>
          <DialogTrigger 
            render={
              <Button className="h-14 px-8 rounded-2xl bg-slate-950 hover:bg-slate-900 text-white font-black uppercase tracking-widest text-[10px] shadow-xl shadow-slate-900/10">
                <Plus className="mr-2" size={16} />
                Iniciar Regularização
              </Button>
            }
          />
          <DialogContent className="max-w-2xl rounded-3xl p-0 overflow-hidden shadow-2xl">
            <div className="bg-slate-950 p-8 text-white">
              <Badge className="bg-white/10 text-white border-none font-black text-[10px] uppercase tracking-widest px-2 py-0.5 mb-2">
                Nova Operação
              </Badge>
              <h2 className="text-3xl font-black italic uppercase tracking-tighter">Abertura de Processo</h2>
              <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-2 italic">
                Siga os padrões técnicos para garantir a agilidade da regularização
              </p>
            </div>
            <div className="p-10 space-y-8 overflow-y-auto max-h-[70vh]">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-1">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Título do Processo</Label>
                  <Input 
                    placeholder="Ex: Regularização Terreno Morumbi" 
                    value={newProcessTitle} 
                    onChange={e => setNewProcessTitle(e.target.value)} 
                    className="h-12 rounded-xl border-slate-200 focus:ring-4 focus:ring-blue-500/10 font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Cliente Requerente</Label>
                  <select 
                    className="w-full h-12 px-4 rounded-xl border border-slate-200 bg-white text-sm font-bold focus:ring-4 focus:ring-blue-500/10 outline-none"
                    value={newProcessClientId}
                    onChange={e => setNewProcessClientId(e.target.value)}
                  >
                    <option value="">Selecione um cliente...</option>
                    {clients.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Condomínio / Ativo</Label>
                  <select 
                    className="w-full h-12 px-4 rounded-xl border border-slate-200 bg-white text-sm font-bold focus:ring-4 focus:ring-amber-500/10 outline-none"
                    value={newProcessCondoId}
                    onChange={e => setNewProcessCondoId(e.target.value)}
                  >
                    <option value="">Selecione um condomínio...</option>
                    {condos.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Responsável Técnico</Label>
                  <select 
                    className="w-full h-12 px-4 rounded-xl border border-slate-200 bg-white text-sm font-bold focus:ring-4 focus:ring-blue-500/10 outline-none"
                    value={newProcessResponsibleId}
                    onChange={e => setNewProcessResponsibleId(e.target.value)}
                  >
                    <option value="">Selecione o responsável...</option>
                    {users.map(u => (
                      <option key={u.id} value={u.id}>{u.displayName || u.email}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Descrição do Caso (Use IA para diagnóstico)</Label>
                <div className="relative group">
                  <textarea 
                    className="w-full h-32 p-4 pb-14 rounded-2xl border border-slate-200 focus:outline-none focus:ring-4 focus:ring-blue-500/10 text-sm font-medium transition-all bg-slate-50 focus:bg-white"
                    placeholder="Relate os problemas da matrícula, situação atual, posse, etc..."
                    value={newProcessDesc}
                    onChange={e => setNewProcessDesc(e.target.value)}
                  />
                  <div className="absolute bottom-3 right-3">
                    <Button 
                      variant="outline"
                      size="sm" 
                      className="h-10 text-[10px] font-black uppercase tracking-widest text-blue-600 border-blue-100 bg-blue-50 hover:bg-blue-100 shadow-sm gap-2 rounded-xl"
                      onClick={handleAiSuggest}
                      disabled={isAiLoading}
                    >
                      {isAiLoading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} className="text-blue-500" />}
                      {isAiLoading ? 'Analisando...' : 'Diagnóstico IA'}
                    </Button>
                  </div>
                </div>
              </div>

              {aiSuggestion && (
                <div className="p-6 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-3xl space-y-4 animate-in slide-in-from-top-4 shadow-xl shadow-blue-600/20 text-white">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white/20 rounded-xl backdrop-blur-sm">
                      <Sparkles size={20} />
                    </div>
                    <div className="flex-1">
                      <p className="text-[9px] font-black text-white/50 uppercase tracking-[0.2em] mb-1">Sugestão de Procedimento</p>
                      <h4 className="text-xl font-black italic uppercase tracking-tighter leading-none">
                        {aiSuggestion.suggestion}
                      </h4>
                    </div>
                  </div>
                  <p className="text-xs text-blue-100 leading-relaxed font-bold italic opacity-80">
                    "{aiSuggestion.justification}"
                  </p>
                  <Button 
                    className="w-full h-12 bg-white text-blue-700 hover:bg-blue-50 font-black uppercase tracking-widest text-[10px] rounded-xl shadow-lg gap-2" 
                    onClick={() => handleCreateProcess(aiSuggestion.suggestion)}
                  >
                    Aceitar diagnóstico e Criar Processo
                    <ChevronRight size={14} />
                  </Button>
                </div>
              )}

              <div className="space-y-4">
                <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Ou selecione o tipo manualmente</Label>
                <div className="grid grid-cols-2 gap-3">
                  {['Usucapião', 'Desmembramento', 'Retificação', 'Averbação'].map(type => (
                    <Button key={type} variant="outline" className="h-12 justify-between group rounded-xl border-slate-200 hover:border-blue-500 hover:bg-blue-50/30 transition-all px-4" onClick={() => handleCreateProcess(type)}>
                      <span className="font-bold text-slate-700 group-hover:text-blue-600 uppercase tracking-tight italic">{type}</span>
                      <ChevronRight size={14} className="text-slate-300 group-hover:text-blue-500 group-hover:translate-x-1 transition-all" />
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="rounded-3xl border-slate-100 shadow-2xl shadow-slate-200/50 overflow-hidden bg-white/50 backdrop-blur-sm">
        <div className="p-6 border-b border-slate-100 flex flex-col xl:flex-row gap-4 items-center">
          <div className="relative flex-1 group w-full">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={18} />
            <Input 
              placeholder="Pesquisa inteligente de processos..." 
              className="pl-12 h-12 rounded-2xl border-slate-200 bg-slate-50/50 focus:bg-white transition-all shadow-none font-medium"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full xl:w-auto justify-center xl:justify-end">
            <div className="flex items-center gap-2 bg-slate-50 p-1 rounded-2xl border border-slate-100">
               <Input 
                placeholder="Nova etapa..." 
                className="h-10 w-32 border-none bg-transparent text-[10px] uppercase font-black tracking-widest placeholder:text-slate-300 focus-visible:ring-0"
                value={newStepName}
                onChange={e => setNewStepName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleAddStep()}
              />
              <Button 
                size="sm" 
                className="h-10 w-10 rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/20"
                onClick={handleAddStep}
              >
                <Plus size={14} />
              </Button>
            </div>
            
            <select 
              className="h-12 px-4 rounded-2xl border border-slate-200 bg-white text-[10px] font-black uppercase tracking-widest outline-none focus:ring-4 focus:ring-blue-500/5 transition-all"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
            >
              <option value="todos">Filtrar Status</option>
              {lifecycleSteps.map(step => (
                <option key={step} value={step.toLowerCase()}>{step}</option>
              ))}
            </select>
            <select 
              className="h-12 px-4 rounded-2xl border border-slate-200 bg-white text-[10px] font-black uppercase tracking-widest outline-none focus:ring-4 focus:ring-blue-500/5 max-w-[150px]"
              value={filterClient}
              onChange={(e) => setFilterClient(e.target.value)}
            >
              <option value="todos">Clientes</option>
              {clients.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
             <select 
              className="h-12 px-4 rounded-2xl border border-slate-200 bg-white text-[10px] font-black uppercase tracking-widest outline-none focus:ring-4 focus:ring-blue-500/5 max-w-[150px]"
              value={filterResponsible}
              onChange={(e) => setFilterResponsible(e.target.value)}
            >
              <option value="todos">Responsáveis</option>
              {users.map(u => (
                <option key={u.id} value={u.id}>{u.displayName || u.email}</option>
              ))}
            </select>
            <Button variant="outline" size="icon" className="h-12 w-12 rounded-2xl text-slate-400 border-slate-200"><Filter size={18} /></Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent border-slate-50">
                <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 py-6 pl-8">Processo / Ativo</TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400">Tipo / Status</TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400">Requerente</TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400">Time / Resp.</TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400">Timeline</TableHead>
                <TableHead className="w-[120px] pr-8"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-40 text-center">
                    <Loader2 className="animate-spin text-blue-600 mx-auto" size={32} />
                  </TableCell>
                </TableRow>
              ) : processes.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-40 text-center text-slate-400 italic font-medium uppercase tracking-widest text-[10px]">
                    Nenhum registro operacional encontrado.
                  </TableCell>
                </TableRow>
              ) : processes
                  .filter(p => {
                    const clientName = clients.find(c => c.id === p.clientId)?.name || '';
                    const condoName = condos.find(c => c.id === p.condominiumId)?.name || '';
                    const matchesSearch = !search || 
                      p.title.toLowerCase().includes(search.toLowerCase()) || 
                      p.type.toLowerCase().includes(search.toLowerCase()) ||
                      clientName.toLowerCase().includes(search.toLowerCase()) ||
                      condoName.toLowerCase().includes(search.toLowerCase());
                      
                    const matchesStatus = filterStatus === 'todos' || p.status.toLowerCase() === filterStatus.toLowerCase();
                    const matchesClient = filterClient === 'todos' || p.clientId === filterClient;
                    const matchesResponsible = filterResponsible === 'todos' || p.responsibleId === filterResponsible;
                    return matchesSearch && matchesStatus && matchesClient && matchesResponsible;
                  })
                  .map((process) => (
                <TableRow 
                  key={process.id} 
                  className="group cursor-pointer hover:bg-slate-50 transition-all border-slate-50"
                  onClick={() => setSelectedProcess(process)}
                >
                  <TableCell className="pl-8 py-5">
                    <div className="flex flex-col">
                      <span className="font-black text-slate-900 uppercase italic tracking-tighter group-hover:text-blue-600 transition-colors">
                        {process.title}
                      </span>
                      <div className="flex items-center gap-1.5 mt-1 text-slate-400">
                        <Building2 size={12} className="text-amber-500" />
                        <span className="text-[10px] font-bold uppercase tracking-widest">
                          {condos.find(c => c.id === process.condominiumId)?.name || 'Ativo Avulso'}
                        </span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-[8px] font-black border-slate-200 text-slate-400 uppercase tracking-widest px-1.5 h-4 italic">
                          {process.type}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-1">
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_0_2px_rgba(16,185,129,0.1)] mr-1" />
                        <span className="text-[10px] font-black text-emerald-600 uppercase tracking-tighter">{process.status}</span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                       <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600 font-black text-[10px]">
                        {clients.find(c => c.id === process.clientId)?.name?.charAt(0) || 'C'}
                      </div>
                      <span className="text-xs font-bold text-slate-600 uppercase tracking-tight">
                        {clients.find(c => c.id === process.clientId)?.name || 'Desconhecido'}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-slate-700 uppercase tracking-tight italic">
                        {users.find(u => u.id === process.responsibleId)?.displayName || 'S/ Responsável'}
                      </span>
                      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">Consultor Lead</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <div className="flex items-center gap-1.5 text-slate-500 font-bold text-[10px]">
                        <Clock size={12} className="text-blue-500" />
                        <span>Venc: {process.estimatedDueDate ? format(new Date(process.estimatedDueDate), "dd MMM, yy", { locale: ptBR }) : 'N/A'}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[9px] text-slate-400 mt-1">
                         <Calendar size={10} />
                         <span>Início: {format(new Date(process.createdAt), "dd/MM/yy")}</span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="pr-8">
                    <div className="flex items-center justify-end gap-2 xl:opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button 
                        size="icon" 
                        variant="ghost" 
                        className="h-9 w-9 rounded-xl text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 border border-transparent hover:border-emerald-100 shadow-sm transition-all"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleWhatsAppNotify(process);
                        }}
                      >
                        <Smartphone size={18} />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-9 w-9 rounded-xl text-slate-400 hover:text-blue-600 hover:bg-blue-50 border border-transparent hover:border-blue-100 shadow-sm transition-all">
                        <ChevronRight size={18} />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      <ProcessDetailModal 
        process={selectedProcess}
        isOpen={!!selectedProcess}
        onClose={() => setSelectedProcess(null)}
        clients={clients}
        condos={condos}
        users={users}
        onUpdate={fetchProcesses}
        lifecycleSteps={lifecycleSteps}
      />
    </div>
  );
};
