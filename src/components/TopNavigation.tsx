import React from 'react';
import { Map, Activity, ArrowLeft, Folder, ChevronRight } from 'lucide-react';
import { Layer, LayerRegistry, Node } from '../types';

interface TopNavigationProps {
  setIsMapOpen: (open: boolean) => void;
  setIsLedgerOpen: (open: boolean) => void;
  layerHistory: string[];
  registry: LayerRegistry;
  enforceTollbooth: (action: () => void, destinationName?: string) => void;
  handleReturnBack: () => void;
  breadcrumbs: Layer[];
  environmentNode: Node | null;
  currentLayer: Layer;
  setActiveDeckNode: (node: { id: string; layerId: string } | null) => void;
  setIsRightDeckOpen: (open: boolean) => void;
  jumpToLayer: (layerId: string) => void;
}

export default function TopNavigation({
  setIsMapOpen,
  setIsLedgerOpen,
  layerHistory,
  registry,
  enforceTollbooth,
  handleReturnBack,
  breadcrumbs,
  environmentNode,
  currentLayer,
  setActiveDeckNode,
  setIsRightDeckOpen,
  jumpToLayer,
}: TopNavigationProps) {
  return (
    <div className="absolute top-6 left-6 flex items-center gap-2 text-xs font-medium tracking-widest uppercase text-white select-none z-40 opacity-50 transition-all duration-300 hover:opacity-100 hover:bg-black/60 hover:backdrop-blur-md hover:shadow-xl rounded-full px-4 py-2 -ml-4 max-w-[calc(100vw-48px)] min-w-0">
      {/* WORLD MAP TRIGGER */}
      <button onClick={() => setIsMapOpen(true)} className="p-1.5 hover:bg-white/20 rounded-full transition-colors text-blue-300 flex-shrink-0" title="World Map (Cmd + K)">
        <Map size={16} />
      </button>

      {/* LEDGER TRIGGER */}
      <button onClick={() => setIsLedgerOpen(true)} className="p-1.5 hover:bg-white/20 rounded-full transition-colors text-blue-300 flex-shrink-0" title="Timeline Ledger">
        <Activity size={16} />
      </button>

      <div className="w-px h-4 bg-white/20 mx-1 flex-shrink-0" />

      {/* REWIRED: Chronological Back Button */}
      {layerHistory.length > 0 && (
        <button onClick={() => {
          const prevLayerId = layerHistory[layerHistory.length - 1];
          const prevLayerName = registry[prevLayerId]?.name || 'Previous Layer';
          enforceTollbooth(handleReturnBack, prevLayerName);
        }} className="mr-2 p-1 hover:bg-white/20 rounded-full transition-colors flex-shrink-0">
          <ArrowLeft size={14} />
        </button>
      )}

      <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap scrollbar-hide min-w-0">
        {breadcrumbs.map((layer, index) => {
          const isCurrentLayer = index === breadcrumbs.length - 1;
          return (
            <React.Fragment key={layer.id}>
              <div 
                onClick={() => {
                  if (isCurrentLayer) {
                    if (environmentNode && currentLayer.parentId) {
                      setActiveDeckNode({ id: environmentNode.id, layerId: currentLayer.parentId });
                      setIsRightDeckOpen(true);
                    }
                  } else {
                    enforceTollbooth(() => jumpToLayer(layer.id), layer.name);
                  }
                }} 
                className={`flex items-center gap-2 transition-colors cursor-pointer flex-shrink-0 ${isCurrentLayer ? 'font-bold text-blue-300' : ''}`}
              >
                {layer.id === 'root' ? <Folder size={12} /> : null}
                <span>{layer.name}</span>
              </div>
              {index < breadcrumbs.length - 1 && <ChevronRight size={12} className="opacity-40 flex-shrink-0" />}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
