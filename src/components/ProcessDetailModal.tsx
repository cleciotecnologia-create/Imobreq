
import React, { useState } from 'react';
import { doc, updateDoc, addDoc, collection } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Label } from './ui/label';
import { Badge } from './ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { 
  Building2, 
  DollarSign, 
  Users, 
  Landmark, 
  History as HistoryIcon,
  Clock,
  CheckCircle2,
  FileText as FileIcon,
  MapPin,
  Plus,
  Trash2,
  Smartphone,
  Sparkles,
  Loader2,
  Calendar,
  ChevronRight
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { statusProcessoService } from '@/services/cartorio/statusProcesso.service';
import { checkONRProtocolStatus, checkONRMatriculaStatus } from '@/services/onrService';
import { DocumentManager } from './DocumentManager';
import { ProcessChecklist } from './ProcessChecklist';

import { DEFAULT_LIFECYCLE_STEPS } from '@/constants';

const TimelineItem = ({ title, date, active, current, onRemove, isLast }: any) => (
  <div className="relative pl-8 pb-6 last:pb-0">
    <div className={cn(
      "absolute left-0 top-1 w-3.5 h-3.5 rounded-full border-2 z-10 transition-all",
      active ? "bg-blue-600 border-blue-600 shadow-[0_0_0_4px_rgba(37,99,235,0.1)]" : 
      current ? "bg-white border-blue-600 animate-pulse border-dashed" : 
      "bg-white border-slate-200"
    )} />
    {!isLast && <div className={cn(
      "absolute left-[6px] top-4 bottom-0 w-[2px] transition-colors",
      active ? "bg-blue-100" : "bg-slate-100"
    )} />}
    <div className="group flex justify-between items-start">
      <div>
        <p className={cn("text-sm font-bold", !active && !current ? "text-slate-400" : "text-slate-900")}>{title}</p>
        {date && <p className="text-[10px] text-slate-400 font-medium mt-0.5">{date}</p>}
        {current && <Badge className="text-[8px] h-4 mt-1 bg-blue-100 text-blue-600 border-none px-1.5 font-black uppercase tracking-widest">EM ANDAMENTO</Badge>}
      </div>
      {onRemove && (
        <Button 
          variant="ghost" 
          size="icon" 
          className="h-6 w-6 opacity-0 group-hover:opacity-100 text-slate-300 hover:text-red-500 transition-all"
          onClick={onRemove}
        >
          <Trash2 size={12} />
        </Button>
      )}
    </div>
  </div>
);

interface ProcessDetailModalProps {
  process: any;
  isOpen: boolean;
  onClose: () => void;
  clients: any[];
  condos: any[];
  users: any[];
  onUpdate: () => void;
  lifecycleSteps?: string[];
}

