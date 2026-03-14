import React, { useState } from 'react';
import { 
  X, 
  Compass, 
  Inbox, 
  Zap, 
  CheckCircle2, 
  Send, 
  Layout, 
  Plus, 
  ChevronRight,
  Folder
} from 'lucide-react';
import { Layer, LayerRegistry, LogEntry } from '../types';
import { useNexusSystem, ROOT_ID } from '../hooks/useNexusSystem';

interface LeftContextWindowProps {
  isContextWindowOpen: boolean;
  setIsContextWindowOpen: (open: boolean) => void;
  expandedLeftView: 'none' | 'compass';
  setExpandedLeftView: (view: 'none' | 'compass') => void;
  currentLayer: Layer;
  updateLayer: (updates: Partial<Layer>) => void;
  newSectorInboxText: string;
  setNewSectorInboxText: (text: string) => void;
  handleAddSectorInbox: () => void;
  handleDeployNode: (nodeId: string) => void;
  newWorkbenchName: string;
  setNewWorkbenchName: (name: string) => void;
  handleCreateWorkbench: (name: string) => string;
  registry: LayerRegistry;
  enforceTollbooth: (action: () => void, destinationName?: string) => void;
  jumpToLayer: (layerId: string) => void;
}

export default function LeftContextWindow({
  isContextWindowOpen,
  setIsContextWindowOpen,
  expandedLeftView,
  setExpandedLeftView,
  currentLayer,
  updateLayer,
  newSectorInboxText,
  setNewSectorInboxText,
  handleAddSectorInbox,
  handleDeployNode,
  newWorkbenchName,
  setNewWorkbenchName,
  handleCreateWorkbench,
  registry,
  enforceTollbooth,
  jumpToLayer,
}: LeftContextWindowProps) {
  const [captureText, setCaptureText] = useState('');
  const [localCaptureSuccess, setLocalCaptureSuccess] = useState(false);
  const { appendSystemLog } = useNexusSystem();

  if (!isContextWindowOpen) return null;

  const handleQuickSubmit = () => {
    if (!captureText.trim()) return;
    appendSystemLog(captureText, 'CREATE', ROOT_ID);
    setCaptureText('');
    setLocalCaptureSuccess(true);
    setTimeout(() => setLocalCaptureSuccess(false), 2000);
  };

  const stashedNodes = currentLayer.nodes.filter(n => n.isStashed);
  const workbenches = Object.values(registry).filter(l => l.isWorkbench);

  return (
    <div className={`absolute left-0 top-0 h-full bg-black/80 backdrop-blur-xl border-r border-white/10 transition-all duration-500 z-40 flex flex-col ${expandedLeftView === 'compass' ? 'w-[600px]' : 'w-80'}`}>
      <div className="p-6 flex justify-between items-center border-b border-white/10">
        <div className="flex items-center gap-3">
          <Compass size={18} className="text-blue-400" />
          <span className="text-[10px] uppercase tracking-[0.3em] font-bold text-white/40">Context Window</span>
        </div>
        <button onClick={() => setIsContextWindowOpen(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors text-white/40 hover:text-white">
          <X size={20} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-8">
        {/* SECTOR COMPASS */}
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-[10px] uppercase tracking-widest font-bold text-white/40">Sector Compass</span>
            <button 
              onClick={() => setExpandedLeftView(expandedLeftView === 'compass' ? 'none' : 'compass')}
              className="text-white/20 hover:text-white transition-colors"
            >
              <Layout size={14} />
            </button>
          </div>
          <textarea
            value={currentLayer.compass || ''}
            onChange={(e) => updateLayer({ compass: e.target.value })}
            placeholder="Define the operational boundaries of this sector..."
            className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-sm text-white/80 h-32 focus:outline-none focus:border-blue-500/30 transition-all"
          />
        </div>

        {/* QUICK CAPTURE */}
        <div className="space-y-4">
          <span className="text-[10px] uppercase tracking-widest font-bold text-white/40">Global Quick Capture</span>
          <div className="relative">
            <textarea
              value={captureText}
              onChange={(e) => setCaptureText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleQuickSubmit();
                }
              }}
              placeholder="Instant thought capture..."
              className="w-full bg-blue-500/5 border border-blue-500/20 rounded-xl p-4 pr-12 text-sm text-white/80 h-24 focus:outline-none focus:border-blue-500/50 transition-all"
            />
            <button 
              onClick={handleQuickSubmit}
              disabled={!captureText.trim()}
              className={`absolute bottom-3 right-3 p-2 rounded-lg transition-all ${localCaptureSuccess ? 'bg-green-600 text-white' : 'bg-blue-600 hover:bg-blue-50 text-white disabled:opacity-50'}`}
            >
              {localCaptureSuccess ? <CheckCircle2 size={16} /> : <Zap size={16} />}
            </button>
          </div>
        </div>

        {/* SECTOR INBOX */}
        <div className="space-y-4">
          <span className="text-[10px] uppercase tracking-widest font-bold text-white/40">Sector Inbox</span>
          <div className="flex gap-2">
            <input
              type="text"
              value={newSectorInboxText}
              onChange={(e) => setNewSectorInboxText(e.target.value)}
              placeholder="Drop a note here..."
              className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-blue-500/30"
              onKeyDown={(e) => e.key === 'Enter' && handleAddSectorInbox()}
            />
            <button 
              onClick={handleAddSectorInbox}
              disabled={!newSectorInboxText.trim()}
              className="p-2 bg-white/10 hover:bg-white/20 disabled:opacity-50 rounded-xl text-white transition-all"
            >
              <Send size={18} />
            </button>
          </div>
          <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
            {(registry[currentLayer.id]?.layerInbox || []).map((entry) => (
              <div key={entry.id} className="bg-white/5 border border-white/10 rounded-lg p-3 text-xs text-white/60">
                {entry.content || entry.message}
              </div>
            ))}
          </div>
        </div>

        {/* STASHED NODES */}
        {stashedNodes.length > 0 && (
          <div className="space-y-4">
            <span className="text-[10px] uppercase tracking-widest font-bold text-white/40">Stashed Nodes ({stashedNodes.length})</span>
            <div className="space-y-2">
              {stashedNodes.map((node) => (
                <div key={node.id} className="flex items-center justify-between bg-white/5 border border-white/10 rounded-lg p-3 group">
                  <span className="text-xs text-white/80">{node.label}</span>
                  <button 
                    onClick={() => handleDeployNode(node.id)}
                    className="p-1.5 bg-blue-500/20 text-blue-400 rounded opacity-0 group-hover:opacity-100 transition-all"
                    title="Deploy to Canvas"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* WAR ROOMS / WORKBENCHES */}
        <div className="space-y-4 pb-12">
          <span className="text-[10px] uppercase tracking-widest font-bold text-white/40">War Rooms</span>
          <div className="flex gap-2">
            <input
              type="text"
              value={newWorkbenchName}
              onChange={(e) => setNewWorkbenchName(e.target.value)}
              placeholder="New War Room Name..."
              className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-blue-500/30"
            />
            <button 
              onClick={() => {
                const id = handleCreateWorkbench(newWorkbenchName);
                setNewWorkbenchName('');
                enforceTollbooth(() => jumpToLayer(id), newWorkbenchName);
              }}
              disabled={!newWorkbenchName.trim()}
              className="p-2 bg-white/10 hover:bg-white/20 disabled:opacity-50 rounded-xl text-white transition-all"
            >
              <Plus size={18} />
            </button>
          </div>
          <div className="space-y-2">
            {workbenches.map((bench) => (
              <div 
                key={bench.id} 
                onClick={() => enforceTollbooth(() => jumpToLayer(bench.id), bench.name)}
                className="flex items-center justify-between bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg p-3 cursor-pointer group transition-all"
              >
                <div className="flex items-center gap-3">
                  <Folder size={14} className="text-amber-400" />
                  <span className="text-xs text-white/80">{bench.name}</span>
                </div>
                <ChevronRight size={14} className="text-white/20 group-hover:text-white transition-colors" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
