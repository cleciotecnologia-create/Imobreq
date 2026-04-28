import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, addDoc, updateDoc, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/auth';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Label } from './ui/label';
import { Search, Plus, UserPlus, Mail, Phone, MapPin, Pencil, Loader2, Users } from 'lucide-react';
import { toast } from 'sonner';

export const ClientList = () => {
  const { profile } = useAuth();
  const [clients, setClients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // New Client State
  const [name, setName] = useState('');
  const [document, setDocument] = useState('');
  const [email, setEmail] = useState('');
  const [isOpen, setIsOpen] = useState(false);

  // Edit Client State
  const [editingClient, setEditingClient] = useState<any>(null);
  const [editName, setEditName] = useState('');
  const [editDocument, setEditDocument] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [isEditOpen, setIsEditOpen] = useState(false);

  const fetchClients = async () => {
    if (!profile?.tenantId) return;
    setLoading(true);
    try {
      const q = query(collection(db, 'clients'), where('tenantId', '==', profile.tenantId));
      const snapshot = await getDocs(q);
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setClients(data);
    } catch (err: any) {
      toast.error("Erro ao carregar clientes");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, [profile]);

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.tenantId) return;
    try {
      // Check for duplicate document in the same tenant
      const q = query(
        collection(db, 'clients'), 
        where('tenantId', '==', profile.tenantId),
        where('document', '==', document)
      );
      const snapshot = await getDocs(q);
      
      if (!snapshot.empty) {
        toast.error("Este CPF/CNPJ já está cadastrado para outro cliente.");
        return;
      }

      await addDoc(collection(db, 'clients'), {
        tenantId: profile.tenantId,
        name,
        document,
        email,
        createdAt: new Date().toISOString()
      });
      toast.success("Cliente cadastrado!");
      fetchClients();
      setName('');
      setDocument('');
      setEmail('');
      setIsOpen(false);
    } catch (err) {
      toast.error("Erro ao cadastrar cliente");
    }
  };

  const handleOpenEdit = (client: any) => {
    setEditingClient(client);
    setEditName(client.name);
    setEditDocument(client.document);
    setEditEmail(client.email || '');
    setIsEditOpen(true);
  };

  const handleUpdateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClient || !profile?.tenantId) return;
    try {
      // Check for duplicate document in the same tenant (excluding current client)
      const q = query(
        collection(db, 'clients'), 
        where('tenantId', '==', profile.tenantId),
        where('document', '==', editDocument)
      );
      const snapshot = await getDocs(q);
      
      const duplicateFound = snapshot.docs.some(doc => doc.id !== editingClient.id);
      if (duplicateFound) {
        toast.error("Este CPF/CNPJ já está cadastrado para outro cliente.");
        return;
      }

      const clientRef = doc(db, 'clients', editingClient.id);
      await updateDoc(clientRef, {
        name: editName,
        document: editDocument,
        email: editEmail,
        updatedAt: new Date().toISOString()
      });
      toast.success("Cliente atualizado!");
      fetchClients();
      setIsEditOpen(false);
      setEditingClient(null);
    } catch (err) {
      toast.error("Erro ao atualizar cliente");
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700 pb-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-1">
          <Badge className="bg-emerald-100 text-emerald-700 border-none font-black text-[10px] uppercase tracking-[0.2em] px-2 py-0.5 mb-2">
            Base de Requerentes
          </Badge>
          <div className="flex items-center gap-3">
             <div className="w-12 h-12 bg-emerald-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-emerald-600/20 rotate-3">
              <Users size={24} />
            </div>
            <h1 className="text-4xl font-black text-slate-950 tracking-tighter uppercase italic">
              Gestão de <span className="text-emerald-600">Clientes</span>
            </h1>
          </div>
        </div>
        
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger 
            render={
              <Button className="h-14 px-8 rounded-2xl bg-slate-950 hover:bg-slate-900 text-white font-black uppercase tracking-widest text-[10px] shadow-xl shadow-slate-900/10">
                <UserPlus className="mr-2" size={16} />
                Novo Cliente
              </Button>
            }
          />
          <DialogContent className="max-w-md rounded-[2.5rem] p-0 overflow-hidden border-none shadow-2xl">
            <div className="bg-emerald-600 p-8 text-white">
              <Badge className="bg-white/20 text-white border-none font-black text-[10px] uppercase tracking-widest px-2 py-0.5 mb-2">
                Onboarding
              </Badge>
              <h2 className="text-3xl font-black italic uppercase tracking-tighter leading-none">Cadastrar Requerente</h2>
              <p className="text-emerald-50 text-xs font-bold uppercase tracking-widest mt-2 italic opacity-70">
                Inicie o relacionamento oficial com este cliente
              </p>
            </div>
            <form onSubmit={handleCreateClient} className="p-8 space-y-6">
              <div className="space-y-1">
                <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Nome Completo / Razão Social</Label>
                <Input required value={name} onChange={e => setName(e.target.value)} className="h-12 rounded-xl border-slate-200 font-bold focus:ring-emerald-500/10" placeholder="Ex: João da Silva" />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">CPF / CNPJ</Label>
                  <Input required value={document} onChange={e => setDocument(e.target.value)} className="h-12 rounded-xl border-slate-200 font-bold focus:ring-emerald-500/10" placeholder="000.000.000-00" />
                </div>
                <div className="space-y-1">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">E-mail</Label>
                  <Input type="email" value={email} onChange={e => setEmail(e.target.value)} className="h-12 rounded-xl border-slate-200 font-bold focus:ring-emerald-500/10" placeholder="joao@email.com" />
                </div>
              </div>
              <Button type="submit" className="w-full h-14 bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase tracking-widest text-[10px] rounded-2xl shadow-xl shadow-emerald-600/20">Finalizar Cadastro</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="rounded-[2.5rem] border-slate-100 shadow-2xl shadow-slate-200/50 overflow-hidden bg-white/50 backdrop-blur-sm">
        <div className="p-6 border-b border-slate-100">
          <div className="relative group max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-500 transition-colors" size={18} />
            <Input 
              placeholder="Localizar cliente por nome ou ID..." 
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
                <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 py-6 pl-8">Stakeholder / Requerente</TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400">Identificação Fiscal</TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400">Canal de Contato</TableHead>
                <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400">Timeline Cadastro</TableHead>
                <TableHead className="w-[80px] pr-8"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-40 text-center">
                    <Loader2 className="animate-spin text-emerald-600 mx-auto" size={32} />
                  </TableCell>
                </TableRow>
              ) : clients.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-40 text-center text-slate-400 italic uppercase tracking-widest font-black text-[10px]">
                    Nenhum registro de cliente na base operacional.
                  </TableCell>
                </TableRow>
              ) : clients.filter(c => !search || c.name.toLowerCase().includes(search.toLowerCase()) || c.document.includes(search)).map((client) => (
                <TableRow key={client.id} className="group hover:bg-slate-50 transition-all border-slate-50">
                  <TableCell className="pl-8 py-5">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-600 font-black text-xs group-hover:scale-110 transition-transform">
                        {client.name.charAt(0).toUpperCase()}
                      </div>
                      <span className="font-black text-slate-900 uppercase italic tracking-tighter group-hover:text-emerald-600 transition-colors">
                        {client.name}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs font-mono font-bold text-slate-500 bg-slate-100 px-2 py-1 rounded-lg">
                      {client.document}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2 text-slate-600 font-bold text-[10px] uppercase tracking-tight">
                        <Mail size={12} className="text-emerald-500" />
                        {client.email || 'N/A'}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      {new Date(client.createdAt).toLocaleDateString('pt-BR')}
                    </span>
                  </TableCell>
                  <TableCell className="pr-8">
                    <div className="flex justify-end xl:opacity-0 group-hover:opacity-100 transition-opacity gap-2">
                       <Button 
                         size="icon" 
                         variant="ghost" 
                         className="h-9 w-9 rounded-xl text-slate-300 hover:text-emerald-600 transition-all"
                         onClick={() => handleOpenEdit(client)}
                       >
                        <Pencil size={18} />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-9 w-9 rounded-xl text-slate-300 hover:text-emerald-600 transition-all">
                        <Mail size={18} />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-md rounded-[2.5rem] p-0 overflow-hidden border-none shadow-2xl">
          <div className="bg-slate-900 p-8 text-white">
            <Badge className="bg-white/20 text-white border-none font-black text-[10px] uppercase tracking-widest px-2 py-0.5 mb-2">
              Edição de Registro
            </Badge>
            <h2 className="text-3xl font-black italic uppercase tracking-tighter leading-none">Editar Cliente</h2>
            <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-2 italic opacity-70">
              Mantenha os dados do requerente atualizados
            </p>
          </div>
          <form onSubmit={handleUpdateClient} className="p-8 space-y-6">
            <div className="space-y-1">
              <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Nome Completo / Razão Social</Label>
              <Input 
                required 
                value={editName} 
                onChange={e => setEditName(e.target.value)} 
                className="h-12 rounded-xl border-slate-200 font-bold focus:ring-emerald-500/10" 
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">CPF / CNPJ</Label>
                <Input 
                  required 
                  value={editDocument} 
                  onChange={e => setEditDocument(e.target.value)} 
                  className="h-12 rounded-xl border-slate-200 font-bold focus:ring-emerald-500/10" 
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">E-mail</Label>
                <Input 
                  type="email" 
                  value={editEmail} 
                  onChange={e => setEditEmail(e.target.value)} 
                  className="h-12 rounded-xl border-slate-200 font-bold focus:ring-emerald-500/10" 
                />
              </div>
            </div>
            <div className="flex gap-3">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setIsEditOpen(false)}
                className="flex-1 h-14 rounded-2xl font-black uppercase tracking-widest text-[10px]"
              >
                Cancelar
              </Button>
              <Button 
                type="submit" 
                className="flex-[2] h-14 bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase tracking-widest text-[10px] rounded-2xl shadow-xl shadow-emerald-600/20"
              >
                Salvar Alterações
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
