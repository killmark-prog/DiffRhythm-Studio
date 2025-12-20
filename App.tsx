
import React, { useState, useEffect } from 'react';
import { 
  Music, 
  Settings2, 
  Sparkles, 
  Square, 
  Wand2, 
  Plus, 
  History,
  Loader2,
  ChevronRight,
  WifiOff,
  Terminal,
  Copy,
  Check,
  X,
  Sliders,
  Pause,
  AlertTriangle
} from 'lucide-react';
import { RhythmParams, GenerationParams, Track, GenerationStatus, AdvancedParams } from './types';
import { suggestLyricsAndStyle } from './services/geminiService';
import { generateAudioLocally, checkBackendStatus, getCliCommand } from './services/diffRhythmService';
import RhythmGrid from './components/RhythmGrid';
import AudioCard from './components/AudioCard';

const INITIAL_RHYTHM: RhythmParams = {
  bpm: 120,
  timeSignature: "4/4",
  complexity: 65,
};

const INITIAL_ADVANCED: AdvancedParams = {
  numInferenceSteps: 64, // Good balance for speed
  cfgStrength: 4.0,      // Recommended default
  scheduler: 'midpoint', // CRITICAL for DiffRhythm2
  duration: 95           // Default block length
};

const STYLE_PRESETS = [
  "Lofi Hip Hop, chill beats, jazz samples, vinyl crackle", 
  "Synthwave, retro 80s, analog synths, driving bass", 
  "Cinematic Orchestral, epic strings, dramatic percussion", 
  "Dark Techno, industrial drums, minimal melody, heavy bass", 
  "Acoustic Folk, guitar, intimate vocals, warm production"
];

const PYTHON_BRIDGE_CODE = `
# Save as bridge.py
import json, sys, torch, base64
from flask import Flask, request, jsonify
from flask_cors import CORS
from diffrhythm2.models import DiffusionTransformer, MusicVAE
import soundfile as sf
from io import BytesIO

app = Flask(__name__)
CORS(app)

device = "cuda" if torch.cuda.is_available() else "cpu"
print(f"Loading models on {device}...")
model = DiffusionTransformer.from_pretrained("ASLP-lab/DiffRhythm2", device=device)
vae = MusicVAE.from_pretrained("ASLP-lab/DiffRhythm2", device=device)

@app.route('/status', methods=['GET'])
def status(): return "OK", 200

@app.route('/generate', methods=['POST'])
def generate():
    data = request.json
    try:
        print(f"Generating: {data.get('style_prompt')[:30]}...")
        # Inference logic
        lyrics_tok = model.tokenizer.encode(data['lyrics'])
        style_tok = model.style_encoder.encode(data['style_prompt'])
        
        # Determine frames (48kHz, 5Hz VAE = 240 samples/frame)
        max_frames = (data.get('duration', 95) * 48000) // 240
        z0 = torch.randn(1, max_frames, model.latent_dim, device=device)
        
        latent = model.generate(
            lyrics=lyrics_tok, style_prompt=style_tok, z_init=z0,
            num_steps=data.get('num_inference_steps', 128),
            cfg_strength=data.get('cfg_strength', 4.0),
            scheduler=data.get('scheduler', 'midpoint')
        )
        audio = vae.decode(latent)
        
        # Convert to WAV
        buf = BytesIO()
        sf.write(buf, audio.cpu().numpy().squeeze(), 48000, format='WAV')
        b64 = base64.b64encode(buf.getvalue()).decode('utf-8')
        
        return jsonify({"status": "success", "audio": b64, "duration_seconds": data.get('duration', 95)})
    except Exception as e:
        print(e)
        return jsonify({"status": "error", "error": str(e)}), 500

if __name__ == '__main__':
    app.run(port=5000)
`;

