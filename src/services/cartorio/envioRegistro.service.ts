import { onrProvider } from './providers/onr.provider';

export interface RegistroResponse {
  protocolo: string;
  dataPrevista: string;
  status: string;
}

export const envioRegistroService = {
  async enviarParaRegistro(processId: string, documentos: string[]): Promise<RegistroResponse> {
    console.log(`[EnvioRegistro] Enviando processo ${processId} para registro`);
    
    // Simulação de gateway de envio
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          protocolo: `PROT-${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
          dataPrevista: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          status: 'PRE-PROTOCOLADO'
        });
      }, 2000);
    });
  },

  async cancelarEnvio(protocolo: string): Promise<boolean> {
    return true;
  }
};
