import React, { useState, useEffect } from 'react';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';
import { Checkbox } from './ui/checkbox';
import { Progress } from './ui/progress';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { toast } from 'sonner';
import { ListChecks, Save } from 'lucide-react';

interface ChecklistItem {
  id: string;
  label: string;
  completed: boolean;
}

const defaultChecklists: Record<string, string[]> = {
  usucapiao: [
    'Verificar posse mansa e pacífica (Art. 1.238 CC)',
    'Obter certidões vintenárias e de distribuidores cíveis',
    'Levantamento topográfico georreferenciado',
    'Notificar confrontantes e anuências',
    'Montagem do processo para Registro de Imóveis',
    'Acompanhamento de notas devolutivas'
  ],
  desmembramento: [
    'Análise da viabilidade urbanística e zoneamento',
    'Elaboração de projeto de desdobro de lote',
    'Tramitação e aprovação na Secretaria de Obras',
    'Emissão de diretrizes e certidão de desmembramento',
    'Registro da nova matrícula no Cartório'
  ],
  retificacao: [
    'Identificar divergências entre planta e matrícula',
    'Memorial descritivo assinado por profissional técnico (ART/RRT)',
    'Colher anuência expressa dos confrontantes',
    'Protocolar requerimento de retificação administrativa',
    'Averbação dos novos limites na matrícula'
  ],
  averbacao: [
    'Obtenção do Habite-se da construção na Prefeitura',
    'Certidão Negativa de Débito (CND) do INSS/Receita',
    'Certidão de numeração e logradouro',
    'Cálculo e pagamento de emolumentos cartoriais',
    'Conclusão da averbação na matrícula'
  ],
  unificacao: [
    'Verificar contiguidade dos imóveis',
    'Projeto de unificação assinado por técnico habilitado',
    'Pedido de fusão de matrículas no Cartório',
    'Cancelamento das matrículas antigas',
    'Abertura de matrícula única com nova descrição'
  ],
  prefeitura: [
    'Levantamento da situação fiscal (IPTU)',
    'Adequação técnica ao Plano Diretor local',
    'Protocolo de processo de regularização (Lei da Anistia)',
    'Pagamento de taxas de outorga onerosa',
    'Emissão do Alvará de Regularização'
  ]
};

export const ProcessChecklist = ({ processId, type }: { processId: string; type: string }) => {
  const [items, setItems] = useState<ChecklistItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchChecklist = async () => {
      try {
        const docRef = doc(db, 'processes', processId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data.checklist && data.checklist.length > 0) {
            setItems(data.checklist);
          } else {
            const initialItems = (defaultChecklists[type.toLowerCase()] || defaultChecklists['usucapiao']).map((label, index) => ({
              id: `item-${index}-${Date.now()}`,
              label,
              completed: false
            }));
            setItems(initialItems);
          }
        }
      } catch (err) {
        toast.error("Erro ao carregar checklist");
      } finally {
        setLoading(false);
      }
    };
    fetchChecklist();
  }, [processId, type]);

  const toggleItem = (id: string) => {
    setItems(prev => prev.map(item => 
      item.id === id ? { ...item, completed: !item.completed } : item
    ));
    // Auto-save logic can be added here if desired
  };

  const handleSave = async () => {
    try {
      const docRef = doc(db, 'processes', processId);
      await updateDoc(docRef, { 
        checklist: items,
        updatedAt: new Date().toISOString()
      });
      toast.success("Checklist sincronizado com sucesso!");
    } catch (err) {
      toast.error("Erro ao sincronizar dados");
    }
  };

  const completedCount = items.filter(i => i.completed).length;
  const progress = items.length > 0 ? (completedCount / items.length) * 100 : 0;

  if (loading) return <div className="p-8 text-center text-slate-400 font-black uppercase text-[10px] tracking-widest italic animate-pulse">Sincronizando Etapas...</div>;

  return (
    <Card className="border-none shadow-none bg-transparent">
      <CardHeader className="p-6 pb-0 flex flex-row items-center justify-between">
        <div className="space-y-1">
          <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 italic">
            Checklist de Conformidade
          </CardTitle>
          <div className="flex items-center gap-2">
            <span className="text-xl font-black italic uppercase tracking-tighter text-slate-900">
              {completedCount}/{items.length} <span className="text-blue-600">Tasks</span>
            </span>
          </div>
        </div>
        <Button 
          size="sm" 
          variant="outline" 
          className="h-9 px-4 gap-2 text-[10px] font-black uppercase tracking-widest rounded-xl border-slate-200 shadow-sm" 
          onClick={handleSave}
        >
          <Save size={14} className="text-blue-600" />
          Offline Sync
        </Button>
      </CardHeader>
      <CardContent className="p-6 space-y-6">
        <div className="space-y-2">
          <div className="flex justify-between text-[9px] font-black text-slate-400 uppercase tracking-widest">
            <span>Progress Score</span>
            <span className="text-blue-600">{Math.round(progress)}%</span>
          </div>
          <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-blue-600 transition-all duration-1000 ease-out" style={{ width: `${progress}%` }} />
          </div>
        </div>

        <div className="space-y-2 max-h-[350px] overflow-y-auto custom-scrollbar pr-2">
          {items.map(item => (
            <div 
              key={item.id} 
              className={cn(
                "flex items-center space-x-3 p-4 rounded-2xl transition-all group border border-transparent",
                item.completed ? "bg-slate-50/50" : "bg-white border-slate-100 shadow-sm hover:border-blue-200"
              )}
            >
              <Checkbox 
                id={item.id} 
                checked={item.completed} 
                onCheckedChange={() => toggleItem(item.id)}
                className="w-5 h-5 border-slate-200 rounded-lg data-[state=checked]:bg-blue-600 data-[state=checked]:border-blue-600"
              />
              <label 
                htmlFor={item.id}
                className={cn(
                  "text-[11px] cursor-pointer select-none transition-all flex-1 italic",
                  item.completed ? "text-slate-400 line-through font-medium" : "text-slate-800 font-black uppercase tracking-tight"
                )}
              >
                {item.label}
              </label>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
