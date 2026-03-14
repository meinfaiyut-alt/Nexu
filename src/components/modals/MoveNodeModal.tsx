import React, { useState, useMemo } from 'react';
import { Truck, X, Map } from 'lucide-react';
import { Node } from '../../types';

interface MoveNodeModalProps {
  moveModalNode: Node;
  setMoveModalNode: (node: Node | null) => void;
  activeLayerId: string;
  moveNodeToLayer: (node: Node, fromLayerId: string, toLayerId: string, reason: string) => void;
  flatRegistry: { type: 'layer' | 'node', id: string, name: string, layerId: string, parentName: string }[];
}

export default function MoveNodeModal({
  moveModalNode,
  setMoveModalNode,
  activeLayerId,
  moveNodeToLayer,
  flatRegistry
}: MoveNodeModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null);
  const [movementReason, setMovementReason] = useState('');

  const searchResults = useMemo(() => {
    if(!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    return flatRegistry.filter(item => item.name.toLowerCase().includes(q));
  }, [searchQuery, flatRegistry]);

  const handleConfirmMove = () => {
    if (selectedLayerId && movementReason.trim()) {
      moveNodeToLayer(moveModalNode, activeLayerId, selectedLayerId, movementReason);
      setMoveModalNode(null);
      setSearchQuery('');
      setSelectedLayerId(null);
      setMovementReason('');
    }
  };

  return (
    <div className="absolute inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
        <div className="bg-neutral-900 border border-white/20 rounded-xl max-w-2xl w-full h-[70vh] flex flex-col shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="p-4 border-b border-white/10 flex items-center gap-3">
                <Truck className="text-white/40" size={20}/>
                <input autoFocus value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Fuzzy find destination layer..."
                    className="flex-1 bg-transparent border-none text-lg text-white focus:outline-none placeholder-white/20"
                />
                <button onClick={() => { setMoveModalNode(null); setSearchQuery(''); setSelectedLayerId(null); }} className="p-2 text-white/40 hover:text-white rounded-lg transition-colors bg-white/5 hover:bg-white/10"><X size={20}/></button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-2 custom-scrollbar">
                {selectedLayerId ? (
                    <div className="p-6 space-y-6 animate-in fade-in slide-in-from-bottom-4">
                        <div className="space-y-2">
                            <span className="text-[10px] uppercase tracking-[0.3em] font-bold text-blue-400">Destination Selected</span>
                            <div className="text-2xl font-bold text-white">{flatRegistry.find(l => l.layerId === selectedLayerId)?.name}</div>
                        </div>
                        
                        <div className="space-y-3">
                            <label className="text-[10px] uppercase tracking-widest font-bold text-white/40">Why is this node moving?</label>
                            <textarea 
                                autoFocus
                                value={movementReason}
                                onChange={(e) => setMovementReason(e.target.value)}
                                placeholder="Provide context for this spatial relocation..."
                                className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-sm text-white focus:outline-none focus:border-blue-500/50 h-32 transition-all"
                            />
                        </div>

                        <div className="flex gap-3">
                            <button 
                                onClick={() => setSelectedLayerId(null)}
                                className="flex-1 bg-white/5 hover:bg-white/10 text-white py-3 rounded-xl font-bold uppercase tracking-widest text-[10px] transition-all"
                            >
                                Back to Search
                            </button>
                            <button 
                                onClick={handleConfirmMove}
                                disabled={!movementReason.trim()}
                                className="flex-[2] bg-blue-600 hover:bg-blue-500 disabled:opacity-30 text-white py-3 rounded-xl font-bold uppercase tracking-widest text-[10px] shadow-lg shadow-blue-600/20 transition-all"
                            >
                                Confirm Relocation
                            </button>
                        </div>
                    </div>
                ) : (
                    <>
                        {!searchQuery.trim() ? (
                            flatRegistry.filter(item => item.type === 'layer').map(item => (
                                <button key={`${item.type}-${item.id}`} onClick={() => setSelectedLayerId(item.layerId)}
                                    className="w-full text-left p-4 hover:bg-white/5 rounded-lg flex flex-col gap-1 transition-colors border border-transparent hover:border-white/5 group"
                                >
                                    <div className="flex items-center gap-2">
                                        <Map size={14} className="text-blue-400"/>
                                        <span className="font-bold text-sm text-white group-hover:text-blue-300 transition-colors">{item.name}</span>
                                    </div>
                                    <span className="text-[10px] text-white/40 uppercase tracking-widest pl-6">Path: {item.parentName}</span>
                                </button>
                            ))
                        ) : searchResults.filter(item => item.type === 'layer').length === 0 ? (
                            <div className="h-full flex items-center justify-center text-white/30 text-sm italic">No destination found.</div>
                        ) : (
                            searchResults.filter(item => item.type === 'layer').map(item => (
                                <button key={`${item.type}-${item.id}`} onClick={() => setSelectedLayerId(item.layerId)}
                                    className="w-full text-left p-4 hover:bg-white/5 rounded-lg flex flex-col gap-1 transition-colors border border-transparent hover:border-white/5 group"
                                >
                                    <div className="flex items-center gap-2">
                                        <Map size={14} className="text-blue-400"/>
                                        <span className="font-bold text-sm text-white group-hover:text-blue-300 transition-colors">{item.name}</span>
                                    </div>
                                    <span className="text-[10px] text-white/40 uppercase tracking-widest pl-6">Path: {item.parentName}</span>
                                </button>
                            ))
                        )}
                    </>
                )}
            </div>
        </div>
    </div>
  );
}
