import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, doc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/auth';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
import { 
  FileText, 
  Search, 
  Sparkles, 
  CheckCircle2, 
  Loader2, 
  Eye,
  BrainCircuit,
  Filter,
  FileSearch
} from 'lucide-react';
import { toast } from 'sonner';
import { analyzeDocument } from '@/services/gemini';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';

export const GlobalDocumentManager = () => {
  const { profile } = useAuth();
  const [documents, setDocuments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);

  const fetchDocuments = async () => {
    if (!profile?.tenantId) return;
    setLoading(true);
    try {
      const q = query(
        collection(db, 'documents'),
        where('tenantId', '==', profile.tenantId)
      );
      const snapshot = await getDocs(q);
      setDocuments(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (err) {
      toast.error("Erro ao carregar repositório de documentos");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, [profile]);

  const handleAnalyze = async (docId: string, url: string, name: string) => {
    setAnalyzingId(docId);
    try {
      // In global view we might not have the base64 handy if it wasn't just uploaded,
      // but we can at least trigger the AI analysis with the name and basic info.
      const analysis = await analyzeDocument(name);
      await updateDoc(doc(db, 'documents', docId), {
        aiAnalysis: analysis,
        status: 'analisado'
      });
      fetchDocuments();
      toast.success("Análise de IA atualizada!");
    } catch (err) {
      toast.error("Erro na análise de IA");
    } finally {
      setAnalyzingId(null);
    }
  };

  const filteredDocs = documents.filter(d => 
    d.name?.toLowerCase().includes(search.toLowerCase()) ||
    d.type?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-8 space-y-8 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-3 mb-3">
             <Badge className="bg-blue-100 text-blue-700 border-none font-black text-[10px] uppercase tracking-[0.2em] px-3 py-1">
              DocVault AI
            </Badge>
            <div className="h-px w-8 bg-slate-200" />
            <Badge className="bg-slate-100 text-slate-500 border-none font-black text-[10px] uppercase tracking-[0.2em] px-3 py-1">
              Inteligência Documental
            </Badge>
          </div>
          <h1 className="text-5xl font-black text-slate-900 tracking-tighter uppercase italic leading-none">
            Gestão de <span className="text-blue-600">Documentos</span>
          </h1>
          <p className="text-slate-400 font-bold uppercase tracking-widest text-[11px] mt-2 italic flex items-center gap-2">
            <FileSearch size={14} className="text-blue-500" />
            Total de Arquivos: <span className="text-slate-900">{documents.length}</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors" size={18} />
            <Input 
              placeholder="Buscar em todos os arquivos..." 
              className="pl-12 w-full md:w-80 h-14 rounded-2xl border-slate-200 focus:ring-4 focus:ring-blue-500/5 font-bold uppercase tracking-tight text-xs bg-white shadow-sm"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <Button className="h-14 w-14 rounded-2xl bg-slate-100 text-slate-600 border border-slate-200 p-0 hover:bg-slate-200 transition-all">
            <Filter size={20} />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {loading ? (
          <div className="p-20 text-center space-y-4">
            <div className="animate-spin w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full mx-auto" />
            <p className="text-xs font-black uppercase tracking-widest text-slate-400 animate-pulse">Acessando Repositório Imobiliário...</p>
          </div>
        ) : filteredDocs.length === 0 ? (
          <div className="p-20 text-center bg-slate-50 rounded-[3rem] border border-dashed border-slate-200">
            <p className="text-sm font-black uppercase italic text-slate-300">Nenhum documento encontrado no repositório global.</p>
          </div>
        ) : (
          <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-2xl shadow-slate-200/50 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Documento</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Tipo</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Data de Upload</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Análise IA</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 text-sm">
                  {filteredDocs.map((doc) => (
                    <tr key={doc.id} className="group hover:bg-blue-50/30 transition-colors">
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shadow-sm group-hover:bg-blue-600 group-hover:text-white transition-all">
                            <FileText size={20} />
                          </div>
                          <div>
                            <p className="font-black text-slate-900 uppercase italic tracking-tight">{doc.name}</p>
                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                              ID: {doc.id.slice(0, 8)}...
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <Badge className="bg-slate-100 text-slate-600 border-none font-black text-[9px] uppercase tracking-widest px-2 py-0.5">
                          {doc.type?.split('/')[1] || 'DOC'}
                        </Badge>
                      </td>
                      <td className="px-8 py-5">
                        <p className="text-[10px] font-black text-slate-950 uppercase tracking-tight">
                          {format(new Date(doc.uploadedAt), "dd/MM/yyyy", { locale: ptBR })}
                        </p>
                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                          {format(new Date(doc.uploadedAt), "HH:mm'h'", { locale: ptBR })}
                        </p>
                      </td>
                      <td className="px-8 py-5 max-w-xs">
                        {doc.aiAnalysis ? (
                          <div className="flex items-start gap-2">
                             <div className="w-5 h-5 rounded-md bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                               <CheckCircle2 size={12} />
                             </div>
                             <p className="text-[11px] text-slate-500 italic leading-snug line-clamp-2">{doc.aiAnalysis}</p>
                          </div>
                        ) : (
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-8 gap-2 font-black text-[9px] uppercase tracking-widest text-blue-600 hover:bg-blue-50"
                            onClick={() => handleAnalyze(doc.id, doc.url, doc.name)}
                            disabled={analyzingId === doc.id}
                          >
                            {analyzingId === doc.id ? <Loader2 size={12} className="animate-spin" /> : <BrainCircuit size={14} />}
                            Analisar com IA
                          </Button>
                        )}
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-2">
                           <a href={doc.url} target="_blank" rel="noopener noreferrer">
                              <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl text-slate-400 hover:text-blue-600 hover:bg-white shadow-sm border border-transparent hover:border-slate-200">
                                <Eye size={18} />
                              </Button>
                           </a>
                           <Button 
                             variant="ghost" 
                             size="icon" 
                             className="h-9 w-9 rounded-xl text-slate-400 hover:text-blue-600 hover:bg-white shadow-sm border border-transparent hover:border-slate-200"
                             onClick={() => handleAnalyze(doc.id, doc.url, doc.name)}
                             disabled={analyzingId === doc.id}
                           >
                            <BrainCircuit size={18} className={analyzingId === doc.id ? "animate-spin" : ""} />
                           </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <div className="p-10 rounded-[3rem] bg-slate-950 text-white flex flex-col md:flex-row items-center justify-between gap-8 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-64 h-64 bg-blue-600/10 blur-[80px] -translate-x-1/2 -translate-y-1/2" />
        <div className="relative z-10 flex items-center gap-6">
          <div className="w-16 h-16 rounded-[1.5rem] bg-blue-600 flex items-center justify-center shadow-2xl shadow-blue-600/30">
            <Sparkles size={32} />
          </div>
          <div>
            <h3 className="text-2xl font-black italic uppercase tracking-tighter">Motor de Validação IA</h3>
            <p className="text-[11px] font-black text-slate-500 uppercase tracking-[0.2em] italic">Segurança jurídica em escala</p>
          </div>
        </div>
        <div className="relative z-10 max-w-sm text-right">
          <p className="text-xs text-slate-400 font-bold leading-relaxed italic">
            "Nosso sistema processa matrículas e certidões em segundos, detectando gravames e inconsistências que levariam horas para um humano identificar."
          </p>
          <div className="mt-4 flex items-center justify-end gap-2">
            <div className="h-1 w-8 bg-blue-600 rounded-full" />
            <span className="text-[8px] font-black uppercase tracking-widest text-slate-500">ImobiReq Core Intelligence</span>
          </div>
        </div>
      </div>
    </div>
  );
};
