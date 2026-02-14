
import { GoogleGenAI } from "@google/genai";

const getAIClient = () => {
  return new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
};

/**
 * Removes unwanted parts from an image.
 * We send the image with the mask (drawn area) and instruct Gemini to fill it.
 */
export async function eraseFromImage(
  base64Image: string, 
  prompt: string = "Remova cuidadosamente os elementos destacados em vermelho e preencha o fundo de forma que pareça natural, mantendo a textura e iluminação originais. O resultado final deve ter as mesmas dimensões da imagem enviada."
): Promise<string> {
  const ai = getAIClient();
  
  // Extract base64 data without the prefix
  const imageData = base64Image.split(',')[1];
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              data: imageData,
              mimeType: 'image/png'
            }
          },
          {
            text: prompt
          }
        ]
      },
      config: {
        // We do not set imageConfig.aspectRatio here to let the model 
        // respect the input image's dimensions and aspect ratio.
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }

    throw new Error("Não foi possível processar a imagem. O modelo não retornou dados visuais.");
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
}
