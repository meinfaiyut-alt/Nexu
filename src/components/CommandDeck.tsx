import React from 'react';
import { Compass, Upload, Dices, Unlock, Lock, Minus, Maximize2, Plus } from 'lucide-react';
import { Layer } from '../types';

interface CommandDeckProps {
  isMenuOpen: boolean;
  setIsMenuOpen: (open: boolean) => void;
  isEditMode: boolean;
  setIsEditMode: (edit: boolean) => void;
  handleUploadClick: () => void;
  fileInputRef: React.RefObject<HTMLInputElement>;
  handleFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  handleRerollBackground: () => void;
  currentLayer: Layer;
  updateLayer: (updates: Partial<Layer>) => void;
  newNodeLabel: string;
  setNewNodeLabel: (label: string) => void;
  handleAddNode: (e?: React.MouseEvent | React.KeyboardEvent) => void;
}

export default function CommandDeck({
  isMenuOpen,
  setIsMenuOpen,
  isEditMode,
  setIsEditMode,
  handleUploadClick,
  fileInputRef,
  handleFileChange,
  handleRerollBackground,
  currentLayer,
  updateLayer,
  newNodeLabel,
  setNewNodeLabel,
  handleAddNode,
}: CommandDeckProps) {
  return (
    <div className={`absolute bottom-6 right-6 flex flex-col gap-3 transition-all duration-500 z-40 ${isMenuOpen ? 'w-80' : 'w-auto'} opacity-20 hover:opacity-100`}>
      <div className="bg-black/40 backdrop-blur-md border border-white/10 rounded-lg p-4 flex flex-col gap-4 shadow-2xl hover:bg-black/90 transition-colors duration-500">
        <div className="flex justify-between items-center gap-4">
          <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-white/60 font-bold select-none">
            {isMenuOpen ? <span>Command Deck</span> : <Compass size={14} />}
          </div>
          <div className="flex items-center gap-1">
            {isMenuOpen && (
              <>
                <button onClick={handleUploadClick} className="p-1.5 text-blue-300 hover:text-white hover:bg-blue-500/20 rounded transition-colors" title="Upload Image"><Upload size={14} /></button>
                <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
                <button onClick={handleRerollBackground} className="p-1.5 text-blue-300 hover:text-white hover:bg-blue-500/20 rounded transition-colors" title="Generate/Reroll Visual Anchor"><Dices size={14} /></button>
              </>
            )}
            <button onClick={() => setIsEditMode(!isEditMode)} className={`flex items-center justify-center p-1.5 rounded transition-all duration-300 ${isEditMode ? 'text-white bg-white/10' : 'text-white/40 hover:text-white'}`}>
              {isEditMode ? <Unlock size={14} /> : <Lock size={14} />}
            </button>
            <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="p-1.5 text-white/40 hover:text-white hover:bg-white/10 rounded transition-colors">
              {isMenuOpen ? <Minus size={14} /> : <Maximize2 size={14} />}
            </button>
          </div>
        </div>
        {isMenuOpen && (
          <>  
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-white/40"><Compass size={10} /><span>North Star</span></div>
              <input type="text" value={currentLayer.northStar} onChange={(e) => updateLayer({ northStar: e.target.value })} readOnly={!isEditMode} className="w-full bg-transparent border-b border-white/10 py-1 text-sm font-light focus:outline-none focus:border-white/60 text-white/90" placeholder="Goal for this layer..." />
            </div>
            <div className="flex gap-2">
              <input type="text" value={newNodeLabel} onChange={(e) => setNewNodeLabel(e.target.value)} placeholder="New Node Name" className="flex-1 bg-white/5 border border-white/10 rounded px-2 py-1 text-xs focus:outline-none focus:border-white/40" onKeyDown={(e) => e.key === 'Enter' && handleAddNode(e)} />
              <button onClick={(e) => handleAddNode(e)} disabled={!newNodeLabel} className="bg-white/10 hover:bg-white/20 border border-white/10 rounded px-3 py-1 disabled:opacity-50"><Plus size={14} /></button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
