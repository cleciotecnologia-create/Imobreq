export const manualProvider = {
  async inputData(data: any) {
    // Porta de entrada para verificação humana quando automação falha
    console.log('[Manual Provider] Queueing for human verification...');
    return data;
  }
};
