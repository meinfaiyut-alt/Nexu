import React from 'react';
import { 
  X, 
  ChevronRight, 
  ExternalLink, 
  Trash2, 
  Clock, 
  Send, 
  Link as LinkIcon,
  Maximize2,
  Minimize2,
  Truck,
  Copy,
  MapPin,
  Save,
  Edit2,
  Plus,
  Hand
} from 'lucide-react';
import { useState } from 'react';
import { Node, LayerRegistry, Portal, LogEntry } from '../types';

interface RightInfoDeckProps {
  isRightDeckOpen: boolean;
  setIsRightDeckOpen: (open: boolean) => void;
  selectedNode: Node | undefined;
  activeDeckNode: { id: string; layerId: string } | null;
  activeLayerId: string;
  isViewingEnvironment: boolean;
  expandedView: 'none' | 'kim' | 'log';
  setExpandedView: (view: 'none' | 'kim' | 'log') => void;
  updateNodeLabel: (id: string, label: string, layerId: string) => void;
  updateNodeData: (id: string, updates: Partial<Node>, layerId: string) => void;
  handleNodeDoubleClick: (node: Node) => void;
  handlePickUp: (node: Node) => void;
  toggleNodeStaged: (nodeId: string, layerId: string) => void;
  registry: LayerRegistry;
  handleSendMirrorToWorkbench: (node: Node, sourceLayerId: string, workbenchId: string) => void;
  handleRemovePortal: (portalId: string) => void;
  newPortalTitle: string;
  setNewPortalTitle: (title: string) => void;
  newPortalUrl: string;
  setNewPortalUrl: (url: string) => void;
  handleAddPortal: () => void;
  enforceTollbooth: (action: () => void, destinationName?: string) => void;
  deleteConfirmId: string | null;
  setDeleteConfirmId: (id: string | null) => void;
  handleDeleteNode: (id: string) => void;
  newLogMessage: string;
  setNewLogMessage: (msg: string) => void;
  handleAddLog: () => void;
  globalTimeline: LogEntry[];
  editSystemLog: (logId: string, newContent: string) => void;
  jumpToLayer: (layerId: string) => void;
}

