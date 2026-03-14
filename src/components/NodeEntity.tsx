import React from 'react';
import { motion, PanInfo } from 'motion/react';
import { ShieldAlert, Folder, CheckCircle2 } from 'lucide-react';
import { Node } from '../types';
import { useNexusSystem, ROOT_ID } from '../hooks/useNexusSystem';

interface NodeEntityProps {
  node: Node;
  isEditMode: boolean;
  isSelected: boolean;
  isBeingHeld: boolean;
  isResizing: boolean;
  handlePointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
  updateNodeData: (id: string, updates: Partial<Node>, targetLayerId?: string) => void;
  handleNodeClick: (e: React.MouseEvent, node: Node) => void;
  handleNodeDoubleClick: (node: Node) => void;
  handleResizeStart: (e: React.PointerEvent<HTMLDivElement>, node: Node, handle: string) => void;
  stagedNodes?: any[];
  jumpToLayer?: (layerId: string) => void;
}

export const NodeEntity: React.FC<NodeEntityProps> = ({
  node,
  isEditMode,
  isSelected,
  isBeingHeld,
  isResizing,
  handlePointerDown,
  updateNodeData,
  handleNodeClick,
  handleNodeDoubleClick,
  handleResizeStart,
  stagedNodes = [],
  jumpToLayer
}) => {
  const { registry, setRegistry, broadcastSync, globalTimeline } = useNexusSystem();
  const globalInbox = registry[ROOT_ID]?.layerInbox || [];

  // Filter for logs that have a spatial anchor, keep unique layer/node targets, take top 5
  const activeRadarVectors = globalTimeline
    .filter(log => log.layerId || log.nodeId)
    .reduce((acc, current) => {
      const isDuplicate = acc.find(item => 
        item.layerId === current.layerId && item.nodeId === current.nodeId
      );
      if (!isDuplicate) acc.push(current);
      return acc;
    }, [] as typeof globalTimeline)
    .slice(0, 5);

  const handleClearInboxItem = (e: React.MouseEvent, itemId: string) => {
    e.stopPropagation(); // Prevent triggering canvas drag physics
    const updatedInbox = globalInbox.filter(item => item.id !== itemId);
    
    setRegistry(prev => {
      const newReg = {
        ...prev,
        [ROOT_ID]: {
          ...prev[ROOT_ID],
          layerInbox: updatedInbox
        }
      };
      broadcastSync(newReg);
      return newReg;
    });
  };
  
  const containerClasses = isEditMode
      ? `bg-blue-500/20 border ${isSelected ? 'border-white' : 'border-blue-400/50'} cursor-move shadow-[0_0_15px_rgba(0,100,255,0.2)]`
      : `bg-transparent border border-transparent cursor-pointer group`; 

  return (
      <motion.div 
        key={node.id} 
        drag={isEditMode && !isResizing} 
        dragMomentum={false} 
        initial={{ x: node.x, y: node.y }} 
        animate={{ x: node.x, y: node.y, opacity: isBeingHeld ? 0.4 : 1 }} 
        transition={{ duration: 0 }} 
        style={{ width: node.width || 128, height: node.height || 128 }} 
        onPointerDown={handlePointerDown} 
        onDragEnd={(e, info: PanInfo) => { 
          updateNodeData(node.id, { x: node.x + info.offset.x, y: node.y + info.offset.y }); 
        }}
        onClick={(e) => handleNodeClick(e, node)} 
        onDoubleClick={(e) => { e.stopPropagation(); handleNodeDoubleClick(node); }}
        className={`absolute flex flex-col items-center justify-center rounded-lg transition-colors duration-200 pointer-events-auto ${containerClasses}`}
      >
      
      {/* The Polymorphic Node Renderer */}
      {(node.widgetType === 'workbench-collector' || node.id === 'widget-workbench-collector') ? (
        <div className="w-full h-full bg-slate-900 border-2 border-amber-500/50 rounded-md p-4 flex flex-col overflow-hidden pointer-events-auto">
          <h3 className="text-amber-400 font-bold text-sm tracking-widest mb-3 border-b border-amber-500/30 pb-1 flex justify-between items-center">
            <span>📌 STAGED WORKBENCH</span>
            <span className="text-[10px] bg-amber-500/20 px-2 py-0.5 rounded-full">{stagedNodes.length}</span>
          </h3>
          <div className="flex-1 overflow-y-auto text-gray-300 text-xs space-y-2 custom-scrollbar">
            {stagedNodes.length === 0 ? (
              <div className="p-2 text-center text-white/30 italic">No nodes pinned.</div>
            ) : (
              stagedNodes.map(stagedNode => (
                <div 
                  key={stagedNode.id}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    // FIX: Route mirrors back to their original sector, not the War Room they are sitting in.
                    const destination = stagedNode.isMirror ? stagedNode.targetLayerId : stagedNode.sourceLayerId;
                    if (jumpToLayer && destination) jumpToLayer(destination);
                  }}
                  onDoubleClick={(e) => {
                    // FIX: Kill double-click bubbling so it doesn't trigger the parent folder
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  className="p-2 bg-slate-800/80 rounded border border-white/5 flex flex-col gap-1 cursor-pointer hover:bg-amber-900/30 hover:border-amber-500/30 transition-all group"
                >
                  <div className="text-white/80 font-bold truncate group-hover:text-amber-400 transition-colors">
                    {stagedNode.label}
                  </div>
                  <div className="text-white/30 text-[10px] truncate">
                    Origin: {registry[stagedNode.sourceLayerId]?.name || 'Unknown'}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (node.widgetType === 'global-inbox' || node.id === 'widget-global-inbox') ? (
        <div className="w-full h-full bg-slate-900 border-2 border-blue-500/50 rounded-md p-4 flex flex-col overflow-hidden pointer-events-auto">
          <h3 className="text-blue-400 font-bold text-sm tracking-widest mb-3 border-b border-blue-500/30 pb-1">
            📥 GLOBAL INBOX
          </h3>
          <div className="flex-1 overflow-y-auto text-gray-300 text-xs space-y-2 custom-scrollbar">
            {globalInbox.length === 0 ? (
              <div className="p-4 text-center text-white/30 italic">Inbox is clear.</div>
            ) : (
              globalInbox.map((item) => (
                <div key={item.id} className="p-3 bg-slate-800/80 rounded border border-white/5 flex justify-between items-start gap-2 group">
                  <p className="text-white/80 text-xs leading-relaxed">{item.content || item.message}</p>
                  <button 
                    onClick={(e) => handleClearInboxItem(e, item.id)}
                    className="text-white/20 hover:text-green-400 opacity-0 group-hover:opacity-100 transition-all shrink-0"
                    title="Mark as Processed"
                  >
                    <CheckCircle2 size={14} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (node.widgetType === 'rolling-radar' || node.id === 'widget-rolling-radar') ? (
        <div className="w-full h-full bg-slate-900 border-2 border-emerald-500/50 rounded-md p-4 flex flex-col overflow-hidden pointer-events-auto">
          <h3 className="text-emerald-400 font-bold text-sm tracking-widest mb-3 border-b border-emerald-500/30 pb-1">
            📡 ROLLING RADAR
          </h3>
          <div className="flex-1 overflow-y-auto text-gray-300 text-xs space-y-2 custom-scrollbar">
            {activeRadarVectors.length === 0 ? (
              <div className="p-4 text-center text-white/30 italic">No recent radar signatures.</div>
            ) : (
              activeRadarVectors.map((vector) => {
                const targetName = vector.layerId ? registry[vector.layerId]?.name || 'Unknown Sector' : 'Unknown Node';
                return (
                  <div 
                    key={vector.id} 
                    onClick={(e) => {
                      e.stopPropagation();
                      if (vector.layerId) jumpToLayer(vector.layerId);
                    }}
                    className="p-3 bg-slate-800/80 rounded border border-white/5 flex flex-col gap-1 cursor-pointer hover:bg-emerald-900/30 hover:border-emerald-500/30 transition-all group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-emerald-400 text-[10px] uppercase tracking-widest font-bold">
                        {vector.type === 'system' ? 'AUTO-LOG' : 'CAPTAIN'}
                      </span>
                      <span className="text-white/30 text-[10px] font-mono">
                        {new Date(vector.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      </span>
                    </div>
                    <div className="text-white/80 text-xs truncate">
                      Target: <span className="font-bold text-white">{targetName}</span>
                    </div>
                    <div className="text-white/50 text-[10px] truncate group-hover:text-white/70 transition-colors">
                      {vector.content || vector.message}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        /* The Standard Node Render */
        <div className={`flex flex-col items-center justify-center w-full h-full transition-opacity duration-300 ${isEditMode ? 'opacity-100' : 'opacity-30 group-hover:opacity-100'}`}>
            {node.requiresCheckout && <ShieldAlert size={12} className="absolute top-2 right-2 text-red-400/80" />}
            <Folder size={24} className="text-blue-300/80 mb-1" />
            <span className="text-[10px] font-bold text-center px-1 text-blue-100 truncate w-full tracking-wide select-none bg-black/40 rounded">
                {node.label}
            </span>
            {isSelected && <div className="absolute bottom-1 right-1 text-[8px] text-white/50">{Math.round(node.width || 128)}x{Math.round(node.height || 128)}</div>}
        </div>
      )}

      {isEditMode && isSelected && (
          <>
              <div onPointerDown={(e) => handleResizeStart(e, node, 'nw')} className="absolute -top-1.5 -left-1.5 w-3 h-3 bg-white border border-blue-500 cursor-nw-resize z-50" />
              <div onPointerDown={(e) => handleResizeStart(e, node, 'ne')} className="absolute -top-1.5 -right-1.5 w-3 h-3 bg-white border border-blue-500 cursor-ne-resize z-50" />
              <div onPointerDown={(e) => handleResizeStart(e, node, 'sw')} className="absolute -bottom-1.5 -left-1.5 w-3 h-3 bg-white border border-blue-500 cursor-sw-resize z-50" />
              <div onPointerDown={(e) => handleResizeStart(e, node, 'se')} className="absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-white border border-blue-500 cursor-se-resize z-50" />
          </>
      )}

      {!isEditMode && (
          <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-black/80 border border-white/20 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-50">
              {node.label}
          </div>
      )}
      
      {!isEditMode && (
          <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg pointer-events-none"/>
      )}
      </motion.div>
  );
};

export default NodeEntity;
