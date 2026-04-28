import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, addDoc, serverTimestamp, doc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '@/lib/firebase';
import { useAuth } from '@/lib/auth';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { ScrollArea } from './ui/scroll-area';
import { Badge } from './ui/badge';
import { 
  FileText, 
  Upload, 
  File, 
  Search, 
  Sparkles, 
  CheckCircle2, 
  Loader2, 
  ExternalLink,
  BrainCircuit,
  Eye,
  PenTool,
  Clock as ClockIcon
} from 'lucide-react';
import { toast } from 'sonner';
import { analyzeDocument } from '@/services/gemini';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface Document {
  id: string;
  name: string;
  url: string;
  type: string;
  uploadedAt: any;
  aiAnalysis?: string;
  status?: string;
  signatureStatus?: 'none' | 'pending' | 'signed';
  signatureRequestedAt?: string;
}

export const DocumentManager = ({ processId }: { processId: string }) => {
  const { profile } = useAuth();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [requestingSignId, setRequestingSignId] = useState<string | null>(null);

  const fetchDocuments = async () => {
    if (!processId) return;
    setLoading(true);
    try {
      const q = query(
        collection(db, 'documents'), 
        where('processId', '==', processId)
      );
      const snapshot = await getDocs(q);
      setDocuments(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Document)));
    } catch (err) {
      toast.error("Erro ao carregar documentos");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, [processId]);

  const handleRequestSignature = async (docId: string) => {
    setRequestingSignId(docId);
    try {
      await updateDoc(doc(db, 'documents', docId), {
        signatureStatus: 'pending',
        signatureRequestedAt: new Date().toISOString()
      });
      toast.success("Solicitação de assinatura enviada!");
      fetchDocuments();
    } catch (err) {
      toast.error("Erro ao solicitar assinatura");
    } finally {
      setRequestingSignId(null);
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64String = reader.result?.toString().split(',')[1];
        if (base64String) resolve(base64String);
        else reject(new Error("Falha ao converter arquivo"));
      };
      reader.onerror = error => reject(error);
    });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile?.tenantId) return;

    setUploading(true);
    try {
      const base64 = await fileToBase64(file);
      const storageRef = ref(storage, `tenants/${profile.tenantId}/processes/${processId}/${Date.now()}_${file.name}`);
      const uploadResult = await uploadBytes(storageRef, file);
      const url = await getDownloadURL(uploadResult.ref);

      const docRef = await addDoc(collection(db, 'documents'), {
        tenantId: profile.tenantId,
        processId,
        name: file.name,
        type: file.type,
        url,
        uploadedAt: new Date().toISOString(),
        status: 'pendente'
      });

      // Update process updatedAt
      await updateDoc(doc(db, 'processes', processId), {
        updatedAt: new Date().toISOString()
      });

      toast.success("Documento enviado com sucesso!");
      fetchDocuments();
      
      // Auto-analyze with real content
      handleAnalyze(docRef.id, url, file.name, base64, file.type);
    } catch (err) {
      toast.error("Erro no upload do arquivo");
    } finally {
      setUploading(false);
    }
  };

  const handleAnalyze = async (docId: string, url: string, name: string, base64?: string, mimeType?: string) => {
    setAnalyzingId(docId);
    try {
      const analysis = await analyzeDocument(name, base64, mimeType);
      await updateDoc(doc(db, 'documents', docId), {
        aiAnalysis: analysis,
        status: 'analisado'
      });
      fetchDocuments();
      toast.success("Análise de IA concluída!");
    } catch (err) {
      toast.error("Erro na análise de IA");
    } finally {
      setAnalyzingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">Repositório de Documentos</h3>
        <label className="cursor-pointer">
          <input type="file" className="hidden" onChange={handleFileUpload} disabled={uploading} />
          <Button 
            variant="outline" 
            size="sm" 
            className="h-8 gap-2 font-bold text-xs" 
            disabled={uploading}
          >
            {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
            {uploading ? 'Enviando...' : 'Carregar Arquivo'}
          </Button>
        </label>
      </div>

      <div className="bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden">
        {loading ? (
          <div className="p-12 flex flex-col items-center gap-2 text-slate-400 italic text-sm">
            <Loader2 size={24} className="animate-spin" />
            Buscando arquivos...
          </div>
        ) : documents.length === 0 ? (
          <div className="p-12 flex flex-col items-center gap-3 text-slate-400 text-center">
            <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center border border-slate-100 shadow-sm">
              <File size={24} />
            </div>
            <p className="text-sm font-medium">Nenhum documento anexado ainda.</p>
            <p className="text-[10px] uppercase tracking-widest leading-relaxed max-w-[200px]">
              Envie matrículas, contratos ou certidões para análise.
            </p>
          </div>
        ) : (
          <ScrollArea className="h-[400px]">
            <div className="divide-y divide-slate-100">
              {documents.map((doc) => (
                <div key={doc.id} className="p-4 bg-white hover:bg-slate-50 transition-colors space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                        <FileText size={18} />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900 truncate max-w-[200px]">{doc.name}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <p className="text-[10px] text-slate-400 font-medium">{format(new Date(doc.uploadedAt), "dd MMM, yyyy HH:mm", { locale: ptBR })}</p>
                          {doc.signatureStatus === 'pending' && (
                            <Badge className="bg-amber-100 text-amber-600 border-none text-[8px] h-4 font-black uppercase tracking-widest px-1.5 flex items-center gap-1">
                              <Loader2 size={8} className="animate-spin" />
                              Assinatura Pendente
                            </Badge>
                          )}
                          {doc.signatureStatus === 'signed' && (
                            <Badge className="bg-emerald-100 text-emerald-600 border-none text-[8px] h-4 font-black uppercase tracking-widest px-1.5 flex items-center gap-1">
                              <CheckCircle2 size={8} />
                              Assinado
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button 
                        nativeButton={false}
                        variant="ghost" 
                        size="icon-sm" 
                        className="text-slate-400 hover:text-blue-600 h-8 w-8"
                        render={
                          <a href={doc.url} target="_blank" rel="noopener noreferrer">
                            <Eye size={16} />
                          </a>
                        }
                      />
                      {!doc.signatureStatus || doc.signatureStatus === 'none' ? (
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="h-8 gap-2 font-bold text-xs text-slate-500 hover:text-emerald-600 hover:bg-emerald-50"
                          onClick={() => handleRequestSignature(doc.id)}
                          disabled={requestingSignId === doc.id}
                        >
                          {requestingSignId === doc.id ? <Loader2 size={14} className="animate-spin" /> : <PenTool size={16} />}
                          Assinar
                        </Button>
                      ) : null}
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="h-8 gap-2 font-bold text-xs text-blue-600 hover:bg-blue-50"
                        onClick={() => handleAnalyze(doc.id, doc.url, doc.name)}
                        disabled={analyzingId === doc.id}
                      >
                        {analyzingId === doc.id ? <Loader2 size={14} className="animate-spin" /> : <BrainCircuit size={16} />}
                        IA
                      </Button>
                    </div>
                  </div>

                  {doc.aiAnalysis && (
                    <div className="bg-blue-50/50 border border-blue-100/50 rounded-xl p-3 animate-in fade-in zoom-in-95">
                      <div className="flex items-center gap-2 text-[10px] font-black text-blue-700 uppercase tracking-widest mb-1">
                        <Sparkles size={12} />
                        Insights do ImobiReq IA
                      </div>
                      <p className="text-xs text-blue-600 leading-relaxed italic">{doc.aiAnalysis}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </div>

      <div className="p-4 bg-slate-900 rounded-2xl text-white">
        <div className="flex items-center gap-2 mb-2 text-blue-400 font-bold text-xs uppercase tracking-widest">
          <Sparkles size={14} />
          Automação Ativa
        </div>
        <p className="text-[11px] text-slate-400 leading-relaxed">
          Nossa IA analisa metadados de arquivos para identificar divergências em áreas, proprietários e ônus reais automaticamente.
        </p>
      </div>
    </div>
  );
};