export default function RightInfoDeck({
  isRightDeckOpen,
  setIsRightDeckOpen,
  selectedNode,
  activeDeckNode,
  activeLayerId,
  isViewingEnvironment,
  expandedView,
  setExpandedView,
  updateNodeLabel,
  updateNodeData,
  handleNodeDoubleClick,
  handlePickUp,
  toggleNodeStaged,
  registry,
  handleSendMirrorToWorkbench,
  handleRemovePortal,
  newPortalTitle,
  setNewPortalTitle,
  newPortalUrl,
  setNewPortalUrl,
  handleAddPortal,
  enforceTollbooth,
  deleteConfirmId,
  setDeleteConfirmId,
  handleDeleteNode,
  newLogMessage,
  setNewLogMessage,
  handleAddLog,
  globalTimeline,
  editSystemLog,
  jumpToLayer
}: RightInfoDeckProps) {
  const [isEditingLogId, setIsEditingLogId] = useState<string | null>(null);
  const [editLogContent, setEditLogContent] = useState('');
  const [newExternalUrl, setNewExternalUrl] = useState('');

  const handlePortalClick = (url: string) => {
    if (!url) return;
    const absoluteUrl = url.match(/^https?:\/\//i) ? url : `https://${url}`;
    window.open(absoluteUrl, '_blank', 'noopener,noreferrer');
  };

  if (!isRightDeckOpen) return null;

  const workbenches = Object.values(registry).filter(l => l.isWorkbench);

  return (
    <div className={`absolute right-0 top-0 h-full bg-black/80 backdrop-blur-xl border-l border-white/10 transition-all duration-500 z-40 flex flex-col ${expandedView !== 'none' ? 'w-[800px]' : 'w-96'}`}>
      <div className="p-6 flex justify-between items-center border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className={`w-3 h-3 rounded-full ${isViewingEnvironment ? 'bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]' : 'bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]'}`} />
          <span className="text-[10px] uppercase tracking-[0.3em] font-bold text-white/40">
            {isViewingEnvironment ? 'Environment Node' : 'Active Node'}
          </span>
        </div>
        <button onClick={() => setIsRightDeckOpen(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors text-white/40 hover:text-white">
          <X size={20} />
        </button>
      </div>

      {!selectedNode ? (
        <div className="flex-1 flex flex-col items-center justify-center p-12 text-center opacity-30">
          <div className="w-16 h-16 border-2 border-dashed border-white/20 rounded-2xl mb-4 flex items-center justify-center">
            <ChevronRight size={32} />
          </div>
          <p className="text-sm uppercase tracking-widest">Select a node to view its data stream</p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          <div className="p-6 space-y-8">
            {/* HEADER & ACTIONS */}
            <div className="space-y-4">
              <input
                type="text"
                value={selectedNode.label}
                onChange={(e) => updateNodeLabel(selectedNode.id, e.target.value, activeDeckNode!.layerId)}
                className="w-full bg-transparent text-3xl font-bold text-white focus:outline-none focus:border-b border-blue-500/50 pb-2"
              />
              
              <div className="flex flex-wrap gap-2">
                {selectedNode.linkedLayerId && (
                  <button 
                    onClick={() => enforceTollbooth(() => handleNodeDoubleClick(selectedNode), selectedNode.label)}
                    className="flex-1 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-all"
                  >
                    <Maximize2 size={14} /> Drill Down
                  </button>
                )}

                <button 
                  onClick={() => handlePickUp(selectedNode)}
                  className="bg-white/10 hover:bg-white/20 text-white p-2 rounded-lg transition-all"
                  title="Pick Up / Move"
                >
                  <Truck size={18} />
                </button>
                <button 
                  onClick={() => toggleNodeStaged(selectedNode.id, activeDeckNode!.layerId)}
                  className={`p-2 rounded-lg transition-all ${selectedNode.isStaged ? 'bg-amber-600 text-white shadow-[0_0_10px_rgba(217,119,6,0.5)]' : 'bg-white/10 hover:bg-white/20 text-white'}`}
                  title={selectedNode.isStaged ? "Remove from Sector 0.0" : "Pin to Sector 0.0"}
                >
                  <MapPin size={18} />
                </button>
                <button 
                  onClick={() => setDeleteConfirmId(selectedNode.id)}
                  className={`p-2 rounded-lg transition-all ${deleteConfirmId === selectedNode.id ? 'bg-red-600 text-white' : 'bg-white/10 text-white/40 hover:text-red-400'}`}
                >
                  <Trash2 size={18} />
                </button>
              </div>

              {/* SYMLINK / MIRROR ROUTING */}
              {workbenches.length > 0 && (
                <div className="flex items-center gap-2 mt-2 bg-purple-500/10 p-2 rounded-lg border border-purple-500/20 transition-all hover:border-purple-500/40">
                  <Copy size={14} className="text-purple-400" />
                  <select
                    className="bg-transparent text-[10px] uppercase font-bold tracking-widest text-purple-300 focus:outline-none w-full cursor-pointer appearance-none"
                    onChange={(e) => {
                      if (e.target.value && selectedNode && activeDeckNode) {
                        handleSendMirrorToWorkbench(selectedNode, activeDeckNode.layerId, e.target.value);
                        e.target.value = ""; // reset after sending
                      }
                    }}
                    defaultValue=""
                  >
                    <option value="" disabled>Send Mirror To War Room...</option>
                    {workbenches.map(wb => (
                      <option key={wb.id} value={wb.id} className="bg-slate-900 text-white">
                        {wb.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {deleteConfirmId === selectedNode.id && (
                <div className="bg-red-900/20 border border-red-500/30 p-3 rounded-lg flex items-center justify-between animate-in fade-in slide-in-from-top-2">
                  <span className="text-[10px] uppercase font-bold text-red-400">Confirm Deletion?</span>
                  <div className="flex gap-2">
                    <button onClick={() => setDeleteConfirmId(null)} className="text-[10px] uppercase font-bold text-white/40 hover:text-white">Cancel</button>
                    <button onClick={() => handleDeleteNode(selectedNode.id)} className="text-[10px] uppercase font-bold text-red-400 hover:text-red-300">Delete</button>
                  </div>
                </div>
              )}
            </div>

            {/* KEEP IN MIND (KIM) */}
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-[10px] uppercase tracking-widest font-bold text-white/40">Keep In Mind</span>
                <button 
                  onClick={() => setExpandedView(expandedView === 'kim' ? 'none' : 'kim')}
                  className="text-white/20 hover:text-white transition-colors"
                >
                  {expandedView === 'kim' ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                </button>
              </div>
              <textarea
                value={selectedNode.keepInMind || ''}
                onChange={(e) => updateNodeData(selectedNode.id, { keepInMind: e.target.value }, activeDeckNode!.layerId)}
                placeholder="Critical context for this node..."
                className={`w-full bg-white/5 border border-white/10 rounded-xl p-4 text-sm text-white/80 focus:outline-none focus:border-blue-500/30 transition-all ${expandedView === 'kim' ? 'h-96' : 'h-32'}`}
              />
            </div>

            {/* EXTERNAL PORTALS */}
            <div className="space-y-4">
              <span className="text-[10px] uppercase tracking-widest font-bold text-white/40">External Portals</span>
              <div className="space-y-2">
                {selectedNode.externalPortals?.map((portal) => (
                  <div key={portal.id} className="group flex items-center justify-between bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg p-3 transition-all">
                    <div 
                      onClick={() => handlePortalClick(portal.url)}
                      className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer"
                    >
                      <div className="p-2 bg-blue-500/20 text-blue-400 rounded">
                        <LinkIcon size={14} />
                      </div>
                      <div className="truncate">
                        <div className="text-xs font-bold text-white truncate">{portal.title}</div>
                        <div className="text-[10px] text-white/30 truncate">{portal.url}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => handleRemovePortal(portal.id)} className="p-1.5 text-white/20 hover:text-red-400">
                        <Trash2 size={14} />
                      </button>
                      <button 
                        onClick={() => handlePortalClick(portal.url)}
                        className="p-1.5 text-white/20 hover:text-blue-400"
                      >
                        <ExternalLink size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="bg-white/5 border border-white/10 rounded-xl p-4 space-y-3">
                <input
                  type="text"
                  placeholder="Portal Title"
                  value={newPortalTitle}
                  onChange={(e) => setNewPortalTitle(e.target.value)}
                  className="w-full bg-transparent border-b border-white/10 text-xs py-1 focus:outline-none focus:border-blue-500/50"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="URL (e.g. google.com)"
                    value={newPortalUrl}
                    onChange={(e) => setNewPortalUrl(e.target.value)}
                    className="flex-1 bg-transparent border-b border-white/10 text-xs py-1 focus:outline-none focus:border-blue-500/50"
                  />
                  <button 
                    onClick={handleAddPortal}
                    disabled={!newPortalTitle || !newPortalUrl}
                    className="p-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded-lg text-white transition-all"
                  >
                    <Send size={14} />
                  </button>
                </div>
              </div>
            </div>

            {/* CAPTAIN'S LOG */}
            <div className="space-y-4 pb-12">
              <div className="flex justify-between items-center">
                <span className="text-[10px] uppercase tracking-widest font-bold text-white/40">Captain's Log</span>
                <button 
                  onClick={() => setExpandedView(expandedView === 'log' ? 'none' : 'log')}
                  className="text-white/20 hover:text-white transition-colors"
                >
                  {expandedView === 'log' ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                </button>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Log entry..."
                  value={newLogMessage}
                  onChange={(e) => setNewLogMessage(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddLog()}
                  className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-blue-500/30"
                />
                <button 
                  onClick={handleAddLog}
                  disabled={!newLogMessage.trim()}
                  className="p-2 bg-white/10 hover:bg-white/20 disabled:opacity-50 rounded-xl text-white transition-all"
                >
                  <Send size={18} />
                </button>
              </div>

              <div className={`space-y-3 ${expandedView === 'log' ? 'max-h-none' : 'max-h-96 overflow-y-auto pr-2'}`}>
                {selectedNode.captainsLog?.length === 0 ? (
                  <div className="text-center py-8 border-2 border-dashed border-white/5 rounded-xl">
                    <p className="text-white/20 text-[10px] uppercase tracking-widest">No entries recorded</p>
                  </div>
                ) : (
                  selectedNode.captainsLog?.map((entry) => (
                    <div key={entry.id} className="group relative bg-white/5 border border-white/10 rounded-xl p-4 space-y-2 hover:border-white/20 transition-all">
                      <div className="flex justify-between items-center text-[10px] text-white/30 font-mono">
                        <span>{entry.timestamp}</span>
                        <div className="flex items-center gap-2">
                          <span className="uppercase tracking-widest">{entry.type}</span>
                          <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            {isEditingLogId === entry.id ? (
                              <button 
                                onClick={() => {
                                  editSystemLog(entry.id, editLogContent);
                                  setIsEditingLogId(null);
                                }}
                                className="text-emerald-400 hover:text-emerald-300 p-1"
                              >
                                <Save size={12} />
                              </button>
                            ) : (
                              <button 
                                onClick={() => {
                                  setIsEditingLogId(entry.id);
                                  setEditLogContent(entry.content || entry.message || '');
                                }}
                                className="text-white/40 hover:text-white p-1"
                              >
                                <Edit2 size={12} />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      {isEditingLogId === entry.id ? (
                        <textarea 
                          autoFocus
                          value={editLogContent}
                          onChange={(e) => setEditLogContent(e.target.value)}
                          className="w-full bg-black/40 border border-white/10 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-blue-500/50 min-h-[80px]"
                        />
                      ) : (
                        <p className="text-sm text-white/80 leading-relaxed whitespace-pre-wrap">{entry.content || entry.message}</p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