const App: React.FC = () => {
  const [params, setParams] = useState<GenerationParams>({
    lyrics: "",
    style: "Lofi Hip Hop, chill beats, jazz samples",
    prompt: "",
    rhythm: INITIAL_RHYTHM,
    advanced: INITIAL_ADVANCED
  });

  const [tracks, setTracks] = useState<Track[]>([]);
  const [activeTrackId, setActiveTrackId] = useState<string | null>(null);
  const [status, setStatus] = useState<GenerationStatus>(GenerationStatus.IDLE);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isBackendOnline, setIsBackendOnline] = useState<boolean | null>(null);
  const [showDebug, setShowDebug] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  useEffect(() => {
    const check = async () => {
      const online = await checkBackendStatus();
      setIsBackendOnline(online);
    };
    check();
    const interval = setInterval(check, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem('dr_tracks');
    if (saved) setTracks(JSON.parse(saved));
  }, []);

  useEffect(() => {
    localStorage.setItem('dr_tracks', JSON.stringify(tracks));
  }, [tracks]);

  const handleGenerate = async () => {
    if (!params.lyrics && !params.prompt) return;
    setStatus(GenerationStatus.GENERATING);
    try {
      const result = await generateAudioLocally(params);
      const newTrack: Track = {
        id: Date.now().toString(),
        title: params.prompt ? (params.prompt.slice(0, 30)) : "New Creation",
        lyrics: params.lyrics,
        style: params.style,
        bpm: params.rhythm.bpm,
        duration: result.duration,
        createdAt: new Date(),
        audioUrl: result.audioUrl,
        waveform: Array.from({ length: 40 }, () => Math.random() * 90 + 10),
        metadata: {
          steps: params.advanced.numInferenceSteps,
          scheduler: params.advanced.scheduler
        }
      };
      setTracks(prev => [newTrack, ...prev]);
      setStatus(GenerationStatus.SUCCESS);
      setTimeout(() => setStatus(GenerationStatus.IDLE), 2000);
    } catch (error) {
      console.error(error);
      setStatus(GenerationStatus.ERROR);
      setTimeout(() => setStatus(GenerationStatus.IDLE), 4000);
    }
  };

  const handleAIDrive = async () => {
    if (!params.prompt) return;
    setStatus(GenerationStatus.GENERATING);
    try {
      const suggestion = await suggestLyricsAndStyle(params.prompt);
      setParams(prev => ({
        ...prev,
        lyrics: suggestion.lyrics,
        style: suggestion.style,
        rhythm: { ...prev.rhythm, bpm: suggestion.bpm }
      }));
      setStatus(GenerationStatus.IDLE);
    } catch (error) {
      console.error(error);
      setStatus(GenerationStatus.ERROR);
    }
  };

  const copyBridgeCode = () => {
    navigator.clipboard.writeText(PYTHON_BRIDGE_CODE);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#050505] text-zinc-100 font-sans">
      {/* Help Modal */}
      {showHelp && (
        <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl relative max-h-[90vh] flex flex-col">
            <button onClick={() => setShowHelp(false)} className="absolute top-4 right-4 text-zinc-500 hover:text-white"><X size={20}/></button>
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Terminal size={20} className="text-emerald-500"/> 
              Local Bridge Setup
            </h3>
            <p className="text-zinc-400 mb-4 text-sm leading-relaxed">
              DiffRhythm2 requires a local Python backend with GPU support.
            </p>
            <div className="bg-black/50 rounded-lg border border-zinc-800 flex-1 overflow-hidden flex flex-col min-h-0">
              <div className="flex justify-between items-center px-4 py-2 border-b border-zinc-800 bg-zinc-900/50">
                <span className="text-xs font-mono text-zinc-500">bridge.py</span>
                <button onClick={copyBridgeCode} className="flex items-center gap-1.5 text-xs text-emerald-500 hover:text-emerald-400">
                  {copied ? <Check size={12}/> : <Copy size={12}/>}
                  {copied ? 'Copied' : 'Copy Code'}
                </button>
              </div>
              <div className="overflow-y-auto p-4 custom-scrollbar">
                <pre className="text-[10px] text-zinc-400 font-mono leading-relaxed whitespace-pre-wrap">
                  {PYTHON_BRIDGE_CODE}
                </pre>
              </div>
            </div>
            <div className="mt-6 flex justify-end">
              <button onClick={() => setShowHelp(false)} className="bg-zinc-800 hover:bg-zinc-700 text-white font-medium px-6 py-2 rounded-xl transition-colors text-sm">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sidebar Controls */}
      <aside className={`${isSidebarOpen ? 'w-96' : 'w-0'} transition-all duration-500 border-r border-zinc-800 bg-zinc-900/40 flex flex-col overflow-hidden backdrop-blur-md`}>
        <div className="p-6 border-b border-zinc-800 flex justify-between items-center bg-black/20 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(16,185,129,0.3)]">
              <Music size={18} className="text-black" />
            </div>
            <h1 className="font-bold text-xl tracking-tight">DiffRhythm<span className="text-emerald-500">2</span></h1>
          </div>
          <button onClick={() => setShowDebug(!showDebug)} className={`transition-colors ${showDebug ? 'text-emerald-500' : 'text-zinc-500 hover:text-zinc-300'}`}>
            <Settings2 size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar">
          {/* Debug/Advanced Section */}
          {showDebug && (
            <section className="bg-black/40 rounded-xl p-4 border border-zinc-800 animate-in slide-in-from-top-4 fade-in">
              <div className="flex items-center gap-2 text-zinc-400 mb-3">
                <Terminal size={14} />
                <span className="text-[10px] font-bold uppercase tracking-widest">Developer Mode</span>
              </div>
              <div className="group relative bg-black rounded-lg p-3 border border-zinc-800 mb-3">
                 <code className="text-[10px] text-zinc-500 break-all block leading-tight font-mono">
                   {getCliCommand(params)}
                 </code>
              </div>
              <div className="flex items-center gap-2">
                 <div className={`w-2 h-2 rounded-full ${isBackendOnline ? 'bg-emerald-500' : 'bg-red-500'}`}></div>
                 <span className="text-xs text-zinc-400">Bridge: {isBackendOnline ? 'Online' : 'Offline'}</span>
              </div>
            </section>
          )}

          {/* AI Prompt */}
          <section>
            <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Sparkles size={14} className="text-emerald-500" />
              Idea to Song
            </label>
            <div className="relative">
              <textarea 
                value={params.prompt}
                onChange={(e) => setParams(p => ({ ...p, prompt: e.target.value }))}
                placeholder="A cyberpunk chase scene in the rain, fast tempo, heavy bass..."
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-4 text-sm focus:ring-1 focus:ring-emerald-500/50 outline-none min-h-[100px] transition-all resize-none placeholder:text-zinc-700"
              />
              <button 
                onClick={handleAIDrive}
                disabled={!params.prompt || status === GenerationStatus.GENERATING}
                className="absolute bottom-3 right-3 p-2 bg-zinc-800/80 hover:bg-zinc-700 text-emerald-500 rounded-lg transition-colors backdrop-blur-sm disabled:opacity-50"
                title="Auto-fill lyrics & style"
              >
                <Wand2 size={16} />
              </button>
            </div>
          </section>

          {/* Lyrics */}
          <section>
            <div className="flex justify-between items-center mb-3">
              <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider">Lyrics</label>
              <span className="text-[10px] text-emerald-500/70 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
                Use [verse] / [chorus]
              </span>
            </div>
            <textarea 
              value={params.lyrics}
              onChange={(e) => setParams(p => ({ ...p, lyrics: e.target.value }))}
              placeholder="[verse]&#10;Write your lines here&#10;No timestamps needed..."
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-4 text-sm focus:ring-1 focus:ring-emerald-500/50 outline-none h-40 font-mono leading-relaxed resize-none text-zinc-300 placeholder:text-zinc-700 custom-scrollbar"
            />
          </section>

          {/* Style */}
          <section>
            <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3">Musical Style</label>
            <textarea 
              value={params.style}
              onChange={(e) => setParams(p => ({ ...p, style: e.target.value }))}
              placeholder="Genre, Mood, Instrumentation..."
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:ring-1 focus:ring-emerald-500/50 outline-none mb-3 placeholder:text-zinc-700 min-h-[80px] resize-none"
            />
            <div className="flex flex-col gap-2">
              {STYLE_PRESETS.map((preset, i) => (
                <button
                  key={i}
                  onClick={() => setParams(p => ({ ...p, style: preset }))}
                  className="text-left px-3 py-2 rounded-lg bg-zinc-800/30 hover:bg-zinc-800 border border-zinc-800/50 text-[10px] text-zinc-400 hover:text-zinc-200 transition-colors truncate"
                >
                  {preset.split(',')[0]}
                </button>
              ))}
            </div>
          </section>

          {/* Advanced Settings Accordion */}
          <section className="border-t border-zinc-800/50 pt-4">
            <button 
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="flex items-center gap-2 text-xs font-semibold text-zinc-500 uppercase tracking-wider w-full hover:text-zinc-300 transition-colors mb-3"
            >
              <Sliders size={14} />
              <span>Model Configuration</span>
              <ChevronRight size={14} className={`ml-auto transition-transform ${showAdvanced ? 'rotate-90' : ''}`} />
            </button>
            
            {showAdvanced && (
              <div className="space-y-5 animate-in slide-in-from-top-2 fade-in duration-200">
                
                {/* Steps */}
                <div>
                   <div className="flex justify-between items-center mb-2">
                     <label className="text-xs text-zinc-400">Inference Steps</label>
                     <span className="text-emerald-500 font-mono text-xs">{params.advanced.numInferenceSteps}</span>
                   </div>
                   <input 
                      type="range" min="32" max="256" step="16"
                      value={params.advanced.numInferenceSteps}
                      onChange={(e) => setParams(p => ({ ...p, advanced: { ...p.advanced, numInferenceSteps: parseInt(e.target.value) } }))}
                      className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                    />
                    <p className="text-[10px] text-zinc-600 mt-1">Higher = better quality, slower speed.</p>
                </div>

                {/* CFG */}
                <div>
                   <div className="flex justify-between items-center mb-2">
                     <label className="text-xs text-zinc-400">Guidance Scale (CFG)</label>
                     <span className="text-emerald-500 font-mono text-xs">{params.advanced.cfgStrength.toFixed(1)}</span>
                   </div>
                   <input 
                      type="range" min="1" max="7.5" step="0.1"
                      value={params.advanced.cfgStrength}
                      onChange={(e) => setParams(p => ({ ...p, advanced: { ...p.advanced, cfgStrength: parseFloat(e.target.value) } }))}
                      className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                    />
                     <p className="text-[10px] text-zinc-600 mt-1">Adherence to style prompt.</p>
                </div>

                {/* Scheduler */}
                <div>
                   <label className="text-xs text-zinc-400 block mb-2">Scheduler</label>
                   <div className="grid grid-cols-3 gap-2">
                     {['midpoint', 'euler', 'rk4'].map(s => (
                       <button
                        key={s}
                        onClick={() => setParams(p => ({ ...p, advanced: { ...p.advanced, scheduler: s as any } }))}
                        className={`text-[10px] py-1.5 rounded border capitalize ${
                          params.advanced.scheduler === s 
                            ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400' 
                            : 'bg-zinc-900 border-zinc-800 text-zinc-500 hover:border-zinc-700'
                        }`}
                       >
                         {s}
                       </button>
                     ))}
                   </div>
                   {params.advanced.scheduler === 'euler' && (
                     <div className="flex items-center gap-1.5 mt-2 text-[10px] text-yellow-500/80">
                       <AlertTriangle size={10} />
                       <span>Euler may cause distortion</span>
                     </div>
                   )}
                </div>

                 {/* Duration */}
                <div>
                   <div className="flex justify-between items-center mb-2">
                     <label className="text-xs text-zinc-400">Target Duration</label>
                     <span className="text-emerald-500 font-mono text-xs">{params.advanced.duration}s</span>
                   </div>
                   <div className="grid grid-cols-2 gap-2">
                      <button 
                        onClick={() => setParams(p => ({...p, advanced: {...p.advanced, duration: 95}}))}
                        className={`text-xs py-2 rounded-lg border ${params.advanced.duration === 95 ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400' : 'bg-zinc-800 border-zinc-700 text-zinc-400'}`}
                      >
                        Short (1:35)
                      </button>
                      <button 
                        onClick={() => setParams(p => ({...p, advanced: {...p.advanced, duration: 285}}))}
                        className={`text-xs py-2 rounded-lg border ${params.advanced.duration === 285 ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400' : 'bg-zinc-800 border-zinc-700 text-zinc-400'}`}
                      >
                        Long (4:45)
                      </button>
                   </div>
                </div>

              </div>
            )}
          </section>

        </div>

        <div className="p-6 bg-black/40 border-t border-zinc-800 shrink-0 backdrop-blur-md">
          <button 
            onClick={handleGenerate}
            disabled={status === GenerationStatus.GENERATING || (!params.lyrics && !params.prompt)}
            className={`w-full py-4 font-bold rounded-xl transition-all active:scale-[0.98] flex items-center justify-center gap-3 shadow-lg ${
              status === GenerationStatus.ERROR 
                ? 'bg-red-500/10 text-red-500 border border-red-500/50' 
                : 'bg-gradient-to-r from-emerald-500 to-emerald-400 text-black hover:brightness-110 shadow-emerald-500/20'
            } disabled:opacity-50 disabled:grayscale`}
          >
            {status === GenerationStatus.GENERATING ? (
              <>
                <Loader2 className="animate-spin" size={20} />
                <span>Generating...</span>
              </>
            ) : status === GenerationStatus.ERROR ? (
              <span>Error - Check Bridge</span>
            ) : (
              <>
                <Plus size={20} />
                <span>Generate Track</span>
              </>
            )}
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col relative overflow-hidden bg-gradient-to-br from-[#0a0a0a] to-black">
        {/* Connection Warning Banner */}
        {isBackendOnline === false && (
          <div className="bg-red-500/10 border-b border-red-500/20 px-4 py-2 flex justify-between items-center animate-in slide-in-from-top z-50">
            <div className="flex items-center gap-2 text-red-400 text-xs font-medium">
              <WifiOff size={14} />
              <span>Local Bridge Disconnected.</span>
            </div>
            <button onClick={() => setShowHelp(true)} className="text-xs text-red-400 hover:text-red-300 underline underline-offset-2">
              Setup Guide
            </button>
          </div>
        )}

        {!isSidebarOpen && (
          <button 
            onClick={() => setIsSidebarOpen(true)}
            className="absolute top-6 left-6 z-10 p-3 bg-zinc-900 border border-zinc-800 rounded-full text-emerald-500 shadow-lg hover:scale-110 transition-transform"
          >
            <ChevronRight size={20} />
          </button>
        )}

        <header className="p-8 pb-4">
          <div className="flex justify-between items-end mb-8">
            <div>
              <h2 className="text-3xl font-bold text-white tracking-tight">Studio</h2>
              <p className="text-zinc-500 mt-2">Design, Visualize, Generate.</p>
            </div>
          </div>
          <RhythmGrid 
            bpm={params.rhythm.bpm} 
            complexity={params.rhythm.complexity} 
            isPlaying={activeTrackId !== null}
          />
        </header>

        <section className="flex-1 p-8 overflow-y-auto">
          <div className="flex items-center justify-between mb-6">
             <div className="flex items-center gap-2 text-zinc-400">
               <History size={16} />
               <h3 className="text-sm font-semibold uppercase tracking-wider">Library</h3>
             </div>
             {tracks.length > 0 && (
               <span className="text-xs text-zinc-600 font-mono">{tracks.length} tracks</span>
             )}
          </div>

          {tracks.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-zinc-600 bg-zinc-900/20 border border-dashed border-zinc-800 rounded-3xl group hover:border-zinc-700 transition-colors">
              <div className="w-16 h-16 rounded-full bg-zinc-900 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Music size={24} className="opacity-50" />
              </div>
              <p className="text-sm font-medium">No tracks generated yet</p>
              <p className="text-xs mt-1 text-zinc-500">Fill out the prompt in the sidebar to start.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 pb-20">
              {tracks.map(track => (
                <AudioCard 
                  key={track.id}
                  track={track}
                  isActive={activeTrackId === track.id}
                  onPlay={() => setActiveTrackId(activeTrackId === track.id ? null : track.id)}
                  onDelete={() => setTracks(prev => prev.filter(t => t.id !== track.id))}
                />
              ))}
            </div>
          )}
        </section>

        {/* Player Bar */}
        {activeTrackId && (
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-bottom-10 fade-in duration-300">
            <div className="bg-zinc-900/90 backdrop-blur-xl border border-zinc-700/50 text-white px-6 py-4 rounded-full shadow-2xl flex items-center gap-6 min-w-[400px]">
              <div className="flex-shrink-0 w-12 h-12 bg-emerald-500 rounded-full flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.3)]">
                <Pause size={20} className="fill-black text-black" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm truncate pr-4">{tracks.find(t => t.id === activeTrackId)?.title}</p>
                <div className="flex items-center gap-4 mt-1">
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                    <p className="text-[10px] text-zinc-400 font-medium uppercase tracking-wider">Now Playing</p>
                  </div>
                  {tracks.find(t => t.id === activeTrackId)?.metadata && (
                    <span className="text-[10px] text-zinc-600 font-mono">
                      Steps: {tracks.find(t => t.id === activeTrackId)?.metadata?.steps}
                    </span>
                  )}
                </div>
              </div>
              <div className="h-8 w-px bg-zinc-800"></div>
              <button 
                onClick={() => setActiveTrackId(null)} 
                className="p-2 hover:bg-white/10 rounded-full transition-colors text-zinc-400 hover:text-white"
                title="Stop Playback"
              >
                <Square size={16} fill="currentColor" />
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
