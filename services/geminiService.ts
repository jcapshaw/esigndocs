
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzeSignatureLines = async (imageBase64: string): Promise<any[]> => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: 'image/jpeg',
            data: imageBase64,
          },
        },
        {
          text: "Identify all possible signature lines or fields where a user might need to sign or date. Return a list of JSON objects with 'x', 'y', 'width', 'height' (all as percentages of the total image size, 0-100) and 'type' (either 'signature', 'date', or 'initial'). Focus on horizontal lines with labels like 'Signature', 'Date', 'Signed by', etc."
        }
      ]
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            x: { type: Type.NUMBER },
            y: { type: Type.NUMBER },
            width: { type: Type.NUMBER },
            height: { type: Type.NUMBER },
            type: { type: Type.STRING },
          },
          required: ["x", "y", "width", "height", "type"]
        }
      }
    }
  });

  try {
    return JSON.parse(response.text || '[]');
  } catch (e) {
    console.error("Failed to parse AI response", e);
    return [];
  }
};
