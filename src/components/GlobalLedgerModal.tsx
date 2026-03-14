import React from 'react';
import { useNexusSystem } from '../hooks/useNexusSystem';

interface GlobalLedgerModalProps {
  onClose: () => void;
}

export const GlobalLedgerModal: React.FC<GlobalLedgerModalProps> = ({ onClose }) => {
  // Pull the timeline, the edit function, and the teleport function from the God Hook
  const { globalTimeline, editSystemLog, jumpToLayer } = useNexusSystem();

  return (
    <div className="absolute inset-0 bg-black/90 z-50 overflow-y-auto p-8">
      <div className="flex justify-between items-center mb-6 max-w-3xl mx-auto">
        <h2 className="text-2xl text-white font-bold tracking-widest">THE GLOBAL LEDGER</h2>
        <button onClick={onClose} className="text-white/50 hover:text-white">Close</button>
      </div>
      
      <div className="max-w-3xl mx-auto space-y-4">
        {globalTimeline.length === 0 ? (
          <div className="text-center py-20 border-2 border-dashed border-white/5 rounded-2xl">
            <p className="text-white/20 uppercase tracking-[0.5em] text-sm">The Ledger is Empty</p>
          </div>
        ) : (
          globalTimeline.map((log) => (
            <div key={log.id} className="group bg-white/5 border border-white/10 rounded-xl p-4 hover:border-blue-500/30 transition-all relative">
              <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-3">
                  <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold tracking-tighter ${
                    log.actionTag === 'CREATE' ? 'bg-emerald-500/20 text-emerald-400' :
                    log.actionTag === 'DELETE' ? 'bg-red-500/20 text-red-400' :
                    log.actionTag === 'MOVE' ? 'bg-blue-500/20 text-blue-400' :
                    'bg-white/10 text-white/40'
                  }`}>
                    {log.actionTag || 'LOG'}
                  </span>
                  <span className="text-[10px] text-white/20 font-mono">
                    {log.timestamp ? new Date(Number(log.timestamp)).toLocaleString() : 'Unknown Time'}
                  </span>
                </div>
                
                {log.layerId && (
                  <button 
                    onClick={() => {
                      jumpToLayer(log.layerId!);
                      onClose();
                    }}
                    className="text-[9px] uppercase font-bold tracking-widest text-blue-400 hover:text-blue-300 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    Jump to Origin
                  </button>
                )}
              </div>
              
              <input 
                type="text"
                value={log.content || log.message}
                onChange={(e) => editSystemLog(log.id, e.target.value)}
                className="w-full bg-transparent text-sm text-white/80 focus:outline-none focus:border-b border-blue-500/50 pb-1"
              />
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default GlobalLedgerModal;
