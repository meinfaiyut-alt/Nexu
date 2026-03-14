import React, { useState, useRef } from 'react';
import { Node } from '../types';

export function useCanvasPhysics(
  activeLayerId: string,
  moveNodeToLayer: (node: Node, from: string, to: string, reason: string) => void,
  updateNodeData: (nodeId: string, data: Partial<Node>, targetLayerId?: string) => void
) {
  const [holdingNode, setHoldingNode] = useState<{ node: Node, fromLayerId: string } | null>(null);
  const [lastMove, setLastMove] = useState<{ node: Node, from: string, to: string } | null>(null);
  const [showUndoConfirm, setShowUndoConfirm] = useState(false);
  const [isResizing, setIsResizing] = useState<boolean>(false);
  const dragStartPosRef = useRef({ x: 0, y: 0 });

  const handleResizeStart = (e: React.PointerEvent<HTMLDivElement>, node: Node, handle: string) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(true);
    const startX = e.clientX;
    const startY = e.clientY;
    const startWidth = node.width || 128; 
    const startHeight = node.height || 128; 
    const startNodeX = node.x;
    const startNodeY = node.y;

    const onPointerMove = (moveEvent: PointerEvent) => {
        const deltaX = moveEvent.clientX - startX;
        const deltaY = moveEvent.clientY - startY;
        let newWidth = startWidth;
        let newHeight = startHeight;
        let newX = startNodeX;
        let newY = startNodeY;

        if (handle.includes('e')) newWidth = Math.max(32, startWidth + deltaX);
        if (handle.includes('s')) newHeight = Math.max(32, startHeight + deltaY);
        if (handle.includes('w')) { 
            const proposedWidth = Math.max(32, startWidth - deltaX);
            newWidth = proposedWidth;
            newX = startNodeX + (startWidth - proposedWidth);
        }
        if (handle.includes('n')) { 
            const proposedHeight = Math.max(32, startHeight - deltaY);
            newHeight = proposedHeight;
            newY = startNodeY + (startHeight - proposedHeight);
        }
        updateNodeData(node.id, { width: newWidth, height: newHeight, x: newX, y: newY });
    };
    const onPointerUp = () => {
        setIsResizing(false);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
    };
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePlaceNode = () => {
    if (!holdingNode) return;
    moveNodeToLayer(holdingNode.node, holdingNode.fromLayerId, activeLayerId, "Drag & Drop Relocation");
    setLastMove({ node: holdingNode.node, from: holdingNode.fromLayerId, to: activeLayerId });
    setShowUndoConfirm(false); 
    setHoldingNode(null); 
  };

  const handleUndoMove = () => {
    if (!lastMove) return;
    moveNodeToLayer(lastMove.node, lastMove.to, lastMove.from, "Undo Relocation"); 
    setLastMove(null); 
    setShowUndoConfirm(false);
  };

  return {
    holdingNode,
    setHoldingNode,
    lastMove,
    setLastMove,
    showUndoConfirm,
    setShowUndoConfirm,
    isResizing,
    dragStartPosRef,
    handleResizeStart,
    handlePointerDown,
    handlePlaceNode,
    handleUndoMove
  };
}
