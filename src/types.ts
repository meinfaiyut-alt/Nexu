export interface Portal {
  id: string;
  title: string;
  url: string;
}

export interface LogEntry {
  id: string;
  timestamp: string; // ISO string for strict chronological sorting
  content: string;
  type: 'system' | 'manual';
  layerId?: string; // Spatial Anchor: The War Room or Sector
  nodeId?: string;  // Spatial Anchor: The specific Node (if applicable)
  // Keep old fields for backwards compatibility during migration
  message?: string;
  actionTag?: 'CREATE' | 'DELETE' | 'MOVE' | 'PORTAL' | 'WAR_ROOM' | 'MANUAL';
}

export interface Node {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  label: string; 
  content?: string; 
  isStaged?: boolean;
  widgetType?: 'global-inbox' | 'rolling-radar' | 'ledger-preview' | 'workbench-collector';
  linkedLayerId?: string; 
  keepInMind?: string;
  captainsLog?: LogEntry[];
  externalPortals?: Portal[];
  requiresCheckout?: boolean;
  wbsSector?: string;
  tulpeeAvatar?: string;
  isStashed?: boolean;
  isMirror?: boolean;
  targetNodeId?: string;
  targetLayerId?: string;
  isTrashed?: boolean;
}

export interface Layer {
  id: string;
  parentId: string | null; 
  name: string;
  backgroundUrl: string;
  nodes: Node[];
  northStar: string;
  compass: string;
  quickCaptureQueue?: LogEntry[];
  layerInbox?: LogEntry[];
  isWorkbench?: boolean;
}

export type LayerRegistry = Record<string, Layer>;
