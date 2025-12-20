
import { GenerationParams } from "../types";

// The port for your local Python bridge
const BRIDGE_API_URL = "http://localhost:5000"; 

export const checkBackendStatus = async (): Promise<boolean> => {
  try {
    const response = await fetch(`${BRIDGE_API_URL}/status`, { method: 'GET' });
    return response.ok; // Assumes the bridge has a simple health check
  } catch (e) {
    return false;
  }
};

export const generateAudioLocally = async (params: GenerationParams): Promise<{ audioUrl: string, duration: string }> => {
  // Construct payload matching DiffRhythm2 Node_Integration.md specification
  const payload = {
    // DiffRhythm2 specific mappings
    lyrics: params.lyrics,
    style_prompt: params.style,
    
    // Technical parameters
    duration: params.advanced.duration,
    num_inference_steps: params.advanced.numInferenceSteps,
    cfg_strength: params.advanced.cfgStrength,
    scheduler: params.advanced.scheduler,
    seed: Math.floor(Math.random() * 1000000)
  };

  const response = await fetch(`${BRIDGE_API_URL}/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`DiffRhythm2 Bridge Error: ${err}`);
  }

  const result = await response.json();
  
  if (result.status === 'error') {
    throw new Error(result.error || "Unknown generation error");
  }

  // The bridge returns base64 audio in result.audio, or a URL/path
  let finalUrl = "";
  
  if (result.audio) {
    // If base64 is returned directly (as per Node_Integration.md)
    finalUrl = `data:audio/wav;base64,${result.audio}`;
  } else if (result.audio_url) {
    finalUrl = result.audio_url;
  } else {
    throw new Error("No audio data received from bridge");
  }

  // Format duration from seconds (e.g., 95.2 -> "1:35")
  const durSecs = result.duration_seconds || params.advanced.duration;
  const minutes = Math.floor(durSecs / 60);
  const seconds = Math.floor(durSecs % 60);
  const durationStr = `${minutes}:${seconds.toString().padStart(2, '0')}`;

  return {
    audioUrl: finalUrl,
    duration: durationStr
  };
};

export const getCliCommand = (params: GenerationParams): string => {
  return `python inference.py --lyrics_file "input.txt" --style_prompt "${params.style}" --scheduler ${params.advanced.scheduler} --steps ${params.advanced.numInferenceSteps} --cfg ${params.advanced.cfgStrength}`;
};
