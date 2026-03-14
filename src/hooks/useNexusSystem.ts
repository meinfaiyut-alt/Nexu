import { useState, useRef, useEffect, useMemo } from 'react';
import { Portal, LogEntry, Node, Layer, LayerRegistry } from '../types';

export const ROOT_ID = 'root';

export const INITIAL_REGISTRY: LayerRegistry = {
  [ROOT_ID]: {
    id: ROOT_ID,
    parentId: null,
    name: 'Home',
    backgroundUrl: 'https://picsum.photos/seed/nexus_start/1920/1080?blur=2', 
    northStar: 'Map the Rabbit Holes.',
    compass: '',
    quickCaptureQueue: [],
    layerInbox: [],
    nodes: [
      { 
        id: 'n1', x: 400, y: 300, width: 128, height: 128, label: 'Start Here', content: 'Welcome to your Visual Nexus.',
        keepInMind: '', captainsLog: [], externalPortals: [], requiresCheckout: false, wbsSector: '0.0_SYSTEM'
      },
    ],
  }
};

export function useNexusSystem() {
  const [registry, setRegistry] = useState<LayerRegistry>(INITIAL_REGISTRY);
  const [activeLayerId, setActiveLayerId] = useState<string>(ROOT_ID);
  const [layerHistory, setLayerHistory] = useState<string[]>([]);
  const [isReady, setIsReady] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  
  const currentLayer = registry[activeLayerId] || registry[ROOT_ID];

  const appendSystemLog = (
    message: string, 
    actionTag: 'CREATE' | 'DELETE' | 'MOVE' | 'PORTAL' | 'WAR_ROOM' | 'MANUAL', 
    targetLayerId: string, 
    targetNodeId?: string
  ) => {
    setRegistry(prev => {
      const newRegistry = { ...prev };
      const targetLayer = newRegistry[targetLayerId];
      if (!targetLayer) return prev;

      const newLog: LogEntry = {
        id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        timestamp: new Date().toISOString(),
        message,
        content: message,
        actionTag,
        type: actionTag === 'MANUAL' ? 'manual' : 'system',
        layerId: targetLayerId,
        nodeId: targetNodeId
      };

      if (targetNodeId) {
        const nodeIndex = targetLayer.nodes.findIndex(n => n.id === targetNodeId);
        if (nodeIndex > -1) {
          const node = targetLayer.nodes[nodeIndex];
          targetLayer.nodes[nodeIndex] = {
            ...node,
            captainsLog: [...(node.captainsLog || []), newLog]
          };
        }
      } else {
        targetLayer.layerInbox = [...(targetLayer.layerInbox || []), newLog];
      }
      
      return newRegistry;
    });
  };

  const editSystemLog = (
    logId: string,
    newContent: string
  ) => {
    setRegistry(prev => {
      const newRegistry = { ...prev };
      
      const updateLogArray = (logs: LogEntry[] | undefined) => 
        logs?.map(log => log.id === logId ? { ...log, message: newContent, content: newContent } : log) || [];

      (Object.values(newRegistry) as Layer[]).forEach(layer => {
        if (layer.layerInbox) {
          layer.layerInbox = updateLogArray(layer.layerInbox);
        }
        if (layer.quickCaptureQueue) {
          layer.quickCaptureQueue = updateLogArray(layer.quickCaptureQueue);
        }
        layer.nodes.forEach(node => {
          if (node.captainsLog) {
            node.captainsLog = updateLogArray(node.captainsLog);
          }
        });
      });
      
      broadcastSync(newRegistry);
      return newRegistry;
    });
  };

  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'INIT' || data.type === 'SYNC') {
          setRegistry(data.registry);
          setIsReady(true);
        }
      } catch (e) {
        console.error('WebSocket message error:', e);
      }
    };

    return () => {
      ws.close();
    };
  }, []);

  // FIX: Sweep and Heal Root Layer Patch (The Chemo Protocol)
  useEffect(() => {
    setRegistry(prev => {
      let isMutated = false;
      const nextReg = { ...prev };

      // Step 1: The Sweep. Remove the collector from ANY layer that is NOT the Root.
      Object.keys(nextReg).forEach(layerId => {
        if (layerId !== 'ROOT_ID' && layerId !== ROOT_ID) {
          const layer = nextReg[layerId];
          const hasVirus = layer.nodes.some(n => n.widgetType === 'workbench-collector');
          if (hasVirus) {
            nextReg[layerId] = {
              ...layer,
              nodes: layer.nodes.filter(n => n.widgetType !== 'workbench-collector')
            };
            isMutated = true;
          }
        }
      });

      // Step 2: The Heal. Ensure it DOES exist in the Root.
      const rootIdToUse = prev['ROOT_ID'] ? 'ROOT_ID' : ROOT_ID;
      const rootLayer = nextReg[rootIdToUse];
      
      if (rootLayer) {
        const hasWorkbench = rootLayer.nodes.some(n => n.widgetType === 'workbench-collector');
        if (!hasWorkbench) {
          const workbenchNode: Node = {
            id: 'widget-workbench-collector',
            x: 800, 
            y: 100,
            width: 350,
            height: 450,
            label: 'Workbench Collector',
            widgetType: 'workbench-collector',
            isStashed: false
          };

          nextReg[rootIdToUse] = {
            ...rootLayer,
            nodes: [...rootLayer.nodes, workbenchNode]
          };
          isMutated = true;
        }
      }

      // If we cleaned the virus or healed the root, broadcast the fixed database.
      if (isMutated) {
        broadcastSync(nextReg);
        return nextReg;
      }
      
      return prev; // No changes needed
    });
  }, []); // Run once on mount

  const broadcastSync = (newRegistry: LayerRegistry) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'SYNC', registry: newRegistry }));
    }
  };

  const drillDown = (nodeId: string) => {
    const node = currentLayer.nodes.find(n => n.id === nodeId);
    if (!node) return;

    if (node.linkedLayerId && registry[node.linkedLayerId]) {
      setLayerHistory(prev => [...prev, activeLayerId]);
      setActiveLayerId(node.linkedLayerId);
      return;
    }

    const newLayerId = `layer-${Date.now()}`;
    
    const newLayer: Layer = {
      id: newLayerId,
      parentId: activeLayerId, 
      name: node.label, 
      backgroundUrl: '', 
      nodes: [],
      northStar: '',
      compass: '',
      quickCaptureQueue: [],
      layerInbox: [],
    };

    setRegistry(prev => {
      const updatedCurrentLayer = {
        ...prev[activeLayerId],
        nodes: prev[activeLayerId].nodes.map(n => 
          n.id === nodeId ? { ...n, linkedLayerId: newLayerId } : n
        )
      };
      const newReg = { ...prev, [activeLayerId]: updatedCurrentLayer, [newLayerId]: newLayer };
      broadcastSync(newReg);
      return newReg;
    });
    setLayerHistory(prev => [...prev, activeLayerId]);
    setActiveLayerId(newLayerId);
  };

  const jumpToLayer = (layerId: string) => {
    if (registry[layerId]) {
      if (layerId === activeLayerId) return; // Prevent duplicate entries
      setLayerHistory(prev => [...prev, activeLayerId]);
      setActiveLayerId(layerId);
    }
  };

  const handleReturnBack = () => {
    if (layerHistory.length === 0) return;
    const newHistory = [...layerHistory];
    const previousLayerId = newHistory.pop();
    
    if (previousLayerId) {
      setActiveLayerId(previousLayerId);
      setLayerHistory(newHistory);
    }
  };

  const updateLayer = (updates: Partial<Layer>, targetLayerId: string = activeLayerId) => {
    setRegistry(prev => {
      const target = prev[targetLayerId];
      if (!target) return prev;
      
      const newReg = {
        ...prev,
        [targetLayerId]: { ...target, ...updates }
      };
      broadcastSync(newReg);
      return newReg;
    });
  };

  const addNode = (
    layerId: string, 
    label: string, 
    x: number, 
    y: number, 
    widgetType?: 'global-inbox' | 'rolling-radar' | 'ledger-preview'
  ) => {
    const newNode: Node = {
      id: crypto.randomUUID(),
      x, 
      y, 
      width: widgetType ? 300 : 128, 
      height: widgetType ? 400 : 128,
      label,
      widgetType,
      content: '',
      keepInMind: '',
      captainsLog: [],
      externalPortals: [],
      requiresCheckout: false
    };
    
    setRegistry(prev => {
      const targetLayer = prev[layerId];
      if (!targetLayer) return prev;
      
      const newReg = {
        ...prev,
        [layerId]: {
          ...targetLayer,
          nodes: [...targetLayer.nodes, newNode]
        }
      };
      broadcastSync(newReg);
      return newReg;
    });
    
    appendSystemLog(`Spawned node: ${newNode.label}`, 'CREATE', layerId);
    return newNode;
  };

  const updateNodeLabel = (id: string, label: string, targetLayerId: string = activeLayerId) => {
    setRegistry(prev => {
      const targetLayer = prev[targetLayerId];
      const node = targetLayer?.nodes.find(n => n.id === id);
      if (!node) return prev;

      const updatedNodes = targetLayer.nodes.map(n => n.id === id ? { ...n, label } : n);
      
      const newReg = {
        ...prev,
        [targetLayerId]: { ...targetLayer, nodes: updatedNodes }
      };

      if (node.linkedLayerId && newReg[node.linkedLayerId]) {
        newReg[node.linkedLayerId] = {
          ...newReg[node.linkedLayerId],
          name: label
        };
      }

      broadcastSync(newReg);
      return newReg;
    });
  };

  const updateNodeData = (id: string, updates: Partial<Node>, targetLayerId: string = activeLayerId) => {
      setRegistry(prev => {
          const layer = prev[targetLayerId];
          if (!layer) return prev;

          const nodeToUpdate = layer.nodes.find(n => n.id === id);
          
          // THE SYMLINK INTERCEPT: If it's a mirror, route the update to the original origin layer
          if (nodeToUpdate?.isMirror && nodeToUpdate.targetNodeId && nodeToUpdate.targetLayerId) {
            const originalLayer = prev[nodeToUpdate.targetLayerId];
            if (!originalLayer) return prev;
            
            const newReg = {
              ...prev,
              // Update the true origin database row
              [nodeToUpdate.targetLayerId]: {
                ...originalLayer,
                nodes: originalLayer.nodes.map(n => 
                  n.id === nodeToUpdate.targetNodeId ? { ...n, ...updates } : n
                )
              },
              // Update the ephemeral mirror's local state so the UI doesn't lag
              [targetLayerId]: {
                ...layer,
                nodes: layer.nodes.map(n => n.id === id ? { ...n, ...updates } : n)
              }
            };
            broadcastSync(newReg);
            return newReg;
          }

          // Standard local update fallback
          const updatedNodes = layer.nodes.map(n => n.id === id ? { ...n, ...updates } : n);
          const newReg = {
              ...prev,
              [targetLayerId]: { ...layer, nodes: updatedNodes }
          };
          broadcastSync(newReg);
          return newReg;
      });
  };

  const logExitToParentNode = (parentNodeId: string, parentLayerId: string, message: string) => {
      const timestamp = new Date().toLocaleString();
      const newLog: LogEntry = { 
        id: `log-${Date.now()}`, 
        timestamp, 
        message,
        content: message,
        type: 'system',
        layerId: parentLayerId,
        nodeId: parentNodeId
      };
      
      setRegistry(prev => {
         const parentLayer = prev[parentLayerId];
         if (!parentLayer) return prev;

         const updatedNodes = parentLayer.nodes.map(n => 
             n.id === parentNodeId 
             ? { ...n, captainsLog: [newLog, ...(n.captainsLog || [])] } 
             : n
         );
         const newReg = {
             ...prev,
             [parentLayerId]: { ...parentLayer, nodes: updatedNodes }
         };
         broadcastSync(newReg);
         return newReg;
      });
  };

  const moveNodeToLayer = (node: Node, fromLayerId: string, toLayerId: string, reason: string) => {
    if (fromLayerId === toLayerId) return; 

    setRegistry(prev => {
        const sourceLayer = prev[fromLayerId];
        const destLayer = prev[toLayerId];
        
        if (!sourceLayer || !destLayer) return prev;

        const updatedSourceNodes = sourceLayer.nodes.filter(n => n.id !== node.id);
        const updatedNode = { 
            ...node, 
            isStashed: false,
            x: window.innerWidth / 2 - (node.width / 2),
            y: window.innerHeight / 2 - (node.height / 2)
        };
        
        const updatedDestNodes = [...destLayer.nodes, updatedNode];

        const newReg = {
            ...prev,
            [fromLayerId]: { ...sourceLayer, nodes: updatedSourceNodes },
            [toLayerId]: { ...destLayer, nodes: updatedDestNodes }
        };

        // FIX: The Breadcrumb Sync. 
        // If the moved node has a linked layer (it's a folder), update that layer's parentId to the new destination.
        if (node.linkedLayerId && newReg[node.linkedLayerId]) {
            newReg[node.linkedLayerId] = {
                ...newReg[node.linkedLayerId],
                parentId: toLayerId
            };
        }

        broadcastSync(newReg);
        return newReg;
    });

    appendSystemLog(`Moved ${node.label} to ${registry[toLayerId]?.name || 'another layer'}: ${reason}`, 'MOVE', toLayerId);
  };

  const toggleNodeStaged = (nodeId: string, layerId: string) => {
    setRegistry(prev => {
      const layer = prev[layerId];
      if (!layer) return prev;
      
      const updatedNodes = layer.nodes.map(node => 
        node.id === nodeId ? { ...node, isStaged: !node.isStaged } : node
      );
      const updatedRegistry = {
        ...prev,
        [layerId]: { ...layer, nodes: updatedNodes }
      };
      // Ensure you broadcast/save the updated layer
      broadcastSync(updatedRegistry); 
      return updatedRegistry;
    });
  };

  const applyBackgroundTemplate = (url: string) => {
    setRegistry(prev => {
      const layer = prev[activeLayerId];
      if (!layer) return prev;
      const updatedLayer = { ...layer, backgroundUrl: url };
      const updatedRegistry = { ...prev, [activeLayerId]: updatedLayer };
      broadcastSync(updatedRegistry);
      return updatedRegistry;
    });
  };

  const deleteNode = (id: string) => {
    setRegistry(prev => {
      const nextReg = { ...prev };
      Object.keys(nextReg).forEach(layerId => {
        const layer = nextReg[layerId];
        nextReg[layerId] = {
          ...layer,
          nodes: layer.nodes.map(n => 
            (n.id === id || n.targetNodeId === id) ? { ...n, isTrashed: true } : n
          )
        };
      });
      broadcastSync(nextReg);
      return nextReg;
    });
  };

  const loadRegistry = (newRegistry: LayerRegistry) => {
    setRegistry(newRegistry);
    setActiveLayerId(ROOT_ID); 
    broadcastSync(newRegistry);
  };

  // PHASE 3: The Global Ledger Aggregation Engine
  const globalTimeline = useMemo(() => {
    const allLogs: LogEntry[] = [];
    const layers = Object.values(registry) as Layer[];
    
    layers.forEach(layer => {
      if (layer.layerInbox) allLogs.push(...layer.layerInbox);
      if (layer.quickCaptureQueue) allLogs.push(...layer.quickCaptureQueue);
      
      layer.nodes.forEach(node => {
        if (node.captainsLog) allLogs.push(...node.captainsLog);
      });
    });

    // Sort descending (newest at the top)
    return allLogs.sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }, [registry]);

  return { registry, currentLayer, activeLayerId, drillDown, jumpToLayer, updateLayer, updateNodeLabel, updateNodeData, moveNodeToLayer, toggleNodeStaged, applyBackgroundTemplate, loadRegistry, logExitToParentNode, setRegistry, broadcastSync, layerHistory, handleReturnBack, appendSystemLog, editSystemLog, globalTimeline, addNode, deleteNode };
}
