
export interface ONRStatusResponse {
  protocolo: string;
  status: string;
  dataAtualizacao: string;
  observacoes?: string;
  etapaAtual: string;
}

export const checkONRProtocolStatus = async (protocolo: string, token?: string): Promise<ONRStatusResponse> => {
  const actualToken = token || import.meta.env.VITE_ONR_TOKEN;
  const baseUrl = import.meta.env.VITE_ONR_API_URL || "https://api.registradores.onr.org.br";

  if (!actualToken) {
    // Mock implementation if no token provided
    console.warn("VITE_ONR_TOKEN not found. Using mock data for ONR status check.");
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const statuses = [
      "Em Análise",
      "Aguardando Pagamento",
      "Exigência Cumprida",
      "Em Registro",
      "Finalizado"
    ];
    
    return {
      protocolo,
      status: statuses[Math.floor(Math.random() * statuses.length)],
      dataAtualizacao: new Date().toISOString(),
      etapaAtual: "Análise Técnica",
      observacoes: "Protocolo em processamento normal via barramento SAEC/ONR."
    };
  }

  // Real API Call (Example structure based on SAEC/ONR patterns)
  try {
    const response = await fetch(`${baseUrl}/v1/protocolo/${protocolo}/status`, {
      headers: {
        'Authorization': `Bearer ${actualToken}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      throw new Error(`ONR API Error: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Failed to fetch ONR status:", error);
    throw error;
  }
};

export interface ONRMatriculaResponse {
  numero: string;
  cartorio: string;
  situacao: string;
  averbacoes: number;
  dataUltimaAtualizacao: string;
  temPendencias: boolean;
}

export const checkONRMatriculaStatus = async (matricula: string, cartorio: string, token?: string): Promise<ONRMatriculaResponse> => {
  const actualToken = token || import.meta.env.VITE_ONR_TOKEN;
  const baseUrl = import.meta.env.VITE_ONR_API_URL || "https://api.registradores.onr.org.br";

  if (!actualToken) {
    // Mock
    await new Promise(resolve => setTimeout(resolve, 2000));
    return {
      numero: matricula,
      cartorio: cartorio || "1º Registro de Imóveis",
      situacao: "Regular",
      averbacoes: 3,
      dataUltimaAtualizacao: new Date().toISOString(),
      temPendencias: false
    };
  }

  try {
    const response = await fetch(`${baseUrl}/v1/matricula/status`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${actualToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ matricula, cartorio })
    });

    if (!response.ok) {
      throw new Error(`ONR Matrícula Error: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Failed to fetch ONR Matrícula status:", error);
    throw error;
  }
};

export const buscarDadosRegistrais = async (endpoint: string) => {
  const token = import.meta.env.VITE_ONR_TOKEN;
  const baseUrl = import.meta.env.VITE_ONR_API_URL || "https://api.registradores.onr.org.br";

  try {
    const response = await fetch(`${baseUrl}/v1/${endpoint}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) throw new Error('Erro na comunicação com o ONR');

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Falha ao buscar dados:', error);
    throw error;
  }
};
