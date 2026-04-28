export const statusProcessoService = {
  async fetchStatus(protocolo: string): Promise<string> {
    const statuses = [
      'DISTRIBUIDO',
      'EM EXAME',
      'AGUARDANDO PAGAMENTO',
      'QUALIFICADO POSITIVAMENTE',
      'RETARDADO/NOTA DEVOLUTIVA',
      'REGISTRADO'
    ];
    
    // Simula uma resposta aleatória de um barramento de cartórios
    return new Promise((resolve) => {
      setTimeout(() => {
        const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];
        resolve(randomStatus);
      }, 800);
    });
  }
};
