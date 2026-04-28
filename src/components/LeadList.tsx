import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, addDoc, updateDoc, doc, deleteDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/auth';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { 
  Search, 
  Plus, 
  UserPlus, 
  Mail, 
  Phone, 
  Sparkles, 
  Filter, 
  MoreVertical, 
  ArrowRight,
  TrendingUp,
  MessageSquare,
  Globe,
  Trash2,
  CheckCircle2,
  XCircle,
  FileText
} from 'lucide-react';
import { toast } from 'sonner';
import { suggestRegularizationType } from '@/services/gemini';
import { cn } from '@/lib/utils';

export const LeadList = () => {
  const { profile } = useAuth();
  const [leads, setLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // Create Lead State
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [interest, setInterest] = useState('');
  const [source, setSource] = useState('Site');
  const [isAdding, setIsAdding] = useState(false);

  const fetchLeads = async () => {
    if (!profile?.tenantId) return;
    setLoading(true);
    try {
      const q = query(
        collection(db, 'leads'),
        where('tenantId', '==', profile.tenantId)
      );
      const snapshot = await getDocs(q);
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setLeads(data);
    } catch (err) {
      toast.error("Erro ao carregar leads");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, [profile]);

  const handleAddLead = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.tenantId) return;
    try {
      // AI suggestion based on interest
      let aiSuggestion = "Análise pendente";
      if (interest.length > 10) {
        aiSuggestion = await suggestRegularizationType(interest);
      }

      await addDoc(collection(db, 'leads'), {
        tenantId: profile.tenantId,
        name,
        email,
        phone,
        interest,
        source,
        status: 'new',
        aiSuggestion,
        createdAt: new Date().toISOString()
      });
      toast.success("Lead capturado!");
      setIsAdding(false);
      setName('');
      setEmail('');
      setPhone('');
      setInterest('');
      fetchLeads();
    } catch (err) {
      toast.error("Erro ao salvar lead");
    }
  };

  const updateLeadStatus = async (id: string, status: string) => {
    try {
      await updateDoc(doc(db, 'leads', id), { status });
      toast.success(`Status atualizado: ${status}`);
      fetchLeads();
    } catch (err) {
        toast.error("Erro ao atualizar lead");
    }
  };

  const filteredLeads = leads.filter(l => 
    l.name?.toLowerCase().includes(search.toLowerCase()) ||
    l.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-700 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-3 mb-3">
             <Badge className="bg-amber-100 text-amber-700 border-none font-black text-[10px] uppercase tracking-[0.2em] px-3 py-1">
              Funil de Vendas
            </Badge>
            <div className="h-px w-8 bg-slate-200" />
            <Badge className="bg-emerald-100 text-emerald-700 border-none font-black text-[10px] uppercase tracking-[0.2em] px-3 py-1">
              CRM ImobiReq
            </Badge>
          </div>
          <h1 className="text-5xl font-black text-slate-900 tracking-tighter uppercase italic leading-none">
            Captura de <span className="text-blue-600">Leads</span>
          </h1>
          <p className="text-slate-400 font-bold uppercase tracking-widest text-[11px] mt-2 italic flex items-center gap-2">
            <TrendingUp size={14} className="text-blue-500" />
            Pipeline Ativo: <span className="text-slate-900">{leads.length} Oportunidades</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={18} />
            <Input 
              placeholder="Buscar potencial cliente..." 
              className="pl-12 w-full md:w-72 h-14 rounded-2xl border-slate-200 focus:ring-4 focus:ring-blue-500/5 font-bold uppercase tracking-tight text-xs bg-white shadow-sm"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <Button 
            onClick={() => setIsAdding(!isAdding)}
            className="h-14 px-8 rounded-2xl bg-slate-950 hover:bg-slate-900 text-white font-black uppercase tracking-widest text-[10px] shadow-xl shadow-slate-950/20 gap-2"
          >
            {isAdding ? <Filter size={16} /> : <UserPlus size={16} />}
            {isAdding ? "Fechar" : "Novo Lead"}
          </Button>
        </div>
      </div>

      {isAdding && (
        <Card className="p-8 border-none shadow-2xl rounded-[2.5rem] bg-white animate-in slide-in-from-top-4 duration-500">
          <form onSubmit={handleAddLead} className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Nome Completo</label>
              <Input required value={name} onChange={e => setName(e.target.value)} className="h-12 rounded-xl border-slate-200" placeholder="Ex: Maria Souza" />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">E-mail</label>
              <Input type="email" value={email} onChange={e => setEmail(e.target.value)} className="h-12 rounded-xl border-slate-200" placeholder="maria@email.com" />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">WhatsApp / Telefone</label>
              <Input value={phone} onChange={e => setPhone(e.target.value)} className="h-12 rounded-xl border-slate-200" placeholder="(11) 99999-9999" />
            </div>
            <div className="md:col-span-2 space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Qual a necessidade do interessado?</label>
              <Input required value={interest} onChange={e => setInterest(e.target.value)} className="h-12 rounded-xl border-slate-200 font-bold italic" placeholder="Descreva brevemente o problema com o imóvel..." />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Origem</label>
              <select 
                value={source} 
                onChange={e => setSource(e.target.value)}
                className="w-full h-12 rounded-xl border-slate-200 bg-white px-4 text-xs font-bold uppercase tracking-tight outline-none focus:ring-4 focus:ring-blue-500/5 border"
              >
                <option value="Site">Site Institucional</option>
                <option value="WhatsApp">WhatsApp Direto</option>
                <option value="Indicação">Indicação de Parceiro</option>
                <option value="Tráfego Pago">Google / Facebook Ads</option>
              </select>
            </div>
            <div className="md:col-span-3 flex justify-end">
              <Button type="submit" className="h-14 px-12 bg-blue-600 hover:bg-blue-700 rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-xl shadow-blue-600/20">
                Salvar no Pipeline
              </Button>
            </div>
          </form>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredLeads.map((lead) => (
          <Card key={lead.id} className="group overflow-hidden rounded-[2.5rem] border-none shadow-xl shadow-slate-200/40 bg-white hover:shadow-2xl transition-all duration-500 hover:-translate-y-2">
            <div className="p-8">
              <div className="flex justify-between items-start mb-6">
                <div className="w-12 h-12 rounded-2xl bg-slate-950 flex items-center justify-center text-white shrink-0 shadow-lg shadow-slate-950/20 group-hover:bg-blue-600 transition-colors">
                  <UserPlus size={24} />
                </div>
                <div className="flex flex-col items-end gap-2">
                   <Badge className={cn(
                     "font-black text-[8px] uppercase tracking-widest px-2 py-0.5 border-none",
                     lead.status === 'new' ? "bg-blue-100 text-blue-600" :
                     lead.status === 'contacted' ? "bg-amber-100 text-amber-600" :
                     lead.status === 'converted' ? "bg-emerald-100 text-emerald-600" : "bg-slate-100 text-slate-500"
                   )}>
                     {lead.status}
                   </Badge>
                   <span className="text-[9px] font-black uppercase text-slate-400 italic flex items-center gap-1">
                     <Globe size={10} /> {lead.source}
                   </span>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-black text-slate-950 uppercase italic leading-none truncate">{lead.name}</h3>
                  <div className="flex gap-4 mt-2">
                    <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1"><Mail size={12} /> {lead.email || 'N/A'}</span>
                    <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1"><Phone size={12} /> {lead.phone || 'N/A'}</span>
                  </div>
                </div>

                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <p className="text-[10px] font-black uppercase text-slate-400 mb-2 italic">Interesse Declarado</p>
                  <p className="text-xs font-bold text-slate-700 leading-relaxed italic line-clamp-2">"{lead.interest}"</p>
                </div>

                {lead.aiSuggestion && (
                  <div className="p-4 bg-blue-50/50 rounded-2xl border border-blue-100 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center text-white shrink-0">
                      <Sparkles size={16} />
                    </div>
                    <div>
                      <p className="text-[9px] font-black uppercase text-blue-600 tracking-widest leading-none mb-1">Diagnóstico IA</p>
                      <p className="text-[11px] font-black text-blue-800 uppercase italic tracking-tight">{lead.aiSuggestion}</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-between">
                <div className="flex gap-2">
                   <Button 
                     size="icon" 
                     variant="ghost" 
                     className="h-10 w-10 rounded-xl text-slate-300 hover:text-blue-600 transition-all hover:bg-blue-50"
                     onClick={() => updateLeadStatus(lead.id, 'contacted')}
                    >
                    <MessageSquare size={18} />
                   </Button>
                   <Button 
                    size="icon" 
                    variant="ghost" 
                    className="h-10 w-10 rounded-xl text-slate-300 hover:text-emerald-600 transition-all hover:bg-emerald-50"
                    onClick={() => updateLeadStatus(lead.id, 'converted')}
                   >
                    <CheckCircle2 size={18} />
                   </Button>
                </div>
                <Button className="h-10 px-4 bg-slate-950 text-white rounded-xl font-black uppercase tracking-widest text-[9px] gap-2 group/btn">
                  Criar Processo
                  <ArrowRight size={14} className="group-hover/btn:translate-x-1 transition-transform" />
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {loading && (
        <div className="p-20 text-center space-y-4">
          <div className="animate-spin w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full mx-auto" />
          <p className="text-xs font-black uppercase tracking-widest text-slate-400 animate-pulse">Sincronizando Funil de Vendas...</p>
        </div>
      )}
    </div>
  );
};
