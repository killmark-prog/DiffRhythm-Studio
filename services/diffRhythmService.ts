
import { GenerationParams } from "../types";

// The port for your local Python bridge (e.g., a simple Flask/FastAPI wrapper)
const BRIDGE_API_URL = "http://localhost:5000"; 

export const checkBackendStatus = async (): Promise<boolean> => {
  try {
    const response = await fetch(`${BRIDGE_API_URL}/status`, { method: 'GET' });
    return response.ok;
  } catch (e) {
    return false;
  }
};

export const generateAudioLocally = async (params: GenerationParams): Promise<{ audioUrl: string, duration: string }> => {
  // We send the parameters that the inference.py script expects
  const payload = {
    lrc_content: params.lyrics,
    style_prompt: params.style,
    bpm: params.rhythm.bpm,
    save_path: `outputs/gen_${Date.now()}.wav`
  };

  const response = await fetch(`${BRIDGE_API_URL}/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`DiffRhythm2 CLI Error: ${err}`);
  }

  const result = await response.json();
  
  return {
    audioUrl: result.audio_url || `${BRIDGE_API_URL}/files/${result.filename}`,
    duration: result.duration || "0:30"
  };
};

export const getCliCommand = (params: GenerationParams): string => {
  // Helper to show the user what command is being run
  const lrcFile = "input.lrc";
  return `python inference.py --lrc_path ${lrcFile} --style_prompt "${params.style}" --bpm ${params.rhythm.bpm} --save_path output.wav`;
};
