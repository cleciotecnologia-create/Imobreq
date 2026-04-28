import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from './ui/card';
import { 
  Check, 
  Sparkles, 
  ShieldCheck, 
  Zap, 
  ArrowRight, 
  Building2, 
  FileCheck, 
  Users,
  LayoutDashboard
} from 'lucide-react';
import { plans } from './Pricing';
import { cn } from '@/lib/utils';
import { motion } from 'motion/react';
import { useAuth } from '@/lib/auth';

export const LandingPage = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[#f5f5f4] text-[#0a0a0a] font-sans selection:bg-blue-600 selection:text-white">
      {/* Navbar */}
      <nav className="fixed top-0 w-full z-50 bg-[#f5f5f4]/80 backdrop-blur-md border-b border-black/5 px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className="bg-blue-600 w-8 h-8 rounded-lg flex items-center justify-center text-white shadow-lg shadow-blue-600/20">
            <Building2 size={18} strokeWidth={3} />
          </div>
          <span className="text-xl font-black uppercase italic tracking-tighter">Imobi<span className="text-blue-600">Req</span></span>
        </div>
        <div className="flex items-center gap-6">
          {!user ? (
            <>
              <Link to="/login" className="text-sm font-bold uppercase tracking-widest hover:text-blue-600 transition-colors">Login</Link>
              <Button 
                nativeButton={false}
                className="bg-black hover:bg-slate-800 text-white font-black uppercase tracking-widest px-6 h-10 transition-colors"
                render={<Link to="/login?register=true">Começar Agora</Link>}
              />
            </>
          ) : (
            <Button 
              nativeButton={false}
              className="bg-blue-600 hover:bg-blue-700 text-white font-black uppercase tracking-widest px-6 h-10 transition-colors"
              render={<Link to="/dashboard">Painel de Controle</Link>}
            />
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-6 max-w-7xl mx-auto overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <motion.div 
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            className="space-y-8"
          >
            <div className="inline-flex items-center gap-2 bg-blue-100 text-blue-600 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.2em] shadow-sm">
              <Sparkles size={14} />
              Inteligência Artificial para Regularização
            </div>
            <h1 className="text-7xl md:text-8xl font-black uppercase italic leading-[0.85] tracking-tighter">
              A Nova <span className="text-blue-600">Era</span> da Gestão <span className="block">Imobiliária.</span>
            </h1>
            <p className="text-xl text-slate-600 font-medium leading-relaxed max-w-lg">
              Deixe para trás planilhas e processos lentos. O ImobiReq utiliza IA para analisar documentos, gerenciar checklists e acelerar sua regularização.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button 
                nativeButton={false}
                className="bg-blue-600 hover:bg-blue-700 text-white font-black uppercase tracking-widest px-8 py-8 text-lg rounded-2xl group transition-all"
                render={
                  <Link to={user ? "/dashboard" : "/login?register=true"} className="flex items-center gap-2">
                    {user ? "Acessar meu Dashboard" : "Criar minha conta"}
                    <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                  </Link>
                }
              />
              <Button variant="outline" className="border-black/10 hover:bg-white bg-transparent text-black font-black uppercase tracking-widest px-8 py-8 text-lg rounded-2xl transition-all">
                Ver demonstração
              </Button>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, scale: 0.8, rotate: 5 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="relative"
          >
            <div className="bg-white rounded-[2rem] border-4 border-black p-4 shadow-[12px_12px_0_0_rgba(37,99,235,1)]">
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-red-400" />
                    <div className="w-3 h-3 rounded-full bg-amber-400" />
                    <div className="w-3 h-3 rounded-full bg-emerald-400" />
                  </div>
                  <Badge className="bg-blue-100 text-blue-600 border-none font-black text-[10px]">DASHBOARD</Badge>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm space-y-2">
                    <div className="text-[10px] uppercase font-black text-slate-400 tracking-widest">Processos Ativos</div>
                    <div className="text-3xl font-black tracking-tight">14</div>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm space-y-2">
                    <div className="text-[10px] uppercase font-black text-slate-400 tracking-widest">IA Insights</div>
                    <div className="text-3xl font-black tracking-tight text-emerald-500">+12%</div>
                  </div>
                </div>
                <div className="bg-slate-900 rounded-xl p-4 text-white space-y-2">
                  <div className="flex items-center gap-2 text-[10px] font-black text-blue-400">
                    <Sparkles size={12} />
                    ANÁLISE DE MATRÍCULA
                  </div>
                  <p className="text-[11px] text-slate-400 italic">"Detectado divergência de 12.5m² entre o registro e o levantamento topográfico..."</p>
                </div>
              </div>
            </div>
            {/* Floating floating elements */}
            <div className="absolute -top-6 -right-6 bg-white p-4 rounded-2xl border-2 border-black shadow-lg rotate-12 animate-bounce">
              <FileCheck size={24} className="text-emerald-500" />
            </div>
            <div className="absolute -bottom-6 -left-6 bg-white p-4 rounded-2xl border-2 border-black shadow-lg -rotate-12">
              <Users size={24} className="text-blue-600" />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Plans Section */}
      <section id="plans" className="py-24 px-6 bg-white border-y border-black/5">
        <div className="max-w-7xl mx-auto space-y-16">
          <div className="text-center space-y-4 max-w-2xl mx-auto">
            <h2 className="text-5xl font-black uppercase italic tracking-tighter leading-tight">
              Planos para todos os <span className="text-blue-600 text-6xl block">Tamanhos.</span>
            </h2>
            <p className="text-slate-500 font-medium">Transparência total. Sem surpresas no faturamento.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {plans.map((plan) => (
              <Card 
                key={plan.id}
                className={cn(
                  "relative transition-all duration-300 border-2 overflow-hidden rounded-[2rem]",
                  plan.popular ? "border-blue-600 shadow-[0_20px_50px_rgba(37,99,235,0.1)] scale-105" : "border-slate-100 hover:border-slate-300 shadow-sm"
                )}
              >
                {plan.popular && (
                  <div className="absolute top-0 right-0 bg-blue-600 text-white text-[10px] font-black uppercase tracking-widest px-6 py-2 rounded-bl-3xl">
                    Melhor Opção
                  </div>
                )}
                
                <CardHeader className="pt-10 pb-8 px-8 border-b border-slate-50">
                  <div className={cn(
                    "w-14 h-14 rounded-2xl flex items-center justify-center mb-6 text-white shadow-xl",
                    plan.color === 'blue' ? "bg-blue-600" : plan.color === 'amber' ? "bg-amber-500" : "bg-slate-800"
                  )}>
                    {plan.icon && <plan.icon size={28} />}
                  </div>
                  <CardTitle className="text-2xl font-black uppercase italic tracking-tight">{plan.name}</CardTitle>
                  <div className="mt-6 flex items-baseline gap-1">
                    <span className="text-5xl font-black tracking-tighter text-slate-900">{plan.price}</span>
                    {plan.period && <span className="text-slate-400 font-bold uppercase text-sm tracking-widest">{plan.period}</span>}
                  </div>
                  <CardDescription className="text-slate-500 font-medium mt-4 h-12">{plan.description}</CardDescription>
                </CardHeader>

                <CardContent className="py-10 px-8 space-y-5">
                  {plan.features.map((feature, i) => (
                    <div key={i} className="flex items-start gap-4">
                      <div className="mt-1 flex-shrink-0 w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                        <Check size={12} strokeWidth={4} />
                      </div>
                      <span className="text-sm text-slate-600 font-bold leading-tight">{feature}</span>
                    </div>
                  ))}
                </CardContent>

                <CardFooter className="pt-0 pb-10 px-8">
                  <Button 
                    nativeButton={false}
                    className={cn(
                      "w-full font-black uppercase tracking-widest py-8 text-sm rounded-2xl shadow-lg transition-transform hover:scale-105",
                      plan.popular ? "bg-blue-600 hover:bg-blue-700 shadow-blue-600/30" : "bg-black hover:bg-slate-800"
                    )}
                    render={<Link to="/login?register=true">Começar Agora</Link>}
                  />
                </CardFooter>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Trust Section */}
      <section className="py-24 px-6 max-w-7xl mx-auto">
        <div className="bg-slate-900 rounded-[3rem] p-12 md:p-20 text-center relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/20 blur-[120px] rounded-full" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-emerald-600/10 blur-[120px] rounded-full" />
          
          <div className="relative z-10 space-y-8">
            <h2 className="text-4xl md:text-6xl font-black text-white uppercase italic tracking-tighter leading-none">
              Pronto para <span className="text-blue-500">Transformar</span> seu <span className="block">escritório?</span>
            </h2>
            <p className="text-slate-400 max-w-xl mx-auto font-medium text-lg italic">
              "A regularização nunca foi tão rápida. Com o ImobiReq, reduzimos nosso tempo de triagem de documentos em 70%."
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button 
                nativeButton={false}
                className="bg-white text-black hover:bg-slate-100 font-black uppercase tracking-widest px-12 py-8 rounded-2xl text-lg"
                render={<Link to="/login?register=true">Teste Grátis por 7 dias</Link>}
              />
              <Button variant="outline" className="border-white/20 text-white hover:bg-white/5 font-black uppercase tracking-widest px-12 py-8 rounded-2xl text-lg">
                Falar com Especialista
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-6 border-t border-black/5 bg-[#f5f5f4]">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-8">
          <div className="flex items-center gap-2 grayscale hover:grayscale-0 transition-all">
            <div className="bg-slate-900 w-6 h-6 rounded flex items-center justify-center text-white">
              <Building2 size={12} />
            </div>
            <span className="text-lg font-black uppercase tracking-tight italic">ImobiReq</span>
          </div>
          <div className="flex gap-8 text-xs font-black uppercase tracking-widest text-slate-400">
            <a href="#" className="hover:text-blue-600">Termos</a>
            <a href="#" className="hover:text-blue-600">Privacidade</a>
            <a href="#" className="hover:text-blue-600">Suporte</a>
          </div>
          <p className="text-xs font-bold text-slate-400 tracking-tight">
            © 2026 ImobiReq ERP. Todos os direitos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
};
