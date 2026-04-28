import { onrProvider } from './providers/onr.provider';
import { scrapingProvider } from './providers/scraping.provider';
import { manualProvider } from './providers/manual.provider';

export interface MatriculaInfo {
  numero: string;
  cartorio: string;
  proprietario: string;
  situacao: 'regular' | 'irregular' | 'em_analise';
  ultimaAtualizacao: string;
}

export const consultaMatriculaService = {
  async consultar(numero: string, cartorioId: string): Promise<MatriculaInfo> {
    console.log(`[ConsultaMatricula] Iniciando consulta para matrícula ${numero} no cartório ${cartorioId}`);
    
    // Tenta via ONR primeiro (Simulado)
    try {
      const result = await onrProvider.fetchMatricula(numero, cartorioId);
      if (result) return result;
    } catch (e) {
      console.warn('Falha na consulta ONR, tentando scraping...');
    }

    // Fallback para scraping ou manual
    return scrapingProvider.extractData(numero, cartorioId);
  },

  async validarDocumento(file: File): Promise<boolean> {
    // Simulação de validação de OCR/Assinatura
    return new Promise((resolve) => setTimeout(() => resolve(true), 1500));
  }
};
