'use client';

import React, { useState, useRef, ChangeEvent, useMemo, useEffect } from 'react';
import { 
  Save, 
  Upload, 
  Unlock, 
  Lock, 
  Compass, 
  ChevronRight,
  ChevronLeft,
  Plus,
  Image as ImageIcon,
  Trash2,
  ArrowLeft,
  Minus,
  Maximize2,
  X,
  CornerDownRight,
  Truck,         
  MapPin,        
  Ban,
  RotateCcw, 
  CheckCircle2,
  Dices,
  Sparkles,
  ExternalLink,
  Link as LinkIcon,
  Clock,
  Send,
  Map,
  Search,
  HelpCircle,
  Activity
} from 'lucide-react';

import { Portal, LogEntry, Node, Layer, LayerRegistry } from './types';
import GlobalLedgerModal from './components/GlobalLedgerModal';
import WorldMapModal from './components/WorldMapModal';
import RightInfoDeck from './components/RightInfoDeck';
import LeftContextWindow from './components/LeftContextWindow';
import TopNavigation from './components/TopNavigation';
import CommandDeck from './components/CommandDeck';
import NodeEntity from './components/NodeEntity';
import MoveNodeModal from './components/modals/MoveNodeModal';
import TollboothModal from './components/modals/TollboothModal';
import RerollConfirmModal from './components/modals/RerollConfirmModal';
import { useCanvasPhysics } from './hooks/useCanvasPhysics';
import { useNexusSystem, ROOT_ID } from './hooks/useNexusSystem';
import { VISUAL_TEMPLATES } from './data/templates';

const ContextTooltip = ({ text }: { text: string }) => (
  <div className="relative group inline-flex items-center">
    <HelpCircle size={12} className="text-white/30 group-hover:text-blue-400 cursor-help ml-1.5 transition-colors"/>
    <div className="absolute right-full top-0 mr-2 w-56 p-3 bg-neutral-900 border border-blue-500/30 text-[11px] text-white rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-all z-[100] font-sans normal-case tracking-normal shadow-2xl leading-relaxed hidden group-hover:block">
      {text}
    </div>
  </div>
);

