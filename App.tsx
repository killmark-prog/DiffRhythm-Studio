
import React, { useState, useEffect } from 'react';
import { 
  Music, 
  Settings2, 
  Mic2, 
  Sparkles, 
  Play, 
  Pause,
  Square, 
  Wand2, 
  Plus, 
  History,
  AlertCircle,
  Loader2,
  ChevronRight,
  Wifi,
  WifiOff,
  Terminal,
  Copy,
  Check,
  HelpCircle,
  X
} from 'lucide-react';
import { RhythmParams, GenerationParams, Track, GenerationStatus } from './types';
import { suggestLyricsAndStyle } from './services/geminiService';
import { generateAudioLocally, checkBackendStatus, getCliCommand } from './services/diffRhythmService';
import RhythmGrid from './components/RhythmGrid';
import AudioCard from './components/AudioCard';

const INITIAL_RHYTHM: RhythmParams = {
  bpm: 128,
  timeSignature: "4/4",
  complexity: 65,
  syncopation: 40
};

const STYLE_PRESETS = [
  "Lofi Hip Hop", "Synthwave", "Cinematic Orchestral", "Dark Techno", "Ambient", "J-Pop", "Jazz Hop"
];

const App: React.FC = () => {
  const [params, setParams] = useState<GenerationParams>({
    lyrics: "",
    style: "Lofi Hip Hop",
    prompt: "",
    rhythm: INITIAL_RHYTHM
  });

  const [tracks, setTracks] = useState<Track[]>([]);
  const [activeTrackId, setActiveTrackId] = useState<string | null>(null);
  const [status, setStatus] = useState<GenerationStatus>(GenerationStatus.IDLE);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isBackendOnline, setIsBackendOnline] = useState<boolean | null>(null);
  const [showDebug, setShowDebug] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [copied, setCopied] = useState(false);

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
        waveform: Array.from({ length: 40 }, () => Math.random() * 90 + 10)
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
      setStatus(GenerationStatus.ERROR);
    }
  };

  const copyCommand = () => {
    navigator.clipboard.writeText(getCliCommand(params));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#050505] text-zinc-100 font-sans">
      {/* Help Modal */}
      {showHelp && (
        <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative">
            <button onClick={() => setShowHelp(false)} className="absolute top-4 right-4 text-zinc-500 hover:text-white"><X size={20}/></button>
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Terminal size={20} className="text-emerald-500"/> 
              Bridge Setup
            </h3>
            <p className="text-zinc-400 mb-4 text-sm leading-relaxed">
              To use the "No-CLI" features, you need to run the bridge script in your 
              <span className="font-mono bg-black/50 px-1.5 py-0.5 rounded text-emerald-400 mx-1">DiffRhythm2</span> folder.
            </p>
            <div className="bg-black/50 rounded-lg p-4 border border-zinc-800 mb-6">
              <p className="text-xs text-zinc-500 uppercase font-bold mb-2">1. Create bridge.py</p>
              <code className="text-[10px] text-zinc-400 block font-mono">
                (Paste the bridge code from the chat into bridge.py)
              </code>
              <p className="text-xs text-zinc-500 uppercase font-bold mt-4 mb-2">2. Run the bridge</p>
              <code className="text-sm text-emerald-400 font-mono block bg-black p-2 rounded">
                python bridge.py
              </code>
            </div>
            <button onClick={() => setShowHelp(false)} className="w-full bg-zinc-800 hover:bg-zinc-700 text-white font-medium py-3 rounded-xl transition-colors">
              Got it
            </button>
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
          {/* Debug/Advanced Section (Hidden by default) */}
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
                 <button 
                   onClick={copyCommand}
                   className="absolute top-2 right-2 p-1.5 bg-zinc-800 rounded opacity-0 group-hover:opacity-100 transition-opacity hover:text-emerald-500"
                 >
                   {copied ? <Check size={12} /> : <Copy size={12} />}
                 </button>
              </div>
              <div className="flex items-center gap-2">
                 <div className={`w-2 h-2 rounded-full ${isBackendOnline ? 'bg-emerald-500' : 'bg-red-500'}`}></div>
                 <span className="text-xs text-zinc-400">Bridge Status: {isBackendOnline ? 'Online' : 'Offline'}</span>
              </div>
            </section>
          )}

          {/* AI Prompt */}
          <section>
            <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Sparkles size={14} className="text-emerald-500" />
              Describe your idea
            </label>
            <div className="relative">
              <textarea 
                value={params.prompt}
                onChange={(e) => setParams(p => ({ ...p, prompt: e.target.value }))}
                placeholder="A cyberpunk chase scene in the rain, fast tempo..."
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-4 text-sm focus:ring-1 focus:ring-emerald-500/50 outline-none min-h-[100px] transition-all resize-none placeholder:text-zinc-700"
              />
              <button 
                onClick={handleAIDrive}
                disabled={!params.prompt || status === GenerationStatus.GENERATING}
                className="absolute bottom-3 right-3 p-2 bg-zinc-800/80 hover:bg-zinc-700 text-emerald-500 rounded-lg transition-colors backdrop-blur-sm"
                title="Auto-fill lyrics & style"
              >
                <Wand2 size={16} />
              </button>
            </div>
          </section>

          {/* Lyrics */}
          <section>
            <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3">Lyrics (LRC Format)</label>
            <textarea 
              value={params.lyrics}
              onChange={(e) => setParams(p => ({ ...p, lyrics: e.target.value }))}
              placeholder="[00:00.00] (Instrumental intro)..."
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-4 text-sm focus:ring-1 focus:ring-emerald-500/50 outline-none h-40 font-mono leading-relaxed resize-none text-zinc-300 placeholder:text-zinc-700 custom-scrollbar"
            />
          </section>

          {/* Style */}
          <section>
            <label className="block text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3">Musical Style</label>
            <input 
              type="text"
              value={params.style}
              onChange={(e) => setParams(p => ({ ...p, style: e.target.value }))}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm focus:ring-1 focus:ring-emerald-500/50 outline-none mb-3 placeholder:text-zinc-700"
            />
            <div className="flex flex-wrap gap-2">
              {STYLE_PRESETS.map(style => (
                <button
                  key={style}
                  onClick={() => setParams(p => ({ ...p, style }))}
                  className="px-2.5 py-1 rounded-full bg-zinc-800/50 hover:bg-zinc-800 border border-zinc-800 text-[10px] text-zinc-400 hover:text-emerald-400 transition-colors"
                >
                  {style}
                </button>
              ))}
            </div>
          </section>

          {/* Tempo */}
          <section>
             <div className="flex justify-between items-center mb-3">
               <label className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Tempo</label>
               <span className="text-emerald-500 font-mono text-xs bg-emerald-500/10 px-2 py-0.5 rounded">{params.rhythm.bpm} BPM</span>
             </div>
             <input 
                type="range" min="60" max="200"
                value={params.rhythm.bpm}
                onChange={(e) => setParams(p => ({ ...p, rhythm: { ...p.rhythm, bpm: parseInt(e.target.value) } }))}
                className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
              />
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
                <span>Creating masterpiece...</span>
              </>
            ) : status === GenerationStatus.ERROR ? (
              <span>Generation Failed</span>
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
          <div className="bg-red-500/10 border-b border-red-500/20 px-4 py-2 flex justify-between items-center animate-in slide-in-from-top">
            <div className="flex items-center gap-2 text-red-400 text-xs font-medium">
              <WifiOff size={14} />
              <span>Local Bridge Disconnected. DiffRhythm2 cannot generate audio.</span>
            </div>
            <button onClick={() => setShowHelp(true)} className="text-xs text-red-400 hover:text-red-300 underline underline-offset-2">
              How to fix?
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
                <div className="flex items-center gap-2 mt-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  <p className="text-[10px] text-zinc-400 font-medium uppercase tracking-wider">Now Playing</p>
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
