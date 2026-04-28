
import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, doc, updateDoc, addDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/auth';
import { Button } from './ui/button';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
import { 
  DollarSign, 
  ArrowUpRight, 
  ArrowDownRight, 
  QrCode, 
  ChevronRight, 
  Calendar, 
  Search,
  Filter,
  FileText,
  Clock,
  CheckCircle2,
  AlertCircle,
  Landmark,
  Scale,
  Copy,
  Receipt,
  Download,
  Info
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { generatePixPayload } from '@/services/pixService';
import { QRCodeSVG } from 'qrcode.react';
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './ui/dialog';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

const creciBaFees = [
  { item: "Venda de Imóveis Urbanos", value: "6% a 10%", obs: "Mínimo de 6% sobre o valor da venda" },
  { item: "Venda de Imóveis Rurais", value: "10%", obs: "Sobre o valor total da negociação" },
  { item: "Venda de Imóveis Industriais", value: "6% a 10%", obs: "Pode variar conforme complexidade" },
  { item: "Administração de Aluguéis", value: "10%", obs: "Sobre o valor bruto do aluguel mensal" },
  { item: "Locação (Primeiro Aluguel)", value: "100%", obs: "O primeiro aluguel integral pertence ao corretor" },
  { item: "Avaliação de Imóvel (PTAM)", value: "1 Salário", obs: "Mínimo de 1 salário mínimo estadual" },
  { item: "Parecer Técnico Simplificado", value: "R$ 450+", obs: "Referente a vistorias e laudos rápidos" },
];

export const FinanceManager = () => {
  const { profile } = useAuth();
  const [finances, setFinances] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedFee, setSelectedFee] = useState<any>(null);
  const [pixPayload, setPixPayload] = useState<string | null>(null);

  // Quick PIX Form State
  const [isQuickPixOpen, setIsQuickPixOpen] = useState(false);
  const [quickPix, setQuickPix] = useState({
    amount: '',
    description: ''
  });

  const handleQuickPix = () => {
    if (!profile?.tenantId || !quickPix.amount) return;
    
    const payload = generatePixPayload({
      key: profile.email || "financeiro@imobireq.com",
      amount: parseFloat(quickPix.amount),
      description: quickPix.description || "Cobrança Avulsa",
      recipientName: profile.displayName || "ImobiReq Pro",
      city: "Salvador"
    });

    setPixPayload(payload);
    setSelectedFee({
      amount: parseFloat(quickPix.amount),
      description: quickPix.description || "COBRANÇA AVULSA - PIX RÁPIDO"
    });
    setIsQuickPixOpen(false);
    toast.success("PIX Gerado com sucesso!");
  };

  // New Transaction Form State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newEntry, setNewEntry] = useState({
    description: '',
    amount: '',
    type: 'fee',
    dueDate: format(new Date(), 'yyyy-MM-dd')
  });

  const handleAddEntry = async () => {
    if (!profile?.tenantId || !newEntry.description || !newEntry.amount) return;
    
    try {
      await addDoc(collection(db, 'finances'), {
        tenantId: profile.tenantId,
        description: newEntry.description,
        amount: parseFloat(newEntry.amount),
        type: newEntry.type,
        dueDate: new Date(newEntry.dueDate).toISOString(),
        status: 'pending',
        createdAt: new Date().toISOString()
      });
      
      toast.success("Lançamento registrado!");
      setIsAddModalOpen(false);
      setNewEntry({ description: '', amount: '', type: 'fee', dueDate: format(new Date(), 'yyyy-MM-dd') });
      fetchFinances();
    } catch (err) {
      toast.error("Erro ao salvar lançamento");
    }
  };
  const fetchFinances = async () => {
    if (!profile?.tenantId) return;
    setLoading(true);
    try {
      const q = query(
        collection(db, 'finances'),
        where('tenantId', '==', profile.tenantId)
      );
      const snapshot = await getDocs(q);
      setFinances(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (err) {
      toast.error("Erro ao carregar dados financeiros");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFinances();
  }, [profile]);

  const stats = {
    totalPending: finances.filter(f => f.status === 'pending').reduce((acc, curr) => acc + (curr.amount || 0), 0),
    totalPaid: finances.filter(f => f.status === 'paid').reduce((acc, curr) => acc + (curr.amount || 0), 0),
    totalOverdue: finances.filter(f => f.status === 'overdue').reduce((acc, curr) => acc + (curr.amount || 0), 0),
  };

  const handleGeneratePix = (entry: any) => {
    if (!profile?.cnpj && !profile?.email) {
      toast.error("Configure sua chave PIX no perfil primeiro!");
      return;
    }

    const payload = generatePixPayload({
      key: profile.email || "financeiro@imobireq.com",
      amount: entry.amount,
      description: `Ref: ${entry.description}`,
      recipientName: profile.displayName || "ImobiReq Pro",
      city: "Salvador"
    });

    setPixPayload(payload);
    setSelectedFee(entry);
    toast.success("Copiado com sucesso!");
    navigator.clipboard.writeText(payload);
  };

  const updateStatus = async (id: string, newStatus: string) => {
    try {
      await updateDoc(doc(db, 'finances', id), { status: newStatus });
      toast.success("Status atualizado!");
      fetchFinances();
    } catch (err) {
      toast.error("Erro ao atualizar status");
    }
  };

  return (
    <div className="p-8 space-y-10 animate-in fade-in duration-700">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-3 mb-3">
             <Badge className="bg-emerald-100 text-emerald-700 border-none font-black text-[10px] uppercase tracking-[0.2em] px-3 py-1">
              Financial Core
            </Badge>
            <div className="h-px w-8 bg-slate-200" />
            <Badge className="bg-slate-100 text-slate-500 border-none font-black text-[10px] uppercase tracking-[0.2em] px-3 py-1">
              Controle de Honorários
            </Badge>
          </div>
          <h1 className="text-5xl font-black text-slate-900 tracking-tighter uppercase italic leading-none">
            Fluxo <span className="text-emerald-600">Financeiro</span>
          </h1>
          <p className="text-slate-400 font-bold uppercase tracking-widest text-[11px] mt-2 italic flex items-center gap-2">
            <Landmark size={14} className="text-emerald-500" />
            Saldo em Aberto: <span className="text-slate-900">R$ {stats.totalPending.toLocaleString('pt-BR')}</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-500 transition-colors" size={18} />
            <Input 
              placeholder="Buscar lançamento..." 
              className="pl-12 w-full md:w-80 h-14 rounded-2xl border-slate-200 focus:ring-4 focus:ring-emerald-500/5 font-bold uppercase tracking-tight text-xs bg-white shadow-sm"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
            <DialogTrigger 
              render={
                <Button className="h-14 bg-emerald-600 hover:bg-emerald-700 text-white px-8 rounded-2xl font-black uppercase tracking-widest text-xs gap-3 shadow-xl shadow-emerald-600/20">
                  <DollarSign size={18} />
                  Novo Lançamento
                </Button>
              }
            />
            <DialogContent className="max-w-md rounded-[2.5rem] p-8 border-none shadow-2xl">
              <h3 className="text-xl font-black uppercase italic tracking-tighter mb-6">Novo Registro Financeiro</h3>
              <div className="space-y-4">
                <div className="space-y-1">
                  <Label className="text-[9px] font-black uppercase text-slate-400 ml-1">Descrição do Lançamento</Label>
                  <Input 
                    placeholder="Ex: Honorários - Processo #123" 
                    className="h-12 rounded-xl font-bold"
                    value={newEntry.description}
                    onChange={e => setNewEntry({...newEntry, description: e.target.value})}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <Label className="text-[9px] font-black uppercase text-slate-400 ml-1">Valor (R$)</Label>
                    <Input 
                      type="number" 
                      placeholder="0.00" 
                      className="h-12 rounded-xl font-bold"
                      value={newEntry.amount}
                      onChange={e => setNewEntry({...newEntry, amount: e.target.value})}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[9px] font-black uppercase text-slate-400 ml-1">Vencimento</Label>
                    <Input 
                      type="date" 
                      className="h-12 rounded-xl font-bold"
                      value={newEntry.dueDate}
                      onChange={e => setNewEntry({...newEntry, dueDate: e.target.value})}
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-[9px] font-black uppercase text-slate-400 ml-1">Tipo de Lançamento</Label>
                  <Select value={newEntry.type} onValueChange={(val) => setNewEntry({...newEntry, type: val})}>
                    <SelectTrigger className="h-12 rounded-xl font-bold">
                      <SelectValue placeholder="Selecione o tipo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="fee">Honorários Profissionais</SelectItem>
                      <SelectItem value="tax">Taxas / Custas Processuais</SelectItem>
                      <SelectItem value="cost">Custos Operacionais</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button className="w-full h-12 bg-emerald-600 text-white rounded-xl font-black uppercase tracking-widest text-[10px] mt-4" onClick={handleAddEntry}>
                  Registrar Lançamento
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-white border-slate-100 shadow-2xl shadow-slate-200/50 rounded-[2.5rem] overflow-hidden group hover:scale-[1.02] transition-all">
          <CardContent className="p-8">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-2xl bg-slate-50 text-emerald-600 flex items-center justify-center shadow-inner group-hover:bg-emerald-600 group-hover:text-white transition-all">
                <ArrowUpRight size={24} />
              </div>
              <Badge className="bg-emerald-50 text-emerald-600 border-none font-black text-[10px] uppercase tracking-widest">+12.5%</Badge>
            </div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Recebidos (Mês)</p>
            <h3 className="text-3xl font-black text-slate-900 tracking-tighter italic uppercase">R$ {stats.totalPaid.toLocaleString('pt-BR')}</h3>
          </CardContent>
        </Card>

        <Card className="bg-white border-slate-100 shadow-2xl shadow-slate-200/50 rounded-[2.5rem] overflow-hidden group hover:scale-[1.02] transition-all">
          <CardContent className="p-8">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-2xl bg-slate-50 text-amber-600 flex items-center justify-center shadow-inner group-hover:bg-amber-500 group-hover:text-white transition-all">
                <Clock size={24} />
              </div>
              <Badge className="bg-amber-50 text-amber-600 border-none font-black text-[10px] uppercase tracking-widest">Aguardando</Badge>
            </div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Pendente (Total)</p>
            <h3 className="text-3xl font-black text-slate-900 tracking-tighter italic uppercase">R$ {stats.totalPending.toLocaleString('pt-BR')}</h3>
          </CardContent>
        </Card>

        <Card className="bg-slate-950 text-white shadow-2xl shadow-slate-950/20 rounded-[2.5rem] overflow-hidden group hover:scale-[1.02] transition-all relative">
          <div className="absolute top-0 right-0 w-32 h-32 bg-red-600/20 blur-3xl opacity-0 group-hover:opacity-100 transition-opacity" />
          <CardContent className="p-8 relative z-10">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-2xl bg-white/5 text-red-500 flex items-center justify-center border border-white/10 group-hover:bg-red-500 group-hover:text-white transition-all">
                <AlertCircle size={24} />
              </div>
              <Badge className="bg-red-500/10 text-red-500 border-none font-black text-[10px] uppercase tracking-widest">Atenção</Badge>
            </div>
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Crítico / Atrasado</p>
            <h3 className="text-3xl font-black text-white tracking-tighter italic uppercase">R$ {stats.totalOverdue.toLocaleString('pt-BR')}</h3>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Recent Transactions */}
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-6 bg-slate-950 rounded-full" />
              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Extrato de Honorários</h4>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" className="h-8 text-[9px] font-black uppercase tracking-widest text-slate-400 hover:text-slate-900">Mês Atual</Button>
              <Button variant="ghost" size="sm" className="h-8 text-[9px] font-black uppercase tracking-widest text-slate-400 hover:text-slate-900">Semestre</Button>
            </div>
          </div>

          <div className="bg-white border border-slate-100 rounded-[2.5rem] shadow-2xl shadow-slate-200/50 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Descrição / Processo</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Valor</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Vencimento</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Status</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {loading ? (
                    <tr><td colSpan={5} className="p-20 text-center animate-pulse text-xs font-black uppercase text-slate-300">Processando Livro Caixa...</td></tr>
                  ) : finances.length === 0 ? (
                    <tr><td colSpan={5} className="p-20 text-center italic text-xs font-black uppercase text-slate-300">Nenhum lançamento registrado.</td></tr>
                  ) : finances.map((f) => (
                    <tr key={f.id} className="group hover:bg-slate-50/50 transition-colors">
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-4">
                          <div className={cn(
                            "w-10 h-10 rounded-xl flex items-center justify-center shadow-sm",
                            f.type === 'fee' ? "bg-emerald-50 text-emerald-600" : "bg-blue-50 text-blue-600"
                          )}>
                            {f.type === 'fee' ? <Receipt size={18} /> : <ArrowDownRight size={18} />}
                          </div>
                          <div>
                            <p className="font-black text-slate-900 uppercase italic tracking-tight">{f.description}</p>
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Ref: {f.type === 'fee' ? 'Honorários' : 'Custas'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <span className="font-black text-slate-950 text-sm italic tracking-tighter">R$ {f.amount.toLocaleString('pt-BR')}</span>
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex flex-col">
                          <span className="text-[10px] font-black text-slate-900 uppercase italic">{format(new Date(f.dueDate), "dd/MM/yyyy", { locale: ptBR })}</span>
                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Data Limite</span>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <Badge className={cn(
                          "border-none font-black text-[9px] uppercase tracking-widest px-3 py-1",
                          f.status === 'paid' ? "bg-emerald-100 text-emerald-700" :
                          f.status === 'overdue' ? "bg-red-100 text-red-700" :
                          "bg-amber-100 text-amber-700"
                        )}>
                          {f.status === 'paid' ? 'Liquidado' : f.status === 'pending' ? 'Pendente' : 'Vencido'}
                        </Badge>
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-2">
                          {f.status !== 'paid' && (
                            <>
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-9 w-9 rounded-xl text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 border border-transparent shadow-sm"
                                onClick={() => updateStatus(f.id, 'paid')}
                              >
                                <CheckCircle2 size={18} />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-9 w-9 rounded-xl text-slate-400 hover:text-blue-600 hover:bg-blue-50 border border-transparent shadow-sm"
                                onClick={() => handleGeneratePix(f)}
                              >
                                <QrCode size={18} />
                              </Button>
                            </>
                          )}
                          <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl text-slate-400 hover:text-slate-900">
                            <Download size={18} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Sidebar / Reference Table */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-slate-950 rounded-[2.5rem] p-8 text-white relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-40 h-40 bg-blue-600/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center shadow-xl shadow-blue-600/20">
                  <Scale size={24} />
                </div>
                <div>
                  <h4 className="text-lg font-black italic uppercase tracking-tighter">Tabela CRECI-BA</h4>
                  <p className="text-[9px] font-black text-blue-400 uppercase tracking-widest italic tracking-[0.2em]">Referencial de Honorários</p>
                </div>
              </div>
              
              <div className="space-y-4">
                {creciBaFees.map((fee, idx) => (
                  <div key={idx} className="group/fee border-b border-white/5 pb-3 last:border-0">
                    <div className="flex justify-between items-start mb-1">
                      <span className="text-[11px] font-black uppercase italic tracking-tight text-white group-hover/fee:text-blue-400 transition-colors uppercase">{fee.item}</span>
                      <span className="text-[11px] font-black text-emerald-400 uppercase italic">{fee.value}</span>
                    </div>
                    <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest leading-relaxed">{fee.obs}</p>
                  </div>
                ))}
              </div>

              <div className="mt-8 p-4 bg-white/5 rounded-2xl border border-white/10 flex items-start gap-3">
                <Info size={16} className="text-blue-400 shrink-0" />
                <p className="text-[10px] font-bold text-slate-400 italic leading-relaxed uppercase tracking-tight">
                  Valores mínimos sugeridos conforme decisão do conselho. O não cumprimento pode acarretar em processo ético por concorrência desleal.
                </p>
              </div>
            </div>
          </div>

          <Dialog open={isQuickPixOpen} onOpenChange={setIsQuickPixOpen}>
            <DialogTrigger 
              render={
                <div className="p-8 bg-blue-600 rounded-[2.5rem] text-white shadow-2xl shadow-blue-600/20 group hover:scale-[1.02] transition-all cursor-pointer">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
                      <QrCode size={20} />
                    </div>
                    <h4 className="text-xl font-black italic uppercase tracking-tighter">Gerador de PIX</h4>
                  </div>
                  <p className="text-[11px] font-black text-blue-100 uppercase italic leading-relaxed mb-6">
                    Emita cobranças rápidas sem precisar sair do sistema ImobiReq Pró.
                  </p>
                  <Button className="w-full h-12 bg-white text-blue-600 font-black uppercase tracking-widest text-[10px] rounded-xl group-hover:shadow-lg transition-all">
                    Novo Recebimento Pix
                  </Button>
                </div>
              }
            />
            <DialogContent className="max-w-sm rounded-[2.5rem] p-8 border-none shadow-2xl">
              <h3 className="text-xl font-black uppercase italic tracking-tighter mb-6">PIX Rápido</h3>
              <div className="space-y-4">
                <div className="space-y-1">
                  <Label className="text-[9px] font-black uppercase text-slate-400 ml-1">Valor (R$)</Label>
                  <Input 
                    type="number" 
                    placeholder="0.00" 
                    className="h-12 rounded-xl font-bold"
                    value={quickPix.amount}
                    onChange={e => setQuickPix({...quickPix, amount: e.target.value})}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[9px] font-black uppercase text-slate-400 ml-1">Referência / Motivo</Label>
                  <Input 
                    placeholder="Ex: Reserva de Horário" 
                    className="h-12 rounded-xl font-bold"
                    value={quickPix.description}
                    onChange={e => setQuickPix({...quickPix, description: e.target.value})}
                  />
                </div>
                <Button 
                  className="w-full h-12 bg-blue-600 text-white rounded-xl font-black uppercase tracking-widest text-[10px] mt-4 shadow-lg shadow-blue-600/20"
                  onClick={handleQuickPix}
                >
                  Gerar QR Code
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* PIX Modal / Receipt */}
      {pixPayload && selectedFee && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-6 animate-in fade-in duration-300">
           <Card className="max-w-md w-full bg-white border-none rounded-[3rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
              <div className="bg-slate-50 p-8 text-center border-b border-slate-100">
                <div className="bg-white p-4 rounded-3xl mx-auto w-fit shadow-2xl shadow-slate-200/50 mb-4">
                  <QRCodeSVG value={pixPayload} size={160} />
                </div>
                <h3 className="text-2xl font-black uppercase italic tracking-tighter text-slate-900">Cobrança PIX</h3>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1 italic">Válido por 10 minutos</p>
              </div>
              <div className="p-8 space-y-6">
                <div className="p-6 bg-slate-50 rounded-3xl border border-slate-100 space-y-3">
                  <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                    <span className="text-[10px] font-black uppercase text-slate-400">Favorecido</span>
                    <span className="text-xs font-black uppercase italic">{profile?.displayName || 'ImobiReq Pro'}</span>
                  </div>
                  <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                    <span className="text-[10px] font-black uppercase text-slate-400">Total a Pagar</span>
                    <span className="text-xl font-black text-emerald-600 italic tracking-tighter">R$ {selectedFee.amount.toLocaleString('pt-BR')}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-black uppercase text-slate-400">Descrição</span>
                    <span className="text-xs font-black uppercase italic text-slate-600">{selectedFee.description}</span>
                  </div>
                </div>

                <div className="space-y-4">
                   <div className="bg-slate-950 p-4 rounded-2xl">
                     <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest break-all line-clamp-3 mb-3">
                       {pixPayload}
                     </p>
                     <Button 
                       className="w-full h-11 bg-white text-slate-900 rounded-xl font-black uppercase tracking-widest text-[9px] gap-2"
                       onClick={() => {
                         navigator.clipboard.writeText(pixPayload);
                         toast.success("Código PIX copiado!");
                       }}
                     >
                       <Copy size={14} />
                       Copiar Código PIX
                     </Button>
                   </div>
                   <Button 
                     variant="outline"
                     className="w-full h-11 rounded-xl font-black uppercase tracking-widest text-[9px] border-slate-200"
                     onClick={() => {
                        setPixPayload(null);
                        setSelectedFee(null);
                     }}
                   >
                     Fechar Recibo
                   </Button>
                </div>
              </div>
           </Card>
        </div>
      )}
    </div>
  );
};
