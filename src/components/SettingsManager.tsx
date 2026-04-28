
import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, doc, updateDoc, orderBy, limit, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuth } from '@/lib/auth';
import { Button } from './ui/button';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { 
  Settings, 
  Users, 
  ShieldCheck, 
  History, 
  Building2, 
  Mail, 
  Globe, 
  Lock,
  UserPlus,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Clock,
  Fingerprint,
  FileKey,
  ShieldAlert,
  Download
} from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { logAuditAction, AuditSeverity } from '@/services/loggingService';

export const SettingsManager = () => {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [tenantInfo, setTenantInfo] = useState<any>(null);

  const fetchSettingsData = async () => {
    if (!profile?.tenantId) return;
    setLoading(true);
    try {
      // 1. Fetch Tenant Info
      try {
        const tDoc = await getDoc(doc(db, 'tenants', profile.tenantId));
        if (tDoc.exists()) {
          setTenantInfo({ id: tDoc.id, ...tDoc.data() });
        } else {
          // Alternative if id is a field
          const tSnap = await getDocs(query(collection(db, 'tenants'), where('id', '==', profile.tenantId)));
          if (!tSnap.empty) setTenantInfo({ id: tSnap.docs[0].id, ...tSnap.docs[0].data() });
        }
      } catch (tErr) {
        console.warn("Tenant fetch failed:", tErr);
      }

      // 2. Fetch Users
      try {
        const uSnap = await getDocs(query(collection(db, 'users'), where('tenantId', '==', profile.tenantId)));
        setUsers(uSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (uErr) {
        console.warn("Users fetch failed:", uErr);
      }

      // 3. Fetch Audit Logs
      try {
        const aSnap = await getDocs(query(
          collection(db, 'audit_logs'), 
          where('tenantId', '==', profile.tenantId),
          limit(20)
        ));
        const logs = aSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        logs.sort((a: any, b: any) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        setAuditLogs(logs);
      } catch (auditErr) {
        console.warn("Audit logs fetch failed:", auditErr);
        setAuditLogs([]);
      }

    } catch (err) {
      console.error("General settings fetch error:", err);
      toast.error("Erro ao carregar configurações");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettingsData();
  }, [profile]);

  const handleUpdateTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenantInfo) return;
    try {
      await updateDoc(doc(db, 'tenants', tenantInfo.id), {
        name: tenantInfo.name,
        email: tenantInfo.email,
        website: tenantInfo.website || '',
        subdomain: tenantInfo.subdomain || '',
        customDomain: tenantInfo.customDomain || '',
        updatedAt: new Date().toISOString()
      });

      await logAuditAction({
        tenantId: profile.tenantId,
        userId: profile.id,
        userName: profile.displayName,
        action: "Atualização de Configurações",
        details: `Alterados dados corporativos e identidade digital (White Label): ${tenantInfo.name}`,
        severity: AuditSeverity.WARNING
      });

      toast.success("Dados corporativos atualizados!");
      fetchSettingsData();
    } catch (err) {
      toast.error("Erro ao salvar alterações");
    }
  };

  return (
    <div className="p-8 space-y-10 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-3 mb-3">
             <Badge className="bg-slate-100 text-slate-700 border-none font-black text-[10px] uppercase tracking-[0.2em] px-3 py-1">
              Admin Console
            </Badge>
            <div className="h-px w-8 bg-slate-200" />
            <Badge className="bg-blue-100 text-blue-600 border-none font-black text-[10px] uppercase tracking-[0.2em] px-3 py-1">
              v2.4.0 Stable
            </Badge>
          </div>
          <h1 className="text-5xl font-black text-slate-900 tracking-tighter uppercase italic leading-none">
            Configurações <span className="text-blue-600">Gerais</span>
          </h1>
          <p className="text-slate-400 font-bold uppercase tracking-widest text-[11px] mt-2 italic flex items-center gap-2">
            <ShieldCheck size={14} className="text-blue-500" />
            Ambiente Seguro & Auditado
          </p>
        </div>
      </div>

      <Tabs defaultValue="corporate" className="space-y-8">
        <TabsList className="bg-slate-100/50 p-1.5 rounded-[2rem] w-full max-w-2xl border border-slate-200/50 shadow-inner grid grid-cols-3">
          <TabsTrigger value="corporate" className="data-[state=active]:bg-white data-[state=active]:shadow-xl data-[state=active]:text-blue-600 font-black text-[10px] uppercase tracking-widest h-12 rounded-2xl gap-2">
            <Building2 size={16} /> Corparativo
          </TabsTrigger>
          <TabsTrigger value="whitelabel" className="data-[state=active]:bg-white data-[state=active]:shadow-xl data-[state=active]:text-purple-600 font-black text-[10px] uppercase tracking-widest h-12 rounded-2xl gap-2">
            <Globe size={16} /> White Label
          </TabsTrigger>
          <TabsTrigger value="users" className="data-[state=active]:bg-white data-[state=active]:shadow-xl data-[state=active]:text-blue-600 font-black text-[10px] uppercase tracking-widest h-12 rounded-2xl gap-2">
            <Users size={16} /> Equipe
          </TabsTrigger>
          <TabsTrigger value="audit" className="data-[state=active]:bg-white data-[state=active]:shadow-xl data-[state=active]:text-amber-600 font-black text-[10px] uppercase tracking-widest h-12 rounded-2xl gap-2">
            <History size={16} /> Auditoria
          </TabsTrigger>
        </TabsList>

        <TabsContent value="corporate" className="animate-in slide-in-from-left-4 duration-500">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-7">
              <Card className="rounded-[3rem] border-none shadow-2xl shadow-slate-200/50 p-10 bg-white">
                <form onSubmit={handleUpdateTenant} className="space-y-8">
                  <div className="space-y-6">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-1.5 h-6 bg-blue-600 rounded-full" />
                      <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Dados da Organização</h3>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Label className="text-[9px] font-black uppercase text-slate-400 ml-1">Nome da Empresa / Escritório</Label>
                        <Input 
                          className="h-14 rounded-2xl bg-slate-50 border-slate-100 font-bold uppercase text-xs" 
                          value={tenantInfo?.name || ''}
                          onChange={e => setTenantInfo({...tenantInfo, name: e.target.value})}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-[9px] font-black uppercase text-slate-400 ml-1">E-mail Corporativo</Label>
                        <Input 
                          className="h-14 rounded-2xl bg-slate-50 border-slate-100 font-bold text-xs" 
                          value={tenantInfo?.email || ''}
                          onChange={e => setTenantInfo({...tenantInfo, email: e.target.value})}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Label className="text-[9px] font-black uppercase text-slate-400 ml-1">Website</Label>
                        <Input 
                          className="h-14 rounded-2xl bg-slate-50 border-slate-100 font-bold text-xs" 
                          value={tenantInfo?.website || ''}
                          onChange={e => setTenantInfo({...tenantInfo, website: e.target.value})}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-[9px] font-black uppercase text-slate-400 ml-1">Plano Atual</Label>
                        <div className="h-14 rounded-2xl bg-blue-600 flex items-center justify-between px-6 text-white">
                          <span className="font-black italic uppercase text-xs">ImobiReq Enterprise</span>
                          <Badge className="bg-white/20 text-white border-none text-[8px] font-black">ACTIVE</Badge>
                        </div>
                      </div>
                    </div>
                  </div>
                  <Button className="w-full h-14 bg-slate-950 text-white rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-blue-600 transition-all shadow-xl shadow-slate-950/10">
                    Salvar Alterações Corporativas
                  </Button>
                </form>
              </Card>
            </div>
            <div className="lg:col-span-5 space-y-8">
              <div className="p-10 rounded-[3rem] bg-blue-600 text-white shadow-2xl shadow-blue-600/20 relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-40 h-40 bg-white/10 blur-3xl -translate-y-1/2 translate-x-1/2" />
                <h3 className="text-xl font-black uppercase italic tracking-tighter mb-4">Segurança da Conta</h3>
                <p className="text-xs font-bold text-blue-100 leading-relaxed mb-8 italic uppercase tracking-tight">
                  Toda alteração estrutural nos dados da corretora é registrada permanentemente para fins de conformidade jurídica.
                </p>
                <div className="space-y-3">
                  <div className="flex items-center gap-3 p-4 bg-white/10 rounded-2xl border border-white/10">
                    <Fingerprint className="text-blue-200" size={20} />
                    <span className="text-[10px] font-black uppercase tracking-widest">2FA Habilitado para Admins</span>
                  </div>
                  <div className="flex items-center gap-3 p-4 bg-white/10 rounded-2xl border border-white/10">
                    <FileKey className="text-blue-200" size={20} />
                    <span className="text-[10px] font-black uppercase tracking-widest">Criptografia RSA-4096</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="whitelabel" className="animate-in slide-in-from-bottom-4 duration-500">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-7">
              <Card className="rounded-[3rem] border-none shadow-2xl shadow-slate-200/50 p-10 bg-white">
                <form onSubmit={handleUpdateTenant} className="space-y-8">
                  <div className="space-y-6">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-1.5 h-6 bg-purple-600 rounded-full" />
                      <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Identidade Digital & Domínios</h3>
                    </div>
                    
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label className="text-[9px] font-black uppercase text-slate-400 ml-1">Subdomínio na Plataforma</Label>
                        <div className="flex items-center gap-2">
                          <Input 
                            className="h-14 rounded-2xl bg-slate-50 border-slate-100 font-bold text-xs" 
                            placeholder="ex: meu-escritorio"
                            value={tenantInfo?.subdomain || ''}
                            onChange={e => setTenantInfo({...tenantInfo, subdomain: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '')})}
                          />
                          <div className="h-14 px-6 bg-slate-100 rounded-2xl flex items-center justify-center font-black text-slate-400 text-[10px] uppercase">
                            .imobireq.com.br
                          </div>
                        </div>
                        <p className="text-[8px] font-black text-slate-400 uppercase ml-1 italic">* Use apenas letras minusculas e hífens</p>
                      </div>

                      <div className="space-y-2 pt-4">
                        <Label className="text-[9px] font-black uppercase text-slate-400 ml-1">Domínio Personalizado (Avançado)</Label>
                        <div className="relative group">
                          <Input 
                            className="h-14 rounded-2xl bg-slate-50 border-slate-100 font-bold text-xs pl-12" 
                            placeholder="ex: portal.meuescritorio.com.br"
                            value={tenantInfo?.customDomain || ''}
                            onChange={e => setTenantInfo({...tenantInfo, customDomain: e.target.value.toLowerCase()})}
                          />
                          <Globe size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-purple-600 transition-colors" />
                        </div>
                        <p className="text-[8px] font-black text-slate-400 uppercase ml-1 italic">
                          Acesse sua zona DNS e aponte um CNAME para <strong>domains.imobireq.com.br</strong>
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  <Button className="w-full h-14 bg-purple-600 text-white rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-black transition-all shadow-xl shadow-purple-600/20">
                    Sincronizar Domínios e Identidade
                  </Button>
                </form>
              </Card>
            </div>

            <div className="lg:col-span-5 space-y-6">
              <div className="p-10 rounded-[3rem] bg-slate-950 text-white shadow-2xl shadow-slate-950/20 relative overflow-hidden">
                <div className="absolute -right-10 -top-10 w-40 h-40 bg-purple-500/20 blur-3xl rounded-full" />
                <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30 font-black text-[8px] uppercase mb-4">Preview Mode</Badge>
                <h4 className="text-xl font-black uppercase italic tracking-tighter mb-4">Como será seu portal</h4>
                
                <div className="aspect-video bg-white/5 rounded-2xl border border-white/10 p-6 flex flex-col justify-center items-center text-center">
                  <Globe className="text-purple-400 mb-4 animate-bounce" size={32} />
                  <p className="text-xs font-black uppercase italic tracking-widest text-white/80">
                    {tenantInfo?.subdomain ? `${tenantInfo.subdomain}.imobireq.com.br` : 'Seu-Portal-Aqui'}
                  </p>
                  <div className="h-px w-12 bg-white/10 my-4" />
                  <p className="text-[9px] font-bold text-white/40 uppercase italic px-4">
                    Seus clientes acessarão seus processos e documentos através deste link exclusivo.
                  </p>
                </div>
              </div>

              <div className="p-8 bg-purple-50 border border-purple-100 rounded-[2.5rem] flex gap-4">
                 <AlertCircle className="text-purple-600 shrink-0" size={24} />
                 <div className="space-y-1">
                   <h5 className="text-[10px] font-black uppercase text-purple-600 tracking-widest">Informação Técnica</h5>
                   <p className="text-xs font-bold text-purple-900 leading-relaxed italic">
                     Certificados SSL (HTTPS) são gerados automaticamente para todos os subdomínios e domínios personalizados via Let's Encrypt após a propagação do DNS.
                   </p>
                 </div>
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="users" className="animate-in slide-in-from-right-4 duration-500">
           <Card className="rounded-[3rem] border-none shadow-2xl shadow-slate-200/50 overflow-hidden bg-white">
              <div className="p-10 pb-6 flex items-center justify-between">
                <div>
                  <h3 className="text-2xl font-black uppercase italic tracking-tighter text-slate-950">Gestão de Equipe</h3>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Colaboradores ativos no sistema</p>
                </div>
                <Button className="h-12 bg-blue-600 hover:bg-blue-700 text-white px-6 rounded-xl font-black uppercase tracking-widest text-[10px] gap-2">
                  <UserPlus size={16} /> Convidar Membro
                </Button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                   <thead className="bg-slate-50 border-y border-slate-100">
                     <tr>
                       <th className="px-10 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Usuário</th>
                       <th className="px-10 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Função</th>
                       <th className="px-10 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                       <th className="px-10 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Ações</th>
                     </tr>
                   </thead>
                   <tbody className="divide-y divide-slate-50">
                     {users.map(u => (
                       <tr key={u.id} className="group hover:bg-slate-50/50 transition-colors">
                         <td className="px-10 py-6">
                           <div className="flex items-center gap-4">
                             <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center font-black text-slate-400 uppercase italic border border-slate-200">
                               {u.displayName?.slice(0, 2)}
                             </div>
                             <div>
                               <p className="font-black text-slate-900 uppercase italic text-sm">{u.displayName}</p>
                               <p className="text-[10px] font-bold text-slate-400">{u.email}</p>
                             </div>
                           </div>
                         </td>
                         <td className="px-10 py-6">
                           <Badge variant="outline" className="border-slate-200 text-slate-600 font-black text-[9px] uppercase tracking-widest px-2 group-hover:bg-blue-600 group-hover:text-white group-hover:border-blue-600 transition-all">
                             {u.role || 'Membro'}
                           </Badge>
                         </td>
                         <td className="px-10 py-6">
                           <div className="flex items-center gap-1.5">
                             <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                             <span className="text-[10px] font-black text-slate-900 uppercase">Online</span>
                           </div>
                         </td>
                         <td className="px-10 py-6 text-right">
                           <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl text-slate-300 hover:text-red-500 hover:bg-red-50">
                             <Trash2 size={18} />
                           </Button>
                         </td>
                       </tr>
                     ))}
                   </tbody>
                </table>
              </div>
           </Card>
        </TabsContent>

        <TabsContent value="audit" className="animate-in fade-in duration-500">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-8 flex flex-col gap-6">
               <div className="flex items-center justify-between mb-2 px-2">
                  <div className="flex items-center gap-2">
                    <div className="w-1.5 h-6 bg-amber-500 rounded-full" />
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Logs de Atividade em Tempo Real</h4>
                  </div>
                  <Button variant="ghost" size="sm" className="text-[9px] font-black uppercase tracking-widest text-blue-600 gap-2">
                    <Download size={14} /> Exportar CSV
                  </Button>
               </div>

               <div className="space-y-4">
                  {auditLogs.length > 0 ? (
                    auditLogs.map((log) => (
                      <div key={log.id} className="p-6 bg-white border border-slate-100 rounded-[2rem] shadow-xl shadow-slate-200/40 flex items-center justify-between group hover:border-amber-200 transition-all">
                         <div className="flex items-center gap-5">
                            <div className={cn(
                              "w-12 h-12 rounded-2xl flex items-center justify-center shadow-inner",
                              log.severity === 'critical' ? "bg-red-50 text-red-600 animate-pulse" :
                              log.severity === 'warning' ? "bg-amber-50 text-amber-600" :
                              "bg-slate-50 text-slate-600"
                            )}>
                               {log.severity === 'critical' ? <ShieldAlert size={24} /> : <Clock size={24} />}
                            </div>
                            <div>
                               <p className="font-black text-slate-900 uppercase italic text-sm tracking-tight">{log.action}</p>
                               <div className="flex items-center gap-3 mt-1">
                                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
                                    <Users size={12} /> {log.userName || 'Sistema'}
                                  </span>
                                  <div className="w-1 h-1 rounded-full bg-slate-200" />
                                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
                                    <Globe size={12} /> {log.ip || '0.0.0.0'}
                                  </span>
                               </div>
                            </div>
                         </div>
                         <div className="text-right">
                            <p className="text-[10px] font-black text-slate-900 uppercase italic">{format(new Date(log.timestamp), "dd/MM/yyyy", { locale: ptBR })}</p>
                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{format(new Date(log.timestamp), "HH:mm:ss'h'", { locale: ptBR })}</p>
                         </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-20 text-center bg-slate-50 rounded-[3rem] border border-dashed border-slate-200">
                       <p className="text-xs font-black uppercase text-slate-300 italic tracking-[0.2em]">Sem logs recentes registrados</p>
                    </div>
                  )}
               </div>
            </div>

            <div className="lg:col-span-4 space-y-6">
               <Card className="bg-slate-950 rounded-[2.5rem] p-8 text-white relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 blur-[50px] -translate-y-1/2 translate-x-1/2" />
                  <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-6 border-b border-white/5 pb-4">Sumário de Integridade</h4>
                  <div className="space-y-6">
                    <div className="space-y-2">
                       <div className="flex justify-between items-end">
                         <span className="text-[10px] font-black uppercase text-slate-400 italic">Score de Segurança</span>
                         <span className="text-xl font-black text-emerald-400 italic uppercase">Excelente</span>
                       </div>
                       <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                         <div className="h-full bg-emerald-500 w-[98%]" />
                       </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                       <div className="p-4 bg-white/5 rounded-2xl border border-white/10 text-center">
                          <p className="text-[8px] font-black text-slate-500 uppercase mb-1">Incidentes</p>
                          <p className="text-lg font-black text-white">00</p>
                       </div>
                       <div className="p-4 bg-white/5 rounded-2xl border border-white/10 text-center">
                          <p className="text-[8px] font-black text-slate-500 uppercase mb-1">Acessos Hoje</p>
                          <p className="text-lg font-black text-white">12</p>
                       </div>
                    </div>
                  </div>
               </Card>

               <div className="p-8 bg-amber-50 border border-amber-100 rounded-[2.5rem]">
                  <div className="flex items-center gap-3 mb-4">
                    <AlertCircle className="text-amber-600" size={20} />
                    <h5 className="text-[10px] font-black uppercase text-amber-600 tracking-widest italic">Nota do Auditor</h5>
                  </div>
                  <p className="text-xs font-bold text-amber-900 leading-relaxed italic">
                    "O módulo de auditoria é imutável. Toda ação, desde exclusões de documentos até alterações financeiras, é persistida com timestamp do servidor para validade jurídica em possíveis auditorias do conselho regional."
                  </p>
               </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};
