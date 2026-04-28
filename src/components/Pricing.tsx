import React from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Check, Zap, Building2, Crown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { db } from '@/lib/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { useAuth } from '@/lib/auth';
import { toast } from 'sonner';

export const plans = [
  {
    id: 'basic',
    name: 'Gratuito (Teste)',
    price: 'R$ 0',
    description: '7 dias para você conhecer a revolução na regularização imobiliária.',
    features: [
      'Até 3 processos simultâneos',
      'Gestão de checklist básica',
      'Análise de IA (Gemini Flash)',
      'Acesso ao portal do cliente',
      'Suporte via e-mail'
    ],
    icon: Zap,
    color: 'slate'
  },
  {
    id: 'pro',
    name: 'Profissional',
    price: 'R$ 197',
    period: '/mês',
    description: 'Ideal para consultores e advogados independentes.',
    features: [
      'Processos ilimitados',
      'Checklist customizável',
      'IA Avançada (Gemini Pro)',
      'Customização de marca (White-label)',
      'Suporte prioritário (WhatsApp)',
      'Gestão financeira integrada'
    ],
    icon: Building2,
    color: 'blue',
    popular: true
  },
  {
    id: 'enterprise',
    name: 'Corporativo',
    price: 'R$ 497',
    period: '/mês',
    description: 'Para grandes escritórios e empresas com alta demanda.',
    features: [
      'Tudo do plano Profissional',
      'Multi-tenancy (Vários escritórios)',
      'API de integração',
      'Onboarding assistido',
      'SLA garantido de 99.9%',
      'Treinamento para equipe'
    ],
    icon: Crown,
    color: 'amber'
  }
];

