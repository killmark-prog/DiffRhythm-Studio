
import React, { useEffect, useState } from 'react';

interface RhythmGridProps {
  bpm: number;
  complexity: number;
  isPlaying?: boolean;
}

const RhythmGrid: React.FC<RhythmGridProps> = ({ bpm, complexity, isPlaying = false }) => {
  const steps = 16;
  const activeSteps = Math.floor((complexity / 100) * steps);
  const [currentStep, setCurrentStep] = useState(0);

  // Calculate interval based on BPM (16th notes)
  // 60000ms / BPM / 4 (since 16th note is 1/4 of a beat)
  const intervalMs = (60000 / bpm) / 4;

  useEffect(() => {
    let timer: number;
    if (isPlaying) {
      timer = window.setInterval(() => {
        setCurrentStep(s => (s + 1) % steps);
      }, intervalMs);
    } else {
      setCurrentStep(0);
    }
    return () => clearInterval(timer);
  }, [isPlaying, bpm, steps]);
  
  return (
    <div className="bg-zinc-900/30 p-6 rounded-2xl border border-zinc-800/50 backdrop-blur-sm relative overflow-hidden group">
      {/* Background glow effect */}
      <div className={`absolute -top-20 -left-20 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl transition-opacity duration-1000 ${isPlaying ? 'opacity-100' : 'opacity-20'}`} />
      
      <div className="flex justify-between items-center mb-6 relative z-10">
        <div className="flex items-center gap-2">
           <h3 className="text-sm font-medium text-zinc-300 uppercase tracking-wider">Sequencer Visualizer</h3>
           {isPlaying && <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />}
        </div>
        <div className="flex items-center gap-3">
           <div className="h-1.5 w-16 bg-zinc-800 rounded-full overflow-hidden">
             <div 
                className="h-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${complexity}%` }}
             />
           </div>
           <span className="text-xs font-mono text-zinc-500">Density</span>
        </div>
      </div>
      
      <div className="grid grid-cols-8 md:grid-cols-16 gap-1.5 relative z-10">
        {Array.from({ length: steps }).map((_, i) => {
          const isActive = (i * 7) % steps < activeSteps;
          const isDownbeat = i % 4 === 0;
          const isCurrent = isPlaying && currentStep === i;
          
          return (
            <div
              key={i}
              className={`h-12 md:h-16 rounded-sm transition-all duration-100 border relative overflow-hidden ${
                isCurrent 
                  ? 'bg-emerald-400 border-emerald-300 shadow-[0_0_15px_rgba(52,211,153,0.6)] scale-105 z-10' 
                  : isActive 
                    ? 'bg-emerald-900/30 border-emerald-500/30 hover:border-emerald-500/50' 
                    : 'bg-zinc-900/50 border-zinc-800/50'
              } ${isDownbeat && !isCurrent ? 'bg-zinc-800/80' : ''}`}
            >
              {isActive && (
                <div className={`absolute bottom-0 left-0 right-0 bg-emerald-500/20 transition-all duration-300 ${isCurrent ? 'h-full' : 'h-1/3'}`} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default RhythmGrid;
