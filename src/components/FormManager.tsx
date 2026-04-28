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
  FileStack, 
  FileText, 
  ClipboardList, 
  Upload, 
  Trash2, 
  MoreVertical,
  Download,
  Eye,
  Loader2,
  CheckCircle,
  X,
  PlusCircle
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export const FormManager = () => {
  const { profile } = useAuth();
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('todos');

  // New Template State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createType, setCreateType] = useState<'upload' | 'checklist'>('upload');
  const [newTemplate, setNewTemplate] = useState({
    title: '',
    category: 'Formulário',
    description: '',
    steps: [] as string[]
  });
  const [newStep, setNewStep] = useState('');

  const fetchTemplates = async () => {
    if (!profile?.tenantId) return;
    try {
      const q = query(
        collection(db, 'formTemplates'),
        where('tenantId', '==', profile.tenantId)
      );
      const snap = await getDocs(q);
      const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setTemplates(data.sort((a: any, b: any) => 
        new Date(b.createdAt?.toDate?.() || b.createdAt).getTime() - 
        new Date(a.createdAt?.toDate?.() || a.createdAt).getTime()
      ));
    } catch (err) {
      console.error(err);
      toast.error("Erro ao carregar modelos");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, [profile]);

  const handleAddStep = () => {
    if (!newStep.trim()) return;
    setNewTemplate(prev => ({
      ...prev,
      steps: [...prev.steps, newStep.trim()]
    }));
    setNewStep('');
  };

  const handleRemoveStep = (index: number) => {
    setNewTemplate(prev => ({
      ...prev,
      steps: prev.steps.filter((_, i) => i !== index)
    }));
  };

  const handleCreateTemplate = async () => {
    if (!newTemplate.title) {
      toast.error("Título é obrigatório");
      return;
    }

    try {
      await addDoc(collection(db, 'formTemplates'), {
        ...newTemplate,
        tenantId: profile.tenantId,
        category: createType === 'checklist' ? 'Checklist' : newTemplate.category,
        steps: createType === 'checklist' ? newTemplate.steps : [],
        type: createType,
        createdAt: serverTimestamp()
      });
      
      toast.success("Modelo registrado com sucesso!");
      setIsCreateOpen(false);
      setNewTemplate({
        title: '',
        category: 'Formulário',
        description: '',
        steps: []
      });
      fetchTemplates();
    } catch (err) {
      toast.error("Erro ao criar modelo");
    }
  };

  const handleDeleteTemplate = async (id: string) => {
    if (!confirm("Tem certeza que deseja remover este modelo?")) return;
    try {
      await deleteDoc(doc(db, 'formTemplates', id));
      toast.success("Modelo removido");
      fetchTemplates();
    } catch (err) {
      toast.error("Erro ao remover");
    }
  };

  const filteredTemplates = templates.filter(t => {
    const matchesSearch = t.title.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = filterCategory === 'todos' || t.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <Badge className="bg-amber-100 text-amber-700 border-none font-black text-[10px] uppercase tracking-widest px-2 py-0.5 mb-2">
            Biblioteca Técnica
          </Badge>
          <h1 className="text-4xl font-black text-slate-900 tracking-tighter uppercase italic">
            Formulários & <span className="text-amber-600">Checklists</span>
          </h1>
        </div>

        <div className="flex gap-2">
          <Button 
            onClick={() => { setCreateType('upload'); setIsCreateOpen(true); }}
            className="bg-slate-900 hover:bg-slate-800 text-white font-black uppercase tracking-widest text-[10px] h-12 px-6 rounded-2xl shadow-xl shadow-slate-900/10"
          >
            <Upload className="mr-2" size={16} />
            Subir Arquivo
          </Button>
          <Button 
            onClick={() => { setCreateType('checklist'); setIsCreateOpen(true); }}
            className="bg-amber-600 hover:bg-amber-700 text-white font-black uppercase tracking-widest text-[10px] h-12 px-6 rounded-2xl shadow-xl shadow-amber-600/20"
          >
            <Plus className="mr-2" size={16} />
            Criar Checklist
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="rounded-3xl border-slate-100 bg-white/50 backdrop-blur-sm p-6 shadow-xl shadow-slate-200/50">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-amber-100 text-amber-600 rounded-xl">
              <FileStack size={18} />
            </div>
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Total</span>
          </div>
          <p className="text-3xl font-black text-slate-900 tracking-tighter">{templates.length}</p>
        </Card>
        <Card className="rounded-3xl border-slate-100 bg-white/50 backdrop-blur-sm p-6 shadow-xl shadow-slate-200/50">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-blue-100 text-blue-600 rounded-xl">
              <ClipboardList size={18} />
            </div>
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Checklists</span>
          </div>
          <p className="text-3xl font-black text-slate-900 tracking-tighter">
            {templates.filter(t => t.category === 'Checklist').length}
          </p>
        </Card>
        <Card className="rounded-3xl border-slate-100 bg-white/50 backdrop-blur-sm p-6 shadow-xl shadow-slate-200/50">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-emerald-100 text-emerald-600 rounded-xl">
              <FileText size={18} />
            </div>
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Minutas</span>
          </div>
          <p className="text-3xl font-black text-slate-900 tracking-tighter">
            {templates.filter(t => t.category === 'Minuta').length}
          </p>
        </Card>
        <Card className="rounded-3xl border-slate-100 bg-white shadow-xl shadow-slate-200/50 p-4 flex flex-col justify-center">
          <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 ml-1">Filtrar por Categoria</Label>
          <select 
            className="w-full h-10 px-4 rounded-xl border border-slate-100 bg-slate-50 text-xs font-bold uppercase tracking-tight outline-none focus:ring-4 focus:ring-amber-500/10"
            value={filterCategory}
            onChange={e => setFilterCategory(e.target.value)}
          >
            <option value="todos">Todos Modelos</option>
            <option value="Checklist">Checklists</option>
            <option value="Formulário">Formulários</option>
            <option value="Minuta">Minutas</option>
          </select>
        </Card>
      </div>

      <Card className="rounded-3xl border-slate-100 shadow-xl shadow-slate-200/50 overflow-hidden bg-white/50 backdrop-blur-sm">
        <CardContent className="p-0">
          <div className="p-6 border-b border-slate-100 flex items-center">
            <div className="relative flex-1 group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-amber-500 transition-colors" size={18} />
              <Input 
                placeholder="Buscar por título do formulário ou checklist..."
                className="pl-12 h-12 rounded-2xl border-slate-200 bg-slate-50/50 focus:bg-white transition-all shadow-none font-medium"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent border-slate-50">
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 py-6 pl-8">Modelo / Título</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400">Categoria</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400">Tipo</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400">Data Criação</TableHead>
                  <TableHead className="w-[100px] text-right pr-8"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-40 text-center">
                      <Loader2 className="animate-spin text-amber-600 mx-auto" size={32} />
                    </TableCell>
                  </TableRow>
                ) : filteredTemplates.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-40 text-center text-slate-400 italic font-medium">
                      Nenhum modelo encontrado.
                    </TableCell>
                  </TableRow>
                ) : filteredTemplates.map((item) => (
                  <TableRow key={item.id} className="group hover:bg-slate-50/50 transition-colors border-slate-50">
                    <TableCell className="pl-8">
                      <div className="flex items-center gap-4">
                        <div className={cn(
                          "w-10 h-10 rounded-xl flex items-center justify-center",
                          item.type === 'checklist' ? "bg-amber-100 text-amber-600 transition-transform group-hover:scale-110" : "bg-blue-100 text-blue-600 transition-transform group-hover:scale-110"
                        )}>
                          {item.type === 'checklist' ? <ClipboardList size={20} /> : <FileText size={20} />}
                        </div>
                        <div className="flex flex-col">
                          <span className="font-black text-slate-900 uppercase italic tracking-tighter group-hover:text-amber-600 transition-colors">{item.title}</span>
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest truncate max-w-[200px]">
                            {item.description || 'Sem descrição'}
                          </span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-[10px] font-bold border-slate-200 text-slate-500 uppercase tracking-tighter italic">
                        {item.category}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs font-bold text-slate-600 uppercase tracking-tight">
                        {item.type === 'checklist' ? `${item.steps?.length || 0} Itens` : 'PDF / DOC'}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs font-medium text-slate-400">
                        {item.createdAt ? format(new Date(item.createdAt?.toDate?.() || item.createdAt), "dd MMM, yyyy", { locale: ptBR }) : '-'}
                      </span>
                    </TableCell>
                    <TableCell className="text-right pr-8">
                      <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg hover:bg-white shadow-sm border border-transparent hover:border-slate-100">
                          {item.type === 'checklist' ? <Eye size={14} className="text-slate-400" /> : <Download size={14} className="text-slate-400" />}
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 rounded-lg hover:bg-red-50 text-red-500 shadow-sm border border-transparent hover:border-red-100"
                          onClick={() => handleDeleteTemplate(item.id)}
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-2xl rounded-3xl border-slate-100 p-0 overflow-hidden shadow-2xl">
          <div className="flex flex-col">
            <div className={cn(
              "p-8 text-white flex justify-between items-start",
              createType === 'checklist' ? "bg-amber-600" : "bg-slate-900"
            )}>
              <div>
                <Badge className="bg-white/20 text-white border-none font-black text-[10px] uppercase tracking-widest px-2 py-0.5 mb-2">
                  Biblioteca ImobiReq
                </Badge>
                <h2 className="text-3xl font-black italic uppercase tracking-tighter">
                  Novo <span className="text-white/80">{createType === 'checklist' ? 'Checklist' : 'Modelo'}</span>
                </h2>
                <p className="text-white/60 text-xs font-bold uppercase tracking-widest mt-2 italic">
                  Defina o padrão técnico de atendimento do seu escritório
                </p>
              </div>
              <div className="p-3 bg-white/10 rounded-2xl border border-white/10 backdrop-blur-sm">
                {createType === 'checklist' ? <ClipboardList size={32} /> : <Upload size={32} />}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto max-h-[calc(85vh-160px)] p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label className="font-bold text-[10px] uppercase tracking-widest text-slate-500">Título do Modelo</Label>
                  <Input 
                    placeholder="Ex: Documentação Usucapião" 
                    value={newTemplate.title}
                    onChange={e => setNewTemplate({...newTemplate, title: e.target.value})}
                    className="h-12 rounded-xl border-slate-200 focus:ring-4 focus:ring-amber-500/10 font-bold"
                  />
                </div>
                {createType === 'upload' && (
                  <div className="space-y-2">
                    <Label className="font-bold text-[10px] uppercase tracking-widest text-slate-500">Categoria</Label>
                    <select 
                      className="w-full h-12 px-4 rounded-xl border border-slate-200 bg-white font-bold outline-none focus:ring-4 focus:ring-blue-500/10"
                      value={newTemplate.category}
                      onChange={e => setNewTemplate({...newTemplate, category: e.target.value})}
                    >
                      <option>Formulário</option>
                      <option>Minuta</option>
                      <option>Outros</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label className="font-bold text-[10px] uppercase tracking-widest text-slate-500">Descrição / Instruções</Label>
                <textarea 
                  className="w-full p-4 rounded-xl border border-slate-200 bg-slate-50 font-medium min-h-[80px] focus:bg-white focus:ring-4 focus:ring-amber-500/10 outline-none transition-all"
                  placeholder="Instruções para a equipe sobre como usar este modelo..."
                  value={newTemplate.description}
                  onChange={e => setNewTemplate({...newTemplate, description: e.target.value})}
                />
              </div>

              {createType === 'checklist' ? (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label className="font-bold text-[10px] uppercase tracking-widest text-slate-500">Adicionar Passo / Item</Label>
                    <div className="flex gap-2">
                      <Input 
                        placeholder="Ex: Certidão de Ônus Reais" 
                        value={newStep}
                        onChange={e => setNewStep(e.target.value)}
                        onKeyPress={e => e.key === 'Enter' && handleAddStep()}
                        className="h-12 rounded-xl border-slate-200 font-bold"
                      />
                      <Button onClick={handleAddStep} className="h-12 w-12 rounded-xl bg-amber-600 hover:bg-amber-700 text-white shadow-lg shadow-amber-600/20 shrink-0">
                        <PlusCircle size={24} />
                      </Button>
                    </div>
                  </div>

                  <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 min-h-[150px]">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Itens do Checklist</h4>
                      <Badge className="bg-amber-100 text-amber-700 border-none font-bold text-[10px]">{newTemplate.steps.length} Itens</Badge>
                    </div>
                    <div className="space-y-2">
                      {newTemplate.steps.length === 0 ? (
                        <p className="text-center text-slate-400 text-xs italic py-4">Nenhum item adicionado ainda.</p>
                      ) : (
                        newTemplate.steps.map((step, idx) => (
                          <div key={idx} className="flex items-center gap-3 bg-white p-3 rounded-xl border border-slate-100 shadow-sm group">
                            <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center text-[10px] font-black shrink-0">
                              {idx + 1}
                            </span>
                            <span className="flex-1 text-sm font-bold text-slate-700 uppercase tracking-tight italic">{step}</span>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 text-slate-300 hover:text-red-500 shrink-0"
                              onClick={() => handleRemoveStep(idx)}
                            >
                              <X size={14} />
                            </Button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="border-2 border-dashed border-slate-200 rounded-3xl p-10 flex flex-col items-center justify-center bg-slate-50 hover:bg-white hover:border-amber-400 transition-all cursor-pointer group">
                    <div className="w-16 h-16 rounded-2xl bg-white shadow-xl flex items-center justify-center text-slate-400 group-hover:text-amber-500 group-hover:scale-110 transition-all mb-4">
                      <Upload size={32} />
                    </div>
                    <p className="font-black text-slate-900 uppercase italic tracking-tighter">Arraste ou Clique</p>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Para selecionar o PDF ou Modelo (Máx 10MB)</p>
                  </div>
                </div>
              )}

              <Button 
                onClick={handleCreateTemplate}
                className={cn(
                  "w-full h-14 text-white font-black uppercase tracking-widest text-xs rounded-2xl shadow-xl transition-all sticky bottom-0",
                  createType === 'checklist' ? "bg-amber-600 hover:bg-amber-700 shadow-amber-600/20" : "bg-slate-900 hover:bg-slate-800 shadow-slate-900/20"
                )}
              >
                Salvar Modelo Técnico
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
