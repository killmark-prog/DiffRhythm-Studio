
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const suggestLyricsAndStyle = async (prompt: string): Promise<{ lyrics: string; style: string; bpm: number }> => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: `You are an expert music producer for the DiffRhythm2 AI model.
    Generate a song structure based on: "${prompt}".
    
    CRITICAL RULES FOR DIFFRHYTHM2:
    1. LYRICS: Do NOT use timestamps (e.g., [00:12]). Use section markers ONLY: [verse], [chorus], [bridge].
    2. STYLE: Must be a rich, descriptive string (50-150 chars). Format: "Genre, Mood, Instrumentation, Production Quality".
       Example: "Indie rock with jangly guitars, melancholic vocals, lo-fi drum production, dreamy atmosphere"
    
    Generate lyrics that are approximately 1-2 minutes long.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          lyrics: { 
            type: Type.STRING,
            description: "Lyrics with [verse]/[chorus] markers. NO TIMESTAMPS."
          },
          style: { 
            type: Type.STRING, 
            description: "Rich descriptive style prompt (Genre, Mood, Instruments)"
          },
          bpm: { type: Type.NUMBER }
        },
        required: ["lyrics", "style", "bpm"]
      }
    }
  });

  try {
    const jsonStr = response.text?.trim();
    if (!jsonStr) throw new Error("Empty response");
    return JSON.parse(jsonStr);
  } catch (e) {
    // Fallback if parsing fails
    return {
      lyrics: "[verse]\nIn the silence of the code\nWe write the future line by line\n\n[chorus]\nDiffRhythm calling out\nTo generate the sound divine",
      style: "Cinematic electronic, synthesizer pads, futuristic atmosphere, clean production",
      bpm: 120
    };
  }
};
