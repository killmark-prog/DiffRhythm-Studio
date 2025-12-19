
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const suggestLyricsAndStyle = async (prompt: string): Promise<{ lyrics: string; style: string; bpm: number }> => {
  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: `Generate a song based on: "${prompt}". 
    IMPORTANT: Provide the lyrics in standard LRC format with timestamps (e.g., [00:12.30] Lyric text). 
    Ensure the timestamps are realistic for a song at the suggested BPM.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          lyrics: { 
            type: Type.STRING,
            description: "Lyrics in [mm:ss.xx] LRC format"
          },
          style: { type: Type.STRING },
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
    return {
      lyrics: "[00:00.00] (Instrumental Intro)\n[00:05.00] No lyrics generated.",
      style: "Cinematic",
      bpm: 120
    };
  }
};