export default function VisualNexus() {
  const { registry, currentLayer, activeLayerId, drillDown, jumpToLayer, updateLayer, updateNodeLabel, updateNodeData, moveNodeToLayer, toggleNodeStaged, applyBackgroundTemplate, logExitToParentNode, setRegistry, broadcastSync, layerHistory, handleReturnBack, appendSystemLog, editSystemLog, addNode, globalTimeline, deleteNode } = useNexusSystem();

  const [isEditMode, setIsEditMode] = useState<boolean>(false); 
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(true);
  const [isContextWindowOpen, setIsContextWindowOpen] = useState<boolean>(false);
  const [rerollConfirmOpen, setRerollConfirmOpen] = useState<boolean>(false);
  const [imageLoading, setImageLoading] = useState(false); 
  
  // Decoupled Right Deck States
  const [activeDeckNode, setActiveDeckNode] = useState<{ id: string, layerId: string } | null>(null);
  const [isRightDeckOpen, setIsRightDeckOpen] = useState<boolean>(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const {
    holdingNode,
    setHoldingNode,
    lastMove,
    showUndoConfirm,
    setShowUndoConfirm,
    isResizing,
    dragStartPosRef,
    handleResizeStart,
    handlePointerDown,
    handlePlaceNode,
    handleUndoMove
  } = useCanvasPhysics(activeLayerId, moveNodeToLayer, updateNodeData);

  // FIX: Hoisted Collector Array
  // Calculate staged nodes once at the parent level to prevent child-render performance leaks.
  const stagedNodes = useMemo(() => {
    return Object.values(registry)
      .flatMap((layer: any) => layer.nodes.map((n: any) => ({ ...n, sourceLayerId: layer.id })))
      .filter((n: any) => n.isStaged);
  }, [registry]);

  // V3 Inbox States (Left Panel)
  const [newSectorInboxText, setNewSectorInboxText] = useState('');
  const [expandedLeftView, setExpandedLeftView] = useState<'none' | 'compass'>('none');
  const [newWorkbenchName, setNewWorkbenchName] = useState('');

  // V3 World Map Modal States
  const [isMapOpen, setIsMapOpen] = useState(false);
  const [isLedgerOpen, setIsLedgerOpen] = useState<boolean>(false);
  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  const [editingLogId, setEditingLogId] = useState<string | null>(null);
  const [editText, setEditText] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showGallery, setShowGallery] = useState(false);
  
  const [moveModalNode, setMoveModalNode] = useState<Node | null>(null);

  // V3 Info Deck States
  const [newPortalUrl, setNewPortalUrl] = useState('');
  const [newPortalTitle, setNewPortalTitle] = useState('');
  const [newLogMessage, setNewLogMessage] = useState('');
  
  // V3 Focus Swap State
  const [expandedView, setExpandedView] = useState<'none' | 'kim' | 'log'>('none');

  // AIRLOCK PROTOCOL: Lock the room and close panels when jumping layers
  useEffect(() => {
    setIsEditMode(false);
    setActiveDeckNode(null);
    setIsContextWindowOpen(false);
    setIsRightDeckOpen(false);
    setExpandedLeftView('none');
  }, [activeLayerId]);

  const selectedNode = useMemo(() => {
    if (!activeDeckNode) return undefined;
    const targetLayer = registry[activeDeckNode.layerId];
    return targetLayer?.nodes.find(n => n.id === activeDeckNode.id);
  }, [activeDeckNode, registry]);

  const environmentNode = useMemo(() => {
      if (!currentLayer.parentId) return null;
      const parentLayer = registry[currentLayer.parentId];
      return parentLayer?.nodes.find(n => n.linkedLayerId === activeLayerId) || null;
  }, [currentLayer.parentId, activeLayerId, registry]);

  const isViewingEnvironment = activeDeckNode?.layerId !== activeLayerId;

  useEffect(() => {
    setExpandedView('none');
    if (isRightDeckOpen) setIsMenuOpen(false);
  }, [isRightDeckOpen]);

  // V3 Universal Tollbooth States
  const [tollboothModalOpen, setTollboothModalOpen] = useState(false);
  const [tollboothNode, setTollboothNode] = useState<Node | null>(null);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [tollboothLogMessage, setTollboothLogMessage] = useState('');
  const [tollboothSnoozeUntil, setTollboothSnoozeUntil] = useState<number>(0);
  const [tollboothDestination, setTollboothDestination] = useState<string>('');

  const [newNodeLabel, setNewNodeLabel] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  const breadcrumbs = useMemo(() => {
    const path: Layer[] = [];
    let curr: Layer | undefined = currentLayer;
    while (curr) {
      path.unshift(curr); 
      if (!curr.parentId) break; 
      curr = registry[curr.parentId];
    }
    return path;
  }, [currentLayer, registry]);

  // FUZZY FINDER ENGINE
  const flatRegistry = useMemo(() => {
    const items: { type: 'layer' | 'node', id: string, name: string, layerId: string, parentName: string }[] = [];
    Object.values(registry).forEach((layer: Layer) => {
       items.push({ type: 'layer', id: layer.id, name: layer.name, layerId: layer.id, parentName: layer.parentId ? registry[layer.parentId]?.name || 'Unknown' : 'Root' });
       layer.nodes.forEach((n: Node) => {
          // FIX: Ignore ghost mirrors so they do not clutter the search results
          if (n.isMirror) return; 
          items.push({ type: 'node', id: n.id, name: n.label, layerId: layer.id, parentName: layer.name });
       });
    });
    return items;
  }, [registry]);

  const searchResults = useMemo(() => {
    if(!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    return flatRegistry.filter(item => item.name.toLowerCase().includes(q));
  }, [searchQuery, flatRegistry]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsMapOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const enforceTollbooth = (actionToExecute: () => void, destinationName?: string) => {
    if (Date.now() < tollboothSnoozeUntil) { actionToExecute(); return; }
    if (!currentLayer.parentId) {
      actionToExecute();
      return;
    }

    const parentLayer = registry[currentLayer.parentId];
    const parentNode = parentLayer?.nodes.find(n => n.linkedLayerId === currentLayer.id);

    if (parentNode?.requiresCheckout) {
      setTollboothNode(parentNode);
      setPendingAction(() => actionToExecute); 
      setTollboothDestination(destinationName || 'another sector');
      setTollboothModalOpen(true);
    } else {
      actionToExecute();
    }
  };

  const handleSearchSelect = (item: typeof flatRegistry[0]) => {
     enforceTollbooth(() => {
        jumpToLayer(item.layerId);
        if (item.type === 'node') {
           setActiveDeckNode({ id: item.id, layerId: item.layerId });
           setIsRightDeckOpen(true);
        } else {
           setActiveDeckNode(null);
           setIsRightDeckOpen(false);
        }
        setIsMapOpen(false);
        setSearchQuery('');
     }, item.name);
  };

  const executeTollboothCheckout = () => {
    if (!tollboothNode || !pendingAction || !currentLayer.parentId || !tollboothLogMessage.trim()) return;
    
    logExitToParentNode(tollboothNode.id, currentLayer.parentId, tollboothLogMessage);
    
    setTollboothLogMessage('');
    setTollboothModalOpen(false);
    setTollboothNode(null);
    
    pendingAction();
    setPendingAction(null);
  };

  const bypassTollboothCheckout = () => {
    if (!pendingAction) return;
    setTollboothLogMessage('');
    setTollboothModalOpen(false);
    setTollboothNode(null);
    
    pendingAction();
    setPendingAction(null);
  };

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!currentLayer.parentId) return;
      const parentLayer = registry[currentLayer.parentId];
      const parentNode = parentLayer?.nodes.find(n => n.linkedLayerId === activeLayerId);
      
      if (parentNode?.requiresCheckout) {
        e.preventDefault();
        e.returnValue = ''; 
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [activeLayerId, registry, currentLayer.parentId]);

  const handleImageUpload = (file: File) => {
    setImageLoading(true);
    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        updateLayer({ backgroundUrl: event.target.result as string });
      }
      setImageLoading(false);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      handleImageUpload(file);
    }
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const handleUploadClick = () => fileInputRef.current?.click();
  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('image/')) handleImageUpload(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault(); 
    e.stopPropagation();
  };

  const handleAddNode = (e?: React.MouseEvent | React.KeyboardEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!newNodeLabel.trim()) return;
    const offset = (currentLayer.nodes.length % 15) * 35; // The Cascading Offset Math
    const x = (window.innerWidth / 2 - 64) + offset;
    const y = (window.innerHeight / 2 - 64) + offset;
    
    // Check if the label matches a widget type command
    let widgetType: 'global-inbox' | 'rolling-radar' | 'ledger-preview' | undefined = undefined;
    let finalLabel = newNodeLabel;
    
    if (newNodeLabel.toLowerCase() === '/inbox') {
      widgetType = 'global-inbox';
      finalLabel = 'Global Inbox';
    } else if (newNodeLabel.toLowerCase() === '/radar') {
      widgetType = 'rolling-radar';
      finalLabel = 'Rolling Radar';
    } else if (newNodeLabel.toLowerCase() === '/ledger') {
      widgetType = 'ledger-preview';
      finalLabel = 'Ledger Preview';
    }

    addNode(activeLayerId, finalLabel, x, y, widgetType);
    setNewNodeLabel('');
  };

  const handleDeleteNode = (id: string) => {
    const nodeToDelete = currentLayer.nodes.find(n => n.id === id);
    if (nodeToDelete) {
      appendSystemLog(`Deleted node: ${nodeToDelete.label}`, 'DELETE', activeLayerId);
      
      // FIX: Wile E. Coyote Fix (Auto-Eviction)
      // If the user is currently inside the sector linked to this node, boot them out.
      if (nodeToDelete.linkedLayerId === activeLayerId) {
        handleReturnBack(); // Evict to parent
      }
    }
    
    deleteNode(id);

    if (activeDeckNode?.id === id) {
        setActiveDeckNode(null);
        setIsRightDeckOpen(false);
    }
    setDeleteConfirmId(null);
  };

  const handleAddPortal = () => {
    if (!selectedNode || !activeDeckNode || !newPortalUrl.trim() || !newPortalTitle.trim()) return;
    const newPortal: Portal = {
      id: `portal-${Date.now()}`,
      title: newPortalTitle,
      url: newPortalUrl.startsWith('http') ? newPortalUrl : `https://${newPortalUrl}`
    };
    updateNodeData(selectedNode.id, {
      externalPortals: [...(selectedNode.externalPortals || []), newPortal]
    }, activeDeckNode.layerId);
    setNewPortalTitle('');
    setNewPortalUrl('');
  };

  const handleAddLog = () => {
    if (!selectedNode || !activeDeckNode || !newLogMessage.trim()) return;
    const newEntry: LogEntry = {
      id: `log-${Date.now()}`,
      timestamp: new Date().toLocaleString(),
      message: newLogMessage,
      content: newLogMessage,
      type: 'manual',
      layerId: activeDeckNode.layerId,
      nodeId: selectedNode.id
    };
    updateNodeData(selectedNode.id, {
      captainsLog: [newEntry, ...(selectedNode.captainsLog || [])] 
    }, activeDeckNode.layerId);
    setNewLogMessage('');
  };

  const handleAddSectorInbox = () => {
    if (!newSectorInboxText.trim()) return;
    const newEntry: LogEntry = {
      id: `inbox-${Date.now()}`,
      timestamp: new Date().toLocaleString(),
      message: newSectorInboxText,
      content: newSectorInboxText,
      type: 'manual',
      layerId: currentLayer.id
    };
    // Saves to the local room you are standing in
    updateLayer({ 
      layerInbox: [newEntry, ...(currentLayer.layerInbox || [])] 
    });
    setNewSectorInboxText('');
  };

  const handleDeployNode = (nodeId: string) => {
    // Calculate offset based ONLY on nodes currently visible on the canvas
    const visibleNodes = currentLayer.nodes.filter(n => !n.isStashed);
    const offset = (visibleNodes.length % 15) * 35;
    
    updateNodeData(nodeId, { 
        isStashed: false,
        x: (window.innerWidth / 2 - 64) + offset,
        y: (window.innerHeight / 2 - 64) + offset
    });
  };

  const handleCreateWorkbench = (name: string) => {
    const workbenchId = `workbench-${Date.now()}`;
    const newWorkbench: Layer = {
      id: workbenchId,
      parentId: ROOT_ID,
      name: name || 'New War Room',
      backgroundUrl: '',
      nodes: [],
      northStar: 'Cross-Sector Visualization',
      compass: '',
      isWorkbench: true,
    };
    
    setRegistry(prev => {
      const newReg = { ...prev, [workbenchId]: newWorkbench };
      broadcastSync(newReg);
      return newReg;
    });
    
    appendSystemLog(`Forged War Room: ${name}`, 'WAR_ROOM', ROOT_ID);
    return workbenchId;
  };

  const handleSendMirrorToWorkbench = (originalNode: Node, sourceLayerId: string, workbenchId: string) => {
    setRegistry(prev => {
      const workbench = prev[workbenchId];
      if (!workbench) return prev;

      const mirrorNode: Node = {
        ...originalNode,
        // FIX: Date.now() causes duplicate key crashes. Use a true UUID.
        id: `mirror-${originalNode.id}-${crypto.randomUUID()}`, 
        x: window.innerWidth / 2 - (originalNode.width / 2), 
        y: window.innerHeight / 2 - (originalNode.height / 2),
        isMirror: true,
        targetNodeId: originalNode.id,
        targetLayerId: sourceLayerId,
        isStashed: false
      };

      const newReg = {
        ...prev,
        [workbenchId]: {
          ...workbench,
          nodes: [...workbench.nodes, mirrorNode]
        }
      };
      broadcastSync(newReg);
      return newReg;
    });
  };

  const handleRemovePortal = (portalId: string) => {
    if (!selectedNode || !activeDeckNode) return;
    updateNodeData(selectedNode.id, {
      externalPortals: (selectedNode.externalPortals || []).filter(p => p.id !== portalId)
    }, activeDeckNode.layerId);
  };

  const handleRerollBackground = () => setRerollConfirmOpen(true);
  const cancelRerollBackground = () => setRerollConfirmOpen(false);
  const confirmRerollBackground = () => {
    setRerollConfirmOpen(false);
    setImageLoading(true);
    const newBg = `https://picsum.photos/1920/1080?random=${Date.now()}&blur=2`;
    updateLayer({ backgroundUrl: newBg });
    setTimeout(() => setImageLoading(false), 1000);
  };
  
  const handleNodeClick = (e: React.MouseEvent, node: Node) => {
    e.stopPropagation();
    const distance = Math.hypot(Math.abs(e.clientX - dragStartPosRef.current.x), Math.abs(e.clientY - dragStartPosRef.current.y));
    if (distance > 5) return; 
    setActiveDeckNode({ id: node.id, layerId: activeLayerId });
    // Note: We deliberately do NOT trigger setIsRightDeckOpen(true) here anymore.
    setDeleteConfirmId(null); 
  };

  const handleNodeDoubleClick = (node: Node) => {
    // FIX: Prevent drilling down into Command Triad widgets
    if (node?.widgetType) return;

    enforceTollbooth(() => {
      drillDown(node.id);
      setActiveDeckNode(null);
      setIsRightDeckOpen(false);
      setDeleteConfirmId(null);
    }, node.label);
  };

  const handlePickUp = (node: Node) => {
    setMoveModalNode(node);
    setActiveDeckNode(null); 
    setIsRightDeckOpen(false);
  };

  return (
    <div className="relative w-full h-screen font-sans text-white overflow-hidden bg-black" onDrop={handleDrop} onDragOver={handleDragOver}>
      <div className="absolute inset-0 z-0 bg-neutral-900"/>
      <div className="absolute inset-0 z-0 opacity-20 pointer-events-none" style={{ backgroundImage: 'linear-gradient(#333 1px, transparent 1px), linear-gradient(90deg, #333 1px, transparent 1px)', backgroundSize: '40px 40px' }} />

      {currentLayer.backgroundUrl && (
        <div className={`absolute inset-0 z-0 transition-opacity duration-700 ease-in-out ${imageLoading ? 'opacity-50' : 'opacity-100'}`} style={{ backgroundImage: `url("${currentLayer.backgroundUrl}")`, backgroundSize: 'cover', backgroundPosition: 'center' }} onClick={() => { setActiveDeckNode(null); setIsRightDeckOpen(false); setDeleteConfirmId(null); }} 
        />
      )}
      
      {!currentLayer.backgroundUrl && (
          <div className="absolute inset-0 z-0 flex flex-col items-center justify-center text-white/30" onClick={() => { setActiveDeckNode(null); setIsRightDeckOpen(false); setDeleteConfirmId(null); }} 
          >
              <Sparkles size={48} className="mb-4 opacity-50 text-blue-300"/>
              <div className="text-xl font-bold tracking-[0.2em] uppercase">This space is empty</div>
              <div className="text-xs mt-2 font-mono flex items-center gap-2">
                 Roll the dice <Dices size={12} className="text-blue-300"/> for a random vibe.
              </div>
          </div>
      )}
      
      {imageLoading && (
        <div className="absolute inset-0 z-0 bg-black/50 animate-pulse flex items-center justify-center pointer-events-none">
            <span className="text-white/40 tracking-[0.5em] text-xs uppercase font-bold">Dreaming...</span>
        </div>
      )}

      {/* VISUAL SCAFFOLDING GALLERY */}
      {currentLayer.id !== ROOT_ID && currentLayer.nodes.length === 0 && !currentLayer.backgroundUrl && !showGallery && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
          <button 
            onClick={() => setShowGallery(true)}
            className="pointer-events-auto bg-black/60 backdrop-blur-md border border-white/20 px-6 py-3 rounded-full text-white/70 hover:text-white hover:bg-black/80 hover:border-blue-500/50 transition-all flex items-center gap-2 uppercase tracking-[0.2em] text-[10px] font-bold shadow-2xl"
          >
            <ImageIcon size={14} className="text-blue-400" />
            Apply Visual Scaffolding
          </button>
        </div>
      )}

      {showGallery && (
        <div className="absolute inset-0 z-[100] flex items-center justify-center backdrop-blur-md bg-black/40 p-8">
          <div className="bg-black/80 backdrop-blur-xl border border-white/10 p-8 rounded-2xl flex flex-col items-center max-w-4xl w-full shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="w-full flex justify-between items-center mb-6">
              <div className="flex flex-col">
                <h2 className="text-white font-bold text-2xl tracking-widest uppercase">Visual Scaffolding</h2>
                <p className="text-white/40 text-xs tracking-widest uppercase mt-1">Select an operational environment</p>
              </div>
              <button 
                onClick={() => setShowGallery(false)}
                className="p-2 hover:bg-white/10 rounded-full transition-colors text-white/40 hover:text-white"
              >
                <X size={24} />
              </button>
            </div>
            
            <div className="grid grid-cols-3 gap-6 w-full">
              {VISUAL_TEMPLATES.map(template => (
                <div 
                  key={template.id}
                  onClick={() => {
                    applyBackgroundTemplate(template.url);
                    setShowGallery(false);
                  }}
                  className="group relative cursor-pointer rounded-xl overflow-hidden border border-white/10 hover:border-blue-500/50 transition-all aspect-video bg-slate-900"
                >
                  <img src={template.url} alt={template.name} className="w-full h-full object-cover opacity-50 group-hover:opacity-100 transition-opacity duration-500" referrerPolicy="no-referrer" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-4 flex flex-col justify-end">
                    <h3 className="text-white font-bold tracking-wider">{template.name}</h3>
                    <p className="text-white/50 text-[10px] uppercase tracking-widest mt-1 opacity-0 group-hover:opacity-100 transition-opacity delay-100">{template.description}</p>
                  </div>
                </div>
              ))}
            </div>
            
            <button 
              onClick={() => setShowGallery(false)}
              className="mt-8 text-white/40 hover:text-white text-[10px] uppercase tracking-[0.3em] font-bold transition-colors"
            >
              Cancel & Return to Canvas
            </button>
          </div>
        </div>
      )}

      {/* MOVE NODE MODAL */}
      {moveModalNode && (
          <MoveNodeModal
            moveModalNode={moveModalNode}
            setMoveModalNode={setMoveModalNode}
            activeLayerId={activeLayerId}
            moveNodeToLayer={moveNodeToLayer}
            flatRegistry={flatRegistry}
          />
      )}

      {/* WORLD MAP MODAL (Cmd + K) */}
      {isMapOpen && (
          <WorldMapModal 
            onClose={() => setIsMapOpen(false)}
            flatRegistry={flatRegistry}
            handleSearchSelect={handleSearchSelect}
          />
      )}

      {/* GLOBAL LEDGER MODAL */}
      {isLedgerOpen && (
          <GlobalLedgerModal 
            onClose={() => setIsLedgerOpen(false)}
          />
      )}

      {/* UNIVERSAL TOLLBOOTH MODAL */}
      <TollboothModal
        tollboothModalOpen={tollboothModalOpen}
        setTollboothModalOpen={setTollboothModalOpen}
        tollboothNode={tollboothNode}
        setTollboothNode={setTollboothNode}
        pendingAction={pendingAction}
        setPendingAction={setPendingAction}
        tollboothLogMessage={tollboothLogMessage}
        setTollboothLogMessage={setTollboothLogMessage}
        tollboothDestination={tollboothDestination}
        currentLayer={currentLayer}
        executeTollboothCheckout={executeTollboothCheckout}
        bypassTollboothCheckout={bypassTollboothCheckout}
        setTollboothSnoozeUntil={setTollboothSnoozeUntil}
      />

      <div ref={containerRef} className="absolute inset-0 z-10 pointer-events-none">
        {currentLayer.nodes.filter(n => !n.isStashed && !n.isTrashed).map((node) => (
          <NodeEntity
            key={node.id}
            node={node}
            isEditMode={isEditMode}
            isSelected={activeDeckNode?.id === node.id && activeDeckNode?.layerId === activeLayerId}
            isBeingHeld={holdingNode?.node.id === node.id}
            isResizing={isResizing}
            handlePointerDown={handlePointerDown}
            updateNodeData={updateNodeData}
            handleNodeClick={handleNodeClick}
            handleNodeDoubleClick={handleNodeDoubleClick}
            handleResizeStart={handleResizeStart}
            stagedNodes={stagedNodes}
            jumpToLayer={jumpToLayer}
          />
        ))}
      </div>

      {/* GLOBAL INBOX BUCKET (Sector 0.0) */}
      {activeLayerId === ROOT_ID && (
        <div className="absolute left-1/2 -translate-x-1/2 top-32 z-20 w-full max-w-2xl px-4 pointer-events-none">
          <div className="bg-black/40 backdrop-blur-md border border-white/10 rounded-2xl p-6 pointer-events-auto shadow-2xl">
            <div className="flex items-center gap-3 mb-6 border-b border-white/10 pb-4">
              <div className="p-2 bg-blue-500/20 rounded-lg">
                <Sparkles size={18} className="text-blue-400" />
              </div>
              <div>
                <h3 className="text-white font-bold tracking-[0.2em] uppercase text-sm">Global Inbox Bucket</h3>
                <p className="text-white/40 text-[10px] uppercase tracking-widest mt-0.5">Quick capture logs & system entries</p>
              </div>
            </div>
            
            <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
              {(!currentLayer.layerInbox || currentLayer.layerInbox.length === 0) ? (
                <div className="text-center py-12 border-2 border-dashed border-white/5 rounded-xl">
                  <p className="text-white/20 text-[10px] uppercase tracking-widest">Inbox is currently empty</p>
                </div>
              ) : (
                currentLayer.layerInbox.map((log) => (
                  <div key={log.id} className="bg-white/5 border border-white/10 rounded-xl p-4 hover:bg-white/10 transition-all group">
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-[10px] font-mono text-white/30">{new Date(log.timestamp).toLocaleString()}</span>
                      <span className={`text-[9px] uppercase tracking-tighter px-1.5 py-0.5 rounded border ${
                        log.actionTag === 'CREATE' ? 'text-green-400 border-green-400/30 bg-green-400/10' :
                        log.actionTag === 'DELETE' ? 'text-red-400 border-red-400/30 bg-red-400/10' :
                        log.actionTag === 'MOVE' ? 'text-blue-400 border-blue-400/30 bg-blue-400/10' :
                        'text-white/40 border-white/20 bg-white/5'
                      }`}>
                        {log.actionTag || log.type}
                      </span>
                    </div>
                    <p className="text-sm text-white/80 leading-relaxed">{log.content || log.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <TopNavigation
        setIsMapOpen={setIsMapOpen}
        setIsLedgerOpen={setIsLedgerOpen}
        layerHistory={layerHistory}
        registry={registry}
        enforceTollbooth={enforceTollbooth}
        handleReturnBack={handleReturnBack}
        breadcrumbs={breadcrumbs}
        environmentNode={environmentNode}
        currentLayer={currentLayer}
        setActiveDeckNode={setActiveDeckNode}
        setIsRightDeckOpen={setIsRightDeckOpen}
        jumpToLayer={jumpToLayer}
      />

      {/* --- RIGHT SIDE INFO DECK --- */}
      <RightInfoDeck
        isRightDeckOpen={isRightDeckOpen}
        setIsRightDeckOpen={setIsRightDeckOpen}
        selectedNode={selectedNode}
        activeDeckNode={activeDeckNode}
        activeLayerId={activeLayerId}
        isViewingEnvironment={isViewingEnvironment}
        expandedView={expandedView}
        setExpandedView={setExpandedView}
        updateNodeLabel={updateNodeLabel}
        updateNodeData={updateNodeData}
        handleNodeDoubleClick={handleNodeDoubleClick}
        handlePickUp={handlePickUp}
        toggleNodeStaged={toggleNodeStaged}
        registry={registry}
        handleSendMirrorToWorkbench={handleSendMirrorToWorkbench}
        handleRemovePortal={handleRemovePortal}
        newPortalTitle={newPortalTitle}
        setNewPortalTitle={setNewPortalTitle}
        newPortalUrl={newPortalUrl}
        setNewPortalUrl={setNewPortalUrl}
        handleAddPortal={handleAddPortal}
        enforceTollbooth={enforceTollbooth}
        deleteConfirmId={deleteConfirmId}
        setDeleteConfirmId={setDeleteConfirmId}
        handleDeleteNode={handleDeleteNode}
        newLogMessage={newLogMessage}
        setNewLogMessage={setNewLogMessage}
        handleAddLog={handleAddLog}
        globalTimeline={globalTimeline}
        editSystemLog={editSystemLog}
        jumpToLayer={jumpToLayer}
      />
      
      {/* THE PASSIVE RIGHT TAB (ENVIRONMENT / DECK TRIGGER) */}
      <button 
          onClick={() => {
              if (!activeDeckNode && environmentNode && currentLayer.parentId) {
                  setActiveDeckNode({ id: environmentNode.id, layerId: currentLayer.parentId });
              }
              setIsRightDeckOpen(!isRightDeckOpen);
          }} 
          className={`absolute right-0 top-1/2 -translate-y-1/2 z-30 bg-black/60 backdrop-blur-md border border-white/10 border-r-0 rounded-l-lg p-2 text-white/50 hover:text-white hover:bg-black/80 transition-all duration-300 ${isRightDeckOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
      >
          <ChevronLeft size={20} />
      </button>

      {/* COMMAND DECK MENU */}
      <CommandDeck
        isMenuOpen={isMenuOpen}
        setIsMenuOpen={setIsMenuOpen}
        isEditMode={isEditMode}
        setIsEditMode={setIsEditMode}
        handleUploadClick={handleUploadClick}
        fileInputRef={fileInputRef}
        handleFileChange={handleFileChange}
        handleRerollBackground={handleRerollBackground}
        currentLayer={currentLayer}
        updateLayer={updateLayer}
        newNodeLabel={newNodeLabel}
        setNewNodeLabel={setNewNodeLabel}
        handleAddNode={handleAddNode}
      />

      {/* CONTEXT WINDOW (LEFT SIDE) */}
      <LeftContextWindow
        isContextWindowOpen={isContextWindowOpen}
        setIsContextWindowOpen={setIsContextWindowOpen}
        expandedLeftView={expandedLeftView}
        setExpandedLeftView={setExpandedLeftView}
        currentLayer={currentLayer}
        updateLayer={updateLayer}
        newSectorInboxText={newSectorInboxText}
        setNewSectorInboxText={setNewSectorInboxText}
        handleAddSectorInbox={handleAddSectorInbox}
        handleDeployNode={handleDeployNode}
        newWorkbenchName={newWorkbenchName}
        setNewWorkbenchName={setNewWorkbenchName}
        handleCreateWorkbench={handleCreateWorkbench}
        registry={registry}
        enforceTollbooth={enforceTollbooth}
        jumpToLayer={jumpToLayer}
      />

      <button onClick={() => setIsContextWindowOpen(!isContextWindowOpen)} className={`absolute left-0 top-1/2 -translate-y-1/2 z-30 bg-black/60 backdrop-blur-md border border-white/10 border-l-0 rounded-r-lg p-2 text-white/50 hover:text-white hover:bg-black/80 transition-all duration-300 ${isContextWindowOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
        <ChevronRight size={20} />
      </button>

      {/* REROLL DIALOG */}
      <RerollConfirmModal
        rerollConfirmOpen={rerollConfirmOpen}
        cancelRerollBackground={cancelRerollBackground}
        confirmRerollBackground={confirmRerollBackground}
      />

      {/* DRAG STATES */}
      {holdingNode && (
         <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-[60] animate-in slide-in-from-bottom-4 duration-300 pointer-events-auto">
             <div className="bg-blue-600/90 backdrop-blur-md border border-white/20 rounded-lg p-3 flex flex-col gap-2 shadow-[0_0_30px_rgba(37,99,235,0.5)] min-w-[300px]">
                 <div className="text-center pb-2 border-b border-white/20">
                     <span className="text-[10px] uppercase tracking-widest text-blue-200 font-bold block mb-1">Move In Progress</span>
                     <p className="text-xs text-white/90 leading-tight">Navigate to the destination folder, <br/>then click 'Place Here'.</p>
                 </div>
                 <div className="flex items-center justify-between gap-4 pt-1">
                    <span className="text-sm font-bold text-white whitespace-nowrap px-2 flex-1 truncate">{holdingNode.node.label}</span>
                    <div className="flex gap-1">
                        <button onClick={() => setHoldingNode(null)} className="p-2 hover:bg-black/20 rounded text-white/60 hover:text-white transition-colors" title="Cancel Move"><Ban size={18} /></button>
                        <button onClick={handlePlaceNode} className="px-4 py-2 bg-white text-blue-900 hover:bg-blue-50 rounded font-bold text-xs uppercase tracking-widest flex items-center gap-2 transition-colors whitespace-nowrap"><MapPin size={14} /><span>Place Here</span></button>
                    </div>
                 </div>
             </div>
         </div>
      )}

      {lastMove && !holdingNode && (
          <div className="absolute bottom-6 left-6 z-[60] animate-in slide-in-from-left-4 duration-300 pointer-events-auto">
               <div className="bg-neutral-900/90 backdrop-blur-md border border-white/10 rounded-lg p-3 flex items-center gap-3 shadow-2xl">
                   {!showUndoConfirm ? (
                       <>
                            <div className="flex flex-col"><span className="text-[10px] uppercase tracking-widest text-green-400 font-bold flex items-center gap-1"><CheckCircle2 size={10} /> Success</span><span className="text-xs text-white/80">Moved node to current layer.</span></div>
                            <div className="h-6 w-px bg-white/10" />
                            <button onClick={() => setShowUndoConfirm(true)} className="p-2 hover:bg-white/10 rounded text-white/60 hover:text-white transition-colors flex gap-2 items-center text-xs uppercase tracking-widest font-bold"><RotateCcw size={14} />Undo</button>
                       </>
                   ) : (
                       <div className="flex items-center gap-2">
                           <span className="text-xs text-red-400 font-bold uppercase tracking-widest">Confirm Revert?</span>
                           <button onClick={() => setShowUndoConfirm(false)} className="px-2 py-1 hover:bg-white/10 rounded text-white/60 text-[10px] uppercase font-bold">No</button>
                           <button onClick={handleUndoMove} className="px-2 py-1 bg-red-600 hover:bg-red-500 rounded text-white text-[10px] uppercase font-bold shadow-lg">Yes, Revert</button>
                       </div>
                   )}
               </div>
          </div>
      )}
    </div>
  );
}