export const Pricing = () => {
  const { profile, tenant } = useAuth();

  const handleSubscribe = async (planId: string) => {
    if (!profile?.tenantId) return;
    
    try {
      // In a real app, this would redirect to checkout (Stripe/Mercado Pago)
      // Here we simulate the successful payment update
      const tenantRef = doc(db, 'tenants', profile.tenantId);
      await updateDoc(tenantRef, {
        plan: planId,
        status: 'active',
        paymentDueAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
      });
      
      toast.success(`Plano ${planId.toUpperCase()} ativado com sucesso!`);
      // The auth listener handles the update
    } catch (err) {
      toast.error("Erro ao processar assinatura.");
    }
  };

  return (
    <div className="max-w-6xl mx-auto py-12 px-4 space-y-12 animate-in fade-in duration-500">
      <div className="text-center space-y-4 max-w-2xl mx-auto">
        <Badge className="bg-blue-100 text-blue-700 border-none font-black text-[10px] uppercase tracking-[0.2em] px-2 py-0.5 mb-2">
          Gestão de Assinatura
        </Badge>
        <h1 className="text-5xl font-black text-slate-900 tracking-tight leading-none uppercase italic">
          Planos & <span className="text-blue-600">Upgrade</span>
        </h1>
        <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">
          Ocupação Atual: <span className="text-slate-900">12/25 Processos</span> • Próximo Vencimento: <span className="text-blue-600">15 Mai, 2024</span>
        </p>
      </div>

      <div className="bg-white rounded-3xl border border-slate-100 p-8 shadow-xl shadow-slate-200/50 flex flex-col md:flex-row items-center justify-between gap-8 mb-12">
        <div className="flex items-center gap-6">
          <div className="w-20 h-20 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-blue-600/20 rotate-3">
            <Zap size={40} className="animate-pulse" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-900 uppercase italic tracking-tighter">Seu plano: <span className="text-blue-600">{tenant?.plan?.toUpperCase() || 'BASIC'}</span></h2>
            <p className="text-slate-500 font-medium">Status: <span className="text-emerald-600 font-bold uppercase tracking-widest text-[10px] ml-2">Ativo & Verificado</span></p>
          </div>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-1">Investimento Mensal</span>
          <span className="text-3xl font-black text-slate-900 tracking-tighter">R$ {tenant?.plan === 'pro' ? '197' : tenant?.plan === 'enterprise' ? '497' : '0'}<span className="text-sm text-slate-400 font-bold uppercase tracking-widest">/mês</span></span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {plans.map((plan) => (
          <Card 
            key={plan.id}
            className={cn(
              "relative transition-all duration-300 hover:scale-[1.02] border-slate-200 overflow-hidden",
              plan.popular ? "ring-2 ring-blue-600 shadow-xl shadow-blue-600/10" : "shadow-md hover:shadow-lg",
              tenant?.plan === plan.id && "bg-slate-50 border-blue-200"
            )}
          >
            {plan.popular && (
              <div className="absolute top-0 right-0 bg-blue-600 text-white text-[10px] font-black uppercase tracking-widest px-4 py-1 rounded-bl-xl">
                Mais Popular
              </div>
            )}
            
            <CardHeader className="pb-8 border-b border-slate-100">
              <div className={cn(
                "w-12 h-12 rounded-xl flex items-center justify-center mb-4 text-white shadow-lg",
                plan.color === 'blue' ? "bg-blue-600" : plan.color === 'amber' ? "bg-amber-500" : "bg-slate-700"
              )}>
                <plan.icon size={24} />
              </div>
              <CardTitle className="text-2xl font-black uppercase italic tracking-tight">{plan.name}</CardTitle>
              <CardDescription className="text-slate-500 font-medium mt-1">{plan.description}</CardDescription>
              <div className="mt-6 flex items-baseline gap-1">
                <span className="text-4xl font-black text-slate-900">{plan.price}</span>
                {plan.period && <span className="text-slate-400 font-bold uppercase text-sm tracking-widest">{plan.period}</span>}
              </div>
            </CardHeader>

            <CardContent className="py-8 space-y-4">
              {plan.features.map((feature, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className="mt-1 rounded-full p-0.5 bg-emerald-100 text-emerald-600">
                    <Check size={12} strokeWidth={4} />
                  </div>
                  <span className="text-sm text-slate-600 font-medium">{feature}</span>
                </div>
              ))}
            </CardContent>

            <CardFooter className="pt-0 pb-8">
              <Button 
                className={cn(
                  "w-full font-black uppercase tracking-widest py-6 text-sm transition-all",
                  plan.popular ? "bg-blue-600 hover:bg-blue-700" : "bg-slate-950 hover:bg-slate-800",
                  tenant?.plan === plan.id && "bg-slate-200 text-slate-500 cursor-default hover:bg-slate-200"
                )}
                disabled={tenant?.plan === plan.id}
                onClick={() => handleSubscribe(plan.id)}
              >
                {tenant?.plan === plan.id ? 'Plano Atual' : 'Assinar Agora'}
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>

      {/* Honorários CRECI BA Section */}
      <div className="space-y-8 py-8 animate-in slide-in-from-bottom-8 duration-700 delay-200">
        <div className="flex flex-col md:flex-row items-end justify-between border-b-2 border-slate-900 pb-4">
          <div>
            <Badge className="bg-slate-900 text-white border-none font-black text-[9px] uppercase tracking-widest px-2 py-0.5 mb-2">
              Referencial de Mercado
            </Badge>
            <h2 className="text-4xl font-black text-slate-900 uppercase italic tracking-tighter">
              Tabela de <span className="text-blue-600">Honorários</span>
            </h2>
          </div>
          <p className="text-slate-400 font-black text-[10px] uppercase tracking-[0.2em] italic mt-2 md:mt-0">
            Fonte: CRECI BA (Conselho Regional de Corretores de Imóveis)
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card className="rounded-3xl border-slate-100 shadow-xl shadow-slate-200/40 overflow-hidden">
            <div className="bg-slate-900 p-6">
              <h3 className="text-white font-black uppercase italic tracking-widest text-sm flex items-center gap-2">
                <Building2 size={18} className="text-blue-400" /> Venda de Imóveis
              </h3>
            </div>
            <div className="p-0">
              {[
                { label: 'Imóveis Urbanos', value: '6%' },
                { label: 'Imóveis Rurais', value: '10%' },
                { label: 'Imóveis Industriais', value: '6%' },
                { label: 'Venda Judicial', value: '5% a 6%' }
              ].map((item, i) => (
                <div key={i} className="flex items-center justify-between p-4 border-b border-slate-50 last:border-none group hover:bg-slate-50 transition-colors">
                  <span className="text-[10px] font-black uppercase text-slate-500 tracking-widest">{item.label}</span>
                  <span className="text-lg font-black text-slate-900 italic">{item.value}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="rounded-3xl border-slate-100 shadow-xl shadow-slate-200/40 overflow-hidden">
            <div className="bg-slate-900 p-6">
              <h3 className="text-white font-black uppercase italic tracking-widest text-sm flex items-center gap-2">
                <Crown size={18} className="text-amber-400" /> Locação & Adm.
              </h3>
            </div>
            <div className="p-0">
              {[
                { label: 'Intermediação (Comissão)', value: '100%' , extra: 'Do 1º aluguel' },
                { label: 'Administração Mensal', value: '10%' , extra: 'Mínimo sob consulta' },
                { label: 'Renovação Contratual', value: '50%', extra: 'Do valor do aluguel' },
                { label: 'Indicação de Imóvel', value: '10%', extra: 'Dos honorários' }
              ].map((item, i) => (
                <div key={i} className="flex items-center justify-between p-4 border-b border-slate-50 last:border-none group hover:bg-slate-50 transition-colors">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-black uppercase text-slate-500 tracking-widest">{item.label}</span>
                    <span className="text-[8px] font-bold text-slate-400 uppercase italic leading-none">{item.extra}</span>
                  </div>
                  <span className="text-lg font-black text-slate-900 italic">{item.value}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="rounded-3xl border-slate-100 shadow-xl shadow-slate-200/40 overflow-hidden">
            <div className="bg-slate-900 p-6">
              <h3 className="text-white font-black uppercase italic tracking-widest text-sm flex items-center gap-2">
                <Zap size={18} className="text-emerald-400" /> Avaliação & Outros
              </h3>
            </div>
            <div className="p-0">
              {[
                { label: 'PTAM (Parecer Técnico)', value: 'Variável', extra: 'Consultar tabela oficial' },
                { label: 'Parecer por Escrito', value: '1 Aluguel', extra: 'Valor de mercado' },
                { label: 'Assessoria em Documentação', value: 'Consultar', extra: 'Por ato realizado' },
                { label: 'Diligência Técnica', value: 'R$ 250+', extra: 'Por visita ou ato' }
              ].map((item, i) => (
                <div key={i} className="flex items-center justify-between p-4 border-b border-slate-50 last:border-none group hover:bg-slate-50 transition-colors">
                  <div className="flex flex-col">
                    <span className="text-[10px] font-black uppercase text-slate-500 tracking-widest">{item.label}</span>
                    <span className="text-[8px] font-bold text-slate-400 uppercase italic leading-none">{item.extra}</span>
                  </div>
                  <span className="text-lg font-black text-slate-900 italic uppercase">{item.value}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="p-6 bg-blue-50/50 rounded-2xl border border-blue-100">
          <p className="text-[10px] font-bold text-blue-800 leading-relaxed italic">
            * Nota: Os valores acima são referenciais e baseados na Resolução do CRECI 4ª Região (Bahia). Recomenda-se a formalização de honorários mediante contrato de prestação de serviços. A cobrança de valores inferiores à tabela pode ser considerada infração ética (consultar Resolução COFECI).
          </p>
        </div>
      </div>

      <div className="bg-slate-100 rounded-3xl p-8 text-center border border-slate-200">
        <p className="text-slate-500 font-bold text-xs uppercase tracking-[0.2em] mb-2">Precisa de algo sob medida?</p>
        <h3 className="text-2xl font-black text-slate-900 uppercase italic">Contate nosso setor de <span className="text-blue-600">Enterprise</span></h3>
        <p className="text-slate-500 mt-2">Para empresas com mais de 50 colaboradores e múltiplos tenants.</p>
        <Button variant="link" className="text-blue-600 font-black uppercase tracking-widest mt-4">Falar com Consultor</Button>
      </div>
    </div>
  );
};