export const ProcessDetailModal = ({ process, isOpen, onClose, clients, condos, users, onUpdate, lifecycleSteps = DEFAULT_LIFECYCLE_STEPS }: ProcessDetailModalProps) => {
  const { profile } = useAuth();
  const [selectedProcess, setSelectedProcess] = useState<any>(process);
  const [newTimelineTitle, setNewTimelineTitle] = useState('');
  const [newTimelineDate, setNewTimelineDate] = useState('');
  const [isSyncingProtocol, setIsSyncingProtocol] = useState(false);
  const [newProtocolNumber, setNewProtocolNumber] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isCheckingMatricula, setIsCheckingMatricula] = useState(false);

  // Sync selectedProcess if prop changes
  React.useEffect(() => {
    setSelectedProcess(process);
  }, [process]);

  if (!selectedProcess) return null;

  const handleAddTimeline = async () => {
    if (!newTimelineTitle) return;
    
    const newItem = {
      id: `step-${Date.now()}`,
      title: newTimelineTitle,
      date: newTimelineDate || new Date().toISOString(),
      active: true,
      createdAt: new Date().toISOString()
    };

    const updatedTimeline = [...(selectedProcess.timeline || []), newItem];
    
    try {
      await updateDoc(doc(db, 'processes', selectedProcess.id), {
        timeline: updatedTimeline,
        updatedAt: new Date().toISOString()
      });
      
      setSelectedProcess({ ...selectedProcess, timeline: updatedTimeline });
      setNewTimelineTitle('');
      setNewTimelineDate('');
      toast.success("Evento adicionado!");
      onUpdate();
    } catch (err) {
      toast.error("Erro ao atualizar linha do tempo");
    }
  };

  const handleRemoveTimeline = async (id: string) => {
    const updatedTimeline = selectedProcess.timeline.filter((t: any) => t.id !== id);
    
    try {
      await updateDoc(doc(db, 'processes', selectedProcess.id), {
        timeline: updatedTimeline,
        updatedAt: new Date().toISOString()
      });
      setSelectedProcess({ ...selectedProcess, timeline: updatedTimeline });
      toast.success("Evento removido");
      onUpdate();
    } catch (err) {
      toast.error("Erro ao remover evento");
    }
  };

  const handleStatusUpdate = async (newStatus: string) => {
    try {
      await updateDoc(doc(db, 'processes', selectedProcess.id), {
        status: newStatus,
        updatedAt: new Date().toISOString()
      });
      
      const logItem = {
        id: `step-${Date.now()}`,
        title: `Status alterado para: ${newStatus}`,
        date: new Date().toISOString(),
        active: true,
        createdAt: new Date().toISOString()
      };
      
      const newTimeline = [...(selectedProcess.timeline || []), logItem];
      await updateDoc(doc(db, 'processes', selectedProcess.id), {
        timeline: newTimeline
      });

      setSelectedProcess({ ...selectedProcess, status: newStatus, timeline: newTimeline });
      toast.success(`Status atualizado para ${newStatus}`);
      onUpdate();
    } catch (err) {
      toast.error("Erro ao atualizar status");
    }
  };

  const currentStepIndex = lifecycleSteps.indexOf(selectedProcess.status || 'Lead');

  const handleAddProtocol = async () => {
    if (!newProtocolNumber) return;
    try {
      const newProtocol = {
        number: newProtocolNumber,
        status: 'EM ANÁLISE',
        updatedAt: new Date().toISOString()
      };
      const updatedProtocols = [...(selectedProcess.protocols || []), newProtocol];
      await updateDoc(doc(db, 'processes', selectedProcess.id), {
        protocols: updatedProtocols
      });
      setSelectedProcess({ ...selectedProcess, protocols: updatedProtocols });
      setNewProtocolNumber('');
      toast.success("Protocolo registrado!");
      onUpdate();
    } catch (err) {
      toast.error("Erro ao registrar protocolo");
    }
  };

  const syncProtocolStatus = async (protocolNumber: string) => {
    setIsSyncingProtocol(true);
    try {
      const result = await checkONRProtocolStatus(protocolNumber, import.meta.env.VITE_ONR_TOKEN);
      const newStatus = result.status;
      const updatedProtocols = selectedProcess.protocols.map((p: any) => 
        p.number === protocolNumber ? { ...p, status: newStatus, updatedAt: new Date().toISOString() } : p
      );
      await updateDoc(doc(db, 'processes', selectedProcess.id), {
        protocols: updatedProtocols
      });
      setSelectedProcess({ ...selectedProcess, protocols: updatedProtocols });
      toast.info(`Status ONR: ${newStatus}`);
      onUpdate();
    } catch (err) {
      toast.error("Erro ao sincronizar com ONR/SAEC");
    } finally {
      setIsSyncingProtocol(false);
    }
  };

  const handleCheckMatricula = async () => {
    if (!selectedProcess.matriculaNumber && !selectedProcess.id) return;
    setIsCheckingMatricula(true);
    try {
      const result = await checkONRMatriculaStatus(
        selectedProcess.matriculaNumber || "123.456", 
        selectedProcess.cartorioName || "1º Registro de Imóveis",
        import.meta.env.VITE_ONR_TOKEN
      );
      
      const legalDataUpdate = {
        matriculaStatus: result.situacao,
        lastOnrCheck: new Date().toISOString()
      };

      await updateDoc(doc(db, 'processes', selectedProcess.id), {
        legalData: { ...(selectedProcess.legalData || {}), ...legalDataUpdate }
      });
      
      setSelectedProcess({ 
        ...selectedProcess, 
        legalData: { ...(selectedProcess.legalData || {}), ...legalDataUpdate } 
      });
      
      toast.success(`Matrícula verificada via ONR: ${result.situacao}`);
      onUpdate();
    } catch (err) {
      toast.error("Erro na consulta de matrícula ONR");
    } finally {
      setIsCheckingMatricula(false);
    }
  };

  const handleGenerateDocument = async () => {
    setIsAiLoading(true);
    try {
      const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);
      const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
      const prompt = `Gere uma minuta de requerimento administrativo de ${selectedProcess.type} para o Cartório.
        Dados: Processo ${selectedProcess.title}, Cliente ${clients.find(c => c.id === selectedProcess.clientId)?.name}.
        Local: ${condos.find(c => c.id === selectedProcess.condominiumId)?.name || 'Território Nacional'}.
        Escreva no tom jurídico formal brasileiro, mas moderno e direto. Retorne em formato Markdown.`;

      const result = await model.generateContent(prompt);
      const content = result.response.text();
      
      await addDoc(collection(db, 'documents'), {
        tenantId: profile.tenantId,
        processId: selectedProcess.id,
        name: `REQUERIMENTO_${selectedProcess.type.toUpperCase()}.md`,
        type: 'Minuta Gerada por IA',
        content,
        status: 'draft',
        uploadedAt: new Date().toISOString()
      });
      
      toast.success("Minuta jurídica gerada pela IA e salva nos documentos!");
      onUpdate();
    } catch (err) {
      toast.error("Erro ao gerar documento por IA");
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleWhatsAppNotify = () => {
    const client = clients.find(c => c.id === selectedProcess.clientId);
    if (!client?.phone) return toast.error("Cliente sem telefone cadastrado");

    const message = encodeURIComponent(
      `Olá ${client.name}! 👋\n\n` +
      `Aqui é da ImobiReq. Gostaríamos de informar sobre o andamento do seu processo: *${selectedProcess.title}*.\n\n` +
      `*Status Atual:* ${selectedProcess.status}\n` +
      `*Tipo:* ${selectedProcess.type.toUpperCase()}\n\n` +
      `Qualquer dúvida, estamos à disposição! ⚖️`
    );

    window.open(`https://wa.me/55${client.phone.replace(/\D/g, '')}?text=${message}`, '_blank');
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-5xl rounded-[2.5rem] p-0 overflow-hidden border-none shadow-2xl">
        <div className="flex flex-col h-[90vh]">
          <div className="bg-slate-950 p-10 text-white relative overflow-hidden shrink-0">
            <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/20 blur-[100px] -translate-y-1/2 translate-x-1/2" />
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-4">
                <Badge className="bg-blue-600 text-white border-none font-black text-[9px] uppercase tracking-widest px-3 py-1 italic">
                  Hub Operacional
                </Badge>
                <Badge variant="outline" className="text-white/40 border-white/10 uppercase font-black text-[9px] tracking-widest italic">
                  ID: {selectedProcess.id.slice(0, 8)}
                </Badge>
              </div>
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="space-y-1">
                  <h2 className="text-4xl font-black italic uppercase tracking-tighter leading-none">{selectedProcess.title}</h2>
                  <div className="flex items-center gap-3 mt-4">
                    <div className="flex items-center gap-1.5 text-blue-400 font-black text-[10px] uppercase tracking-widest italic">
                      <MapPin size={14} />
                      {condos.find(c => c.id === selectedProcess.condominiumId)?.name || 'Sem Condomínio Atrelado'}
                    </div>
                    <div className="w-1.5 h-1.5 rounded-full bg-white/20" />
                    <div className="text-slate-400 font-bold text-[10px] uppercase tracking-widest italic">
                      {selectedProcess.type}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4 bg-white/5 backdrop-blur-md p-4 rounded-2xl border border-white/10">
                  <div className="text-right">
                    <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest mb-1">Status Atual</p>
                    <p className="text-emerald-400 font-black uppercase italic tracking-tighter text-xl leading-none">{selectedProcess.status}</p>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500 shadow-lg shadow-emerald-500/20">
                    <CheckCircle2 size={24} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 px-10 py-6 border-b border-slate-100 flex items-center justify-between overflow-x-auto no-scrollbar gap-2 shrink-0">
            {lifecycleSteps.map((step, index) => {
              const isActive = index <= currentStepIndex;
              const isCurrent = index === currentStepIndex;
              return (
                <div 
                  key={step} 
                  className="flex items-center gap-2 group cursor-pointer flex-shrink-0"
                  onClick={() => handleStatusUpdate(step)}
                >
                  <div className={cn(
                    "w-7 h-7 rounded-lg flex items-center justify-center text-[10px] font-black transition-all shrink-0",
                    isActive ? "bg-blue-600 text-white shadow-lg shadow-blue-600/20" : "bg-slate-200 text-slate-400 group-hover:bg-slate-300"
                  )}>
                    {isCurrent ? <CheckCircle2 size={14} className="animate-pulse" /> : index + 1}
                  </div>
                  <div className="flex flex-col">
                    <span className={cn(
                      "text-[8px] font-black uppercase tracking-[0.15em] whitespace-nowrap",
                      isActive ? "text-slate-900" : "text-slate-400 group-hover:text-slate-500"
                    )}>
                      {step}
                    </span>
                    {isCurrent && <span className="text-[7px] text-blue-600 font-black uppercase flex items-center gap-1 animate-pulse"><Clock size={8} /> On-Track</span>}
                  </div>
                  {index < lifecycleSteps.length - 1 && (
                    <div className={cn(
                      "w-4 h-[1px] mx-1",
                      isActive ? "bg-blue-200" : "bg-slate-200"
                    )} />
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex-1 overflow-hidden bg-white flex flex-col p-8">
            <Tabs defaultValue="overview" className="flex-1 flex flex-col h-full">
              <TabsList className="bg-slate-50 p-1.5 rounded-2xl w-full max-w-md mx-auto grid grid-cols-4 border border-slate-100 shadow-inner mb-8">
                <TabsTrigger value="overview" className="data-[state=active]:bg-white data-[state=active]:shadow-xl data-[state=active]:text-blue-600 font-black text-[10px] uppercase tracking-widest h-11 rounded-xl transition-all">
                  Gestão
                </TabsTrigger>
                <TabsTrigger value="documents" className="data-[state=active]:bg-white data-[state=active]:shadow-xl data-[state=active]:text-blue-600 font-black text-[10px] uppercase tracking-widest h-11 rounded-xl gap-2 transition-all">
                  <FileIcon size={14} />
                  Docs
                </TabsTrigger>
                <TabsTrigger value="cartorio" className="data-[state=active]:bg-white data-[state=active]:shadow-xl data-[state=active]:text-blue-600 font-black text-[10px] uppercase tracking-widest h-11 rounded-xl gap-2 transition-all">
                  <Landmark size={14} />
                  Cartório
                </TabsTrigger>
                <TabsTrigger value="finance" className="data-[state=active]:bg-white data-[state=active]:shadow-xl data-[state=active]:text-emerald-600 font-black text-[10px] uppercase tracking-widest h-11 rounded-xl gap-2 transition-all">
                  <DollarSign size={14} />
                  Financeiro
                </TabsTrigger>
              </TabsList>

              <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">
                <TabsContent value="overview" className="m-0 focus:outline-none h-full data-[state=active]:flex data-[state=active]:flex-col gap-10">
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
                    <div className="md:col-span-12 lg:col-span-7 space-y-10">
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-1.5 h-6 bg-blue-600 rounded-full" />
                            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Informações Estruturais</h4>
                          </div>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="h-8 text-[9px] font-black uppercase tracking-widest rounded-xl border-blue-200 bg-blue-50 text-blue-600 gap-2 shadow-sm"
                            onClick={handleGenerateDocument}
                            disabled={isAiLoading}
                          >
                            {isAiLoading ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
                            Gerar Requerimento (IA)
                          </Button>
                        </div>
                        <div className="p-6 rounded-3xl bg-slate-50 border border-slate-100 italic font-bold text-slate-700 leading-relaxed shadow-inner">
                          {selectedProcess.description || 'Nenhum detalhamento técnico fornecido para este processo.'}
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="p-6 rounded-3xl bg-white border border-slate-100 shadow-xl shadow-slate-200/40 relative overflow-hidden group">
                          <div className="absolute top-0 right-0 p-3 text-slate-100 group-hover:text-blue-50 transition-colors">
                            <Users size={40} strokeWidth={3} />
                          </div>
                          <h4 className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-4">Stakeholders</h4>
                          <div className="space-y-3">
                            <div className="flex flex-col">
                              <span className="text-[10px] font-black text-blue-600 uppercase italic tracking-tighter">Cliente Requerente</span>
                              <span className="font-black text-slate-900 uppercase italic">{clients.find(c => c.id === selectedProcess.clientId)?.name || 'N/A'}</span>
                            </div>
                            <div className="flex flex-col mt-2">
                              <span className="text-[10px] font-black text-slate-400 uppercase italic tracking-tighter">Responsável Interno</span>
                              <span className="font-black text-slate-700 uppercase italic">{users.find(u => u.id === selectedProcess.responsibleId)?.displayName || 'S/ Responsável'}</span>
                            </div>
                          </div>
                        </div>

                        <div className="p-6 rounded-3xl bg-white border border-slate-100 shadow-xl shadow-slate-200/40 relative overflow-hidden group">
                          <div className="absolute top-0 right-0 p-3 text-slate-100 group-hover:text-amber-50 transition-colors">
                            <Calendar size={40} strokeWidth={3} />
                          </div>
                          <h4 className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-4">Cronograma</h4>
                          <div className="space-y-3 font-black uppercase tracking-tighter italic">
                            <div className="flex justify-between">
                              <span className="text-[10px] text-slate-400">Abertura</span>
                              <span className="text-slate-900 text-xs">{new Date(selectedProcess.createdAt).toLocaleDateString('pt-BR')}</span>
                            </div>
                            <div className="flex justify-between border-t border-slate-50 pt-2">
                              <span className="text-[10px] text-amber-500">SLA Previsto</span>
                              <span className="text-amber-600 text-xs">
                                {selectedProcess.estimatedDueDate ? format(new Date(selectedProcess.estimatedDueDate), "dd/MM/yyyy", { locale: ptBR }) : 'ESTIMAR PRAZO'}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-6">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-1.5 h-6 bg-slate-950 rounded-full" />
                            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Linha do Tempo (Logs)</h4>
                          </div>
                          <Dialog>
                            <DialogTrigger 
                              render={
                                <Button variant="outline" size="sm" className="h-8 text-[9px] font-black uppercase tracking-widest rounded-xl border-slate-200 gap-2">
                                  <Plus size={12} />
                                  Registrar Evento
                                </Button>
                              }
                            />
                            <DialogContent className="max-w-sm rounded-[2rem] p-8 border-none shadow-2xl">
                              <h3 className="text-xl font-black uppercase italic tracking-tighter mb-6">Novo Evento</h3>
                              <div className="space-y-4">
                                <div className="space-y-1">
                                  <Label className="text-[9px] font-black uppercase text-slate-400 ml-1">Título</Label>
                                  <Input 
                                    placeholder="Ex: Protocolo na Prefeitura" 
                                    className="h-12 rounded-xl font-bold"
                                    value={newTimelineTitle}
                                    onChange={e => setNewTimelineTitle(e.target.value)}
                                  />
                                </div>
                                <div className="space-y-1">
                                  <Label className="text-[9px] font-black uppercase text-slate-400 ml-1">Data</Label>
                                  <Input 
                                    type="date" 
                                    className="h-12 rounded-xl font-bold"
                                    value={newTimelineDate}
                                    onChange={e => setNewTimelineDate(e.target.value)}
                                  />
                                </div>
                                <Button className="w-full h-12 bg-slate-950 text-white rounded-xl font-black uppercase tracking-widest text-[10px]" onClick={handleAddTimeline}>
                                  Confirmar Registro
                                </Button>
                              </div>
                            </DialogContent>
                          </Dialog>
                        </div>

                        <div className="bg-slate-50/50 p-6 rounded-[2rem] border border-slate-100 max-h-[400px] overflow-y-auto custom-scrollbar">
                          <TimelineItem 
                            active 
                            title="Startup do Processo" 
                            date={new Date(selectedProcess.createdAt).toLocaleDateString()} 
                            isLast={!selectedProcess.timeline || selectedProcess.timeline.length === 0}
                          />
                          {selectedProcess.timeline?.sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime()).map((item: any, idx: number) => (
                            <TimelineItem 
                              key={item.id}
                              active={item.active}
                              title={item.title}
                              date={format(new Date(item.date), "dd/MM/yyyy", { locale: ptBR })}
                              onRemove={() => handleRemoveTimeline(item.id)}
                              isLast={idx === selectedProcess.timeline.length - 1}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                    
                    <div className="md:col-span-12 lg:col-span-5 flex flex-col gap-8">
                       <div className="bg-slate-950 rounded-[2rem] p-8 text-white relative overflow-hidden group transition-all hover:scale-[1.02]">
                          <div className="absolute -right-8 -bottom-8 w-40 h-40 bg-blue-600/20 rounded-full blur-3xl group-hover:bg-blue-600/40 transition-colors" />
                          <div className="relative z-10">
                            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 mb-6">Ações Rápidas</h4>
                            <div className="space-y-3">
                              <Button 
                                className="w-full h-14 bg-emerald-500 hover:bg-emerald-600 text-white rounded-2xl font-black uppercase tracking-widest text-[10px] gap-3 shadow-xl shadow-emerald-500/20"
                                onClick={handleWhatsAppNotify}
                              >
                                <Smartphone size={20} />
                                Update via WhatsApp
                              </Button>
                              <Button 
                                variant="outline"
                                className="w-full h-14 bg-white/5 border-white/10 hover:bg-white/10 text-white rounded-2xl font-black uppercase tracking-widest text-[10px] gap-3"
                              >
                                <Sparkles size={20} className="text-blue-500" />
                                Otimizar via IA
                              </Button>
                            </div>
                          </div>
                       </div>

                       <div className="flex-1 bg-white border border-slate-100 rounded-[2.5rem] shadow-2xl shadow-slate-200/50 overflow-hidden min-h-[400px]">
                          <div className="p-8 pb-0">
                            <div className="flex items-center gap-2 mb-2">
                              <CheckCircle2 size={18} className="text-blue-600" />
                              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic tracking-[0.1em]">Checklist de Conformidade</h4>
                            </div>
                          </div>
                          <div className="p-2 pt-0 h-full">
                            <ProcessChecklist processId={selectedProcess.id} type={selectedProcess.type} />
                          </div>
                       </div>
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="documents" className="m-0 focus:outline-none h-full">
                   <DocumentManager processId={selectedProcess.id} />
                </TabsContent>

                <TabsContent value="cartorio" className="m-0 focus:outline-none space-y-8 animate-in fade-in duration-500">
                  <div className="bg-slate-950 p-8 rounded-[2.5rem] text-white overflow-hidden relative group">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/10 blur-[80px] -translate-y-1/2 translate-x-1/2" />
                    <div className="relative z-10">
                      <div className="flex items-center gap-3 mb-6">
                        <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/20">
                          <Landmark size={20} />
                        </div>
                        <div>
                          <h3 className="text-xl font-black italic uppercase tracking-tighter">Integração Cartorária</h3>
                          <p className="text-[9px] font-black text-blue-400 uppercase tracking-[0.2em] italic">Módulo de Acompanhamento de Protocolos</p>
                        </div>
                      </div>

                      <div className="flex flex-col md:flex-row gap-4 mb-8">
                        <Input 
                          placeholder="Número do Protocolo (Ex: 345.122)" 
                          className="bg-white/10 border-white/10 text-white h-12 rounded-xl focus:ring-blue-500/20 placeholder:text-slate-500 font-bold"
                          value={newProtocolNumber}
                          onChange={e => setNewProtocolNumber(e.target.value)}
                        />
                        <Button 
                          className="h-12 px-8 bg-blue-600 hover:bg-blue-700 font-black uppercase tracking-widest text-[10px] rounded-xl whitespace-nowrap gap-2"
                          onClick={handleAddProtocol}
                        >
                          <Plus size={14} />
                          Registrar Protocolo
                        </Button>
                      </div>

                      <div className="grid grid-cols-1 gap-3">
                        {selectedProcess.protocols?.map((protocol: any) => (
                          <div key={protocol.number} className="bg-white/5 border border-white/5 p-5 rounded-2xl flex items-center justify-between hover:bg-white/10 transition-all group/p">
                            <div className="flex items-center gap-4">
                              <div className="w-10 h-10 rounded-lg bg-slate-900 border border-white/10 flex items-center justify-center text-blue-500 font-black italic">
                                #{protocol.number.slice(-3)}
                              </div>
                              <div>
                                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">PROTOCOLO</p>
                                <p className="text-sm font-black uppercase italic tracking-tight">{protocol.number}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-6">
                              <div className="text-right">
                                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">STATUS CARTÓRIO</p>
                                <Badge className="bg-emerald-500/10 text-emerald-500 border-none font-black text-[9px] uppercase tracking-widest px-2 group-hover/p:bg-emerald-500 group-hover/p:text-white transition-all">
                                  {protocol.status}
                                </Badge>
                              </div>
                              <Button 
                                size="icon" 
                                variant="ghost" 
                                className="h-10 w-10 text-white/50 hover:text-white hover:bg-white/10"
                                onClick={() => syncProtocolStatus(protocol.number)}
                                disabled={isSyncingProtocol}
                              >
                                <HistoryIcon size={18} className={isSyncingProtocol ? "animate-spin" : ""} />
                              </Button>
                            </div>
                          </div>
                        ))}
                        {(!selectedProcess.protocols || selectedProcess.protocols.length === 0) && (
                          <div className="py-10 text-center border-2 border-dashed border-white/5 rounded-3xl">
                            <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Nenhum protocolo ativo para este processo</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     <Card className="rounded-[2.5rem] border-slate-100 shadow-xl shadow-slate-200/40 p-10 overflow-hidden relative">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 blur-[40px]" />
                        <div className="flex items-center justify-between mb-6">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-amber-100 text-amber-600 rounded-xl flex items-center justify-center">
                              <Landmark size={20} />
                            </div>
                            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Informações do Imóvel (Matrícula)</h4>
                          </div>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-8 w-8 text-amber-600 hover:bg-amber-50"
                            onClick={handleCheckMatricula}
                            disabled={isCheckingMatricula}
                          >
                            <HistoryIcon size={14} className={isCheckingMatricula ? "animate-spin" : ""} />
                          </Button>
                        </div>
                        <div className="space-y-4">
                          <div className="flex justify-between border-b border-slate-50 pb-3">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Cartório</span>
                            <span className="text-xs font-black text-slate-900 uppercase italic">
                              {selectedProcess.cartorioName || '1º Registro de Imóveis'}
                            </span>
                          </div>
                          <div className="flex justify-between border-b border-slate-50 pb-3">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Nº Matrícula</span>
                            <span className="text-xs font-black text-slate-900 uppercase italic">
                              {selectedProcess.matriculaNumber || '123.456'}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Situação Jurídica</span>
                            <Badge className={cn(
                              "border-none font-black text-[9px] uppercase tracking-widest",
                              selectedProcess.legalData?.matriculaStatus === 'Regular' ? "bg-emerald-100 text-emerald-600" : "bg-blue-100 text-blue-600"
                            )}>
                              {selectedProcess.legalData?.matriculaStatus || 'POSSE SIMPLES'}
                            </Badge>
                          </div>
                          {selectedProcess.legalData?.lastOnrCheck && (
                            <p className="text-[8px] font-black text-slate-400 uppercase text-right italic mt-2">
                              Último Check ONR: {format(new Date(selectedProcess.legalData.lastOnrCheck), "dd/MM/yy HH:mm", { locale: ptBR })}
                            </p>
                          )}
                        </div>
                     </Card>
                     
                     <div className="p-10 rounded-[2.5rem] bg-blue-600 text-white shadow-xl shadow-blue-600/20 flex flex-col justify-between group overflow-hidden relative">
                        <div className="absolute -right-4 -top-4 w-32 h-32 bg-white/10 rounded-full blur-2xl group-hover:scale-125 transition-transform" />
                        <div>
                          <h4 className="text-[10px] font-black text-white/50 uppercase tracking-[0.2em] mb-4">ONR Smart Connect</h4>
                          <p className="text-lg font-black italic uppercase tracking-tighter leading-tight">
                            Detecte exigências e atualizações de registro em tempo real via barramento unificado.
                          </p>
                        </div>
                        <Button 
                          className="w-full h-12 bg-white text-blue-600 hover:bg-blue-50 font-black uppercase tracking-widest text-[10px] rounded-xl mt-8 shadow-lg"
                          onClick={() => toast.info("Conectando ao Barramento SAEC/ONR...")}
                        >
                          Sincronizar Barramento
                        </Button>
                     </div>
                  </div>
                </TabsContent>

                <TabsContent value="finance" className="m-0 focus:outline-none animate-in slide-in-from-right-4 duration-500">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-8">
                      <div className="bg-emerald-600 p-8 rounded-[2rem] text-white relative overflow-hidden shadow-2xl shadow-emerald-600/20">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 blur-[50px] -translate-y-1/2 translate-x-1/2" />
                        <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-100 mb-6 italic">Balanço do Processo</h4>
                        <div className="space-y-4">
                          <div className="flex justify-between items-end border-b border-emerald-500/30 pb-4">
                            <span className="text-[10px] font-black uppercase text-emerald-100 italic">Total Honorários</span>
                            <span className="text-3xl font-black italic tracking-tighter">R$ 4.500,00</span>
                          </div>
                          <div className="flex justify-between items-end">
                            <span className="text-[10px] font-black uppercase text-emerald-100 italic">Provisionamento Custas</span>
                            <span className="text-xl font-black italic tracking-tighter">R$ 850,00</span>
                          </div>
                        </div>
                      </div>

                      <div className="p-8 rounded-[2rem] border border-slate-100 bg-white shadow-xl shadow-slate-200/40">
                        <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-6">Últimas Transações</h4>
                        <div className="space-y-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-600">
                                <CheckCircle2 size={14} />
                              </div>
                              <span className="text-xs font-bold text-slate-700 uppercase italic">Sinal de Entrada</span>
                            </div>
                            <span className="text-xs font-black text-emerald-600">+ R$ 1.500,00</span>
                          </div>
                          <div className="flex items-center justify-between opacity-50">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400">
                                <Clock size={14} />
                              </div>
                              <span className="text-xs font-bold text-slate-700 uppercase italic">Parcela 02/03</span>
                            </div>
                            <span className="text-xs font-black text-slate-400">R$ 1.500,00</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <div className="bg-slate-950 p-8 rounded-[2rem] text-white">
                        <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-6">Ações Financeiras</h4>
                        <div className="space-y-3">
                          <Button className="w-full h-14 bg-blue-600 hover:bg-blue-700 rounded-2xl font-black uppercase tracking-widest text-[10px] gap-2">
                            Gerar Cobrança Pix
                          </Button>
                          <Button variant="outline" className="w-full h-14 bg-white/5 border-white/10 hover:bg-white/10 text-white rounded-2xl font-black uppercase tracking-widest text-[10px] gap-2">
                            Lançar Dispesa Extra
                          </Button>
                        </div>
                      </div>
                      <div className="p-6 bg-amber-50 border border-amber-100 rounded-[2rem]">
                         <p className="text-[10px] font-bold text-amber-600 uppercase tracking-widest mb-2 italic">Aviso de Custas</p>
                         <p className="text-xs font-bold text-amber-700 italic leading-relaxed">
                           "Este tipo de processo requer recolhimento de guia da prefeitura após o protocolo. Lembre-se de anexar o comprovante na aba de documentos."
                         </p>
                      </div>
                    </div>
                  </div>
                </TabsContent>
              </div>
            </Tabs>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
