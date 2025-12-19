
import React from 'react';
import { Play, Pause, Download, Trash2, Share2 } from 'lucide-react';
import { Track } from '../types';

interface AudioCardProps {
  track: Track;
  isActive: boolean;
  onPlay: () => void;
  onDelete: () => void;
}

const AudioCard: React.FC<AudioCardProps> = ({ track, isActive, onPlay, onDelete }) => {
  return (
    <div className={`group relative p-5 rounded-2xl transition-all duration-300 border ${
      isActive 
        ? 'bg-zinc-800/90 border-emerald-500/50 shadow-[0_0_30px_rgba(16,185,129,0.1)]' 
        : 'bg-zinc-900/40 border-zinc-800 hover:border-zinc-700 hover:bg-zinc-900/60'
    }`}>
      <div className="flex items-center gap-4">
        <button 
          onClick={onPlay}
          className={`flex-shrink-0 w-14 h-14 rounded-full flex items-center justify-center cursor-pointer transition-all duration-300 active:scale-95 ${
            isActive 
              ? 'bg-emerald-500 text-black shadow-lg shadow-emerald-500/20' 
              : 'bg-zinc-800 text-zinc-400 group-hover:bg-zinc-700 group-hover:text-white'
          }`}
        >
          {isActive ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="ml-1" />}
        </button>
        
        <div className="flex-1 min-w-0">
          <h4 className={`font-bold truncate text-base ${isActive ? 'text-emerald-400' : 'text-zinc-100'}`}>
            {track.title}
          </h4>
          <div className="flex items-center gap-2 mt-1">
             <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 border border-zinc-700">
               {track.bpm} BPM
             </span>
             <span className="text-xs text-zinc-500 truncate">{track.style}</span>
          </div>
        </div>
      </div>
      
      {/* Waveform Visualization */}
      <div className="mt-5 flex items-center gap-[3px] h-10 px-1">
        {track.waveform.map((val, i) => (
          <div 
            key={i} 
            className={`flex-1 rounded-full transition-all duration-300 ${
              isActive 
                ? 'bg-emerald-500' 
                : 'bg-zinc-800 group-hover:bg-zinc-700'
            }`}
            style={{ 
              height: `${Math.max(15, val)}%`,
              opacity: isActive ? 1 : 0.7 
            }}
          />
        ))}
      </div>

      <div className="flex justify-between items-center mt-4 pt-4 border-t border-zinc-800/50">
        <span className="text-[10px] font-mono text-zinc-600">{track.duration}</span>
        
        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity translate-y-1 group-hover:translate-y-0 duration-300">
          <button className="p-1.5 text-zinc-500 hover:text-white hover:bg-zinc-800 rounded-lg transition-all" title="Download">
            <Download size={14} />
          </button>
          <button 
            onClick={(e) => { e.stopPropagation(); onDelete(); }}
            className="p-1.5 text-zinc-500 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-all" 
            title="Delete"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default AudioCard;
