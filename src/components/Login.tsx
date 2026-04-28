import React, { useState, useEffect } from 'react';
import { auth, db } from '@/lib/firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from './ui/card';
import { toast } from 'sonner';

export const Login = () => {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tenantName, setTenantName] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('register') === 'true') {
      setIsRegister(true);
    }
  }, []);

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      // Forces the account selection to always appear
      provider.setCustomParameters({ prompt: 'select_account' });
      
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      
      // Check if user profile exists
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      
      if (!userDoc.exists()) {
        const tenantId = user.email === 'cleciotecnologia@gmail.com' ? 'super-tenant' : `tnt-g-${Date.now()}`;
        const role = user.email === 'cleciotecnologia@gmail.com' ? 'superAdmin' : 'admin';

        await setDoc(doc(db, 'tenants', tenantId), {
          name: user.email === 'cleciotecnologia@gmail.com' ? 'ImobiReq Master' : `Escritório de ${user.displayName || 'Google User'}`,
          createdAt: new Date().toISOString(),
          plan: user.email === 'cleciotecnologia@gmail.com' ? 'enterprise' : 'pro',
          status: user.email === 'cleciotecnologia@gmail.com' ? 'active' : 'trial',
          trialEndsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          paymentDueAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        });

        await setDoc(doc(db, 'users', user.uid), {
          tenantId,
          email: user.email,
          displayName: user.displayName,
          role,
          createdAt: new Date().toISOString()
        });
        toast.success("Perfil criado via Google!");
      } else {
        toast.success(`Bem-vindo, ${user.displayName || 'Usuário'}!`);
      }
    } catch (err: any) {
      console.error("Erro Google Login:", err);
      
      if (err.code === 'auth/popup-blocked') {
        toast.error("Popup bloqueado! Por favor, habilite popups no seu navegador para logar com Google.");
      } else if (err.code === 'auth/unauthorized-domain') {
        toast.error("Domínio não autorizado no Firebase. Adicione " + window.location.hostname + " no Console do Firebase.");
      } else if (err.code === 'auth/popup-closed-by-user') {
        toast.info("Login cancelado pelo usuário.");
      } else {
        toast.error("Erro no login: " + (err.message || "Tente novamente mais tarde."));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isRegister) {
        const { user } = await createUserWithEmailAndPassword(auth, email, password);
        const tenantId = email === 'cleciotecnologia@gmail.com' ? 'super-tenant' : `tnt-${Date.now()}`;
        const role = email === 'cleciotecnologia@gmail.com' ? 'superAdmin' : 'admin';
        
        // Create Tenant
        await setDoc(doc(db, 'tenants', tenantId), {
          name: email === 'cleciotecnologia@gmail.com' ? 'ImobiReq Master' : tenantName,
          createdAt: new Date().toISOString(),
          plan: email === 'cleciotecnologia@gmail.com' ? 'enterprise' : 'pro',
          status: email === 'cleciotecnologia@gmail.com' ? 'active' : 'trial',
          trialEndsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          paymentDueAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        });

        // Create User Profile
        await setDoc(doc(db, 'users', user.uid), {
          tenantId,
          email,
          role,
          createdAt: new Date().toISOString()
        });
        toast.success("Conta criada com sucesso!");
      } else {
        await signInWithEmailAndPassword(auth, email, password);
        toast.success("Bem-vindo de volta!");
      }
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen flex items-center justify-center bg-slate-900 bg-[url('https://picsum.photos/seed/realestate/1920/1080?blur=10')] bg-cover">
      <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" />
      <Card className="w-full max-w-md relative z-10 border-slate-800 bg-white shadow-2xl overflow-hidden">
        <CardHeader className="text-center space-y-1 bg-slate-950 border-b border-white/5 py-10 text-white">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 bg-blue-600 flex items-center justify-center rounded-2xl shadow-xl shadow-blue-600/20 rotate-3">
              <span className="text-3xl font-black text-white italic">iR</span>
            </div>
          </div>
          <CardTitle className="text-3xl font-black uppercase italic tracking-tighter">
            {isRegister ? (
              <>Criar <span className="text-blue-500">Escritório</span></>
            ) : (
              <>Gestão <span className="text-blue-500">Imobiliária</span></>
            )}
          </CardTitle>
          <CardDescription className="text-slate-400 font-bold uppercase tracking-widest text-[10px]">
            {isRegister ? 'A revolução do seu atendimento começa aqui' : 'Acesso restrito a consultores autorizados'}
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-8">
          <form id="auth-form" onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <div className="space-y-2">
                <Label htmlFor="tenant">Nome do Escritório / Empresa</Label>
                <Input 
                  id="tenant" 
                  placeholder="Ex: Cartório Silva & Co" 
                  required 
                  value={tenantName}
                  onChange={(e) => setTenantName(e.target.value)}
                />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input 
                id="email" 
                type="email" 
                placeholder="nome@empresa.com" 
                required 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <Input 
                id="password" 
                type="password" 
                required 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </form>
        </CardContent>
        <CardFooter className="flex flex-col gap-4 py-8 bg-slate-50/50 border-t border-slate-100">
          <Button 
            form="auth-form"
            className="w-full bg-blue-600 hover:bg-blue-700 shadow-md font-bold py-6 text-lg" 
            disabled={loading}
          >
            {loading ? 'Aguarde...' : (isRegister ? 'Registrar Empresa' : 'Entrar no Sistema')}
          </Button>

          <div className="relative w-full py-2">
            <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-slate-200" /></div>
            <div className="relative flex justify-center text-xs uppercase"><span className="bg-white px-2 text-slate-500">ou continue com</span></div>
          </div>

          <Button 
            variant="outline" 
            className="w-full py-6 border-slate-200 hover:bg-slate-50 gap-3"
            onClick={handleGoogleLogin}
            disabled={loading}
            type="button"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-5 h-5" referrerPolicy="no-referrer" />
            <span className="font-bold">Google</span>
          </Button>

          <p className="text-[10px] text-center text-slate-400 px-4 leading-relaxed">
            Se o login travar: libere popups no navegador ou use o e-mail/senha.
          </p>

          <button 
            type="button"
            className="text-sm text-slate-500 hover:text-blue-600 font-medium transition-colors"
            onClick={() => setIsRegister(!isRegister)}
          >
            {isRegister ? 'Já possui conta? Faça login' : 'Ainda não tem conta? Registre seu escritório'}
          </button>
        </CardFooter>
      </Card>
    </div>
  );
};
