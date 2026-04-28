import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export const suggestRegularizationType = async (processDescription: string) => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Com base na seguinte descrição de um caso imobiliário, sugira o tipo de regularização mais adequado (Usucapião, Desmembramento, Retificação de Área ou Averbação) e forneça uma breve justificativa profissional.
    
    Descrição do Caso: ${processDescription}`,
    config: {
      systemInstruction: "Você é um especialista em direito imobiliário e regularização fundiária no Brasil. Seu objetivo é analisar casos e dar diagnósticos precisos e breves.",
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          suggestion: { type: Type.STRING, description: "O tipo de regularização sugerido" },
          justification: { type: Type.STRING, description: "Uma justificativa técnica e breve para a sugestão" }
        },
        required: ["suggestion", "justification"]
      }
    }
  });

  return JSON.parse(response.text || '{}');
};

export const analyzeDocument = async (fileName: string, base64Data?: string, mimeType?: string) => {
  const contents: any[] = [{ text: `Analise o seguinte documento imobiliário: ${fileName}. Forneça um resumo dos pontos principais, verifique se o tipo de documento condiz com o nome do arquivo e aponte possíveis problemas, divergências de nomes ou faltas de informação importantes para uma regularização imobiliária.` }];

  if (base64Data && mimeType) {
    contents.push({
      inlineData: {
        data: base64Data,
        mimeType: mimeType
      }
    });
  }

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: { parts: contents },
  });

  return response.text;
};

export const generateLegalDraft = async (type: string, details: any) => {
  const response = await ai.models.generateContent({
    model: "gemini-3.1-pro-preview",
    contents: `Gere um rascunho de petição ou documento administrativo para: ${type}.
    Detalhes do caso: ${JSON.stringify(details)}.
    O documento deve seguir as normas jurídicas brasileiras.`,
  });

  return response.text;
};
