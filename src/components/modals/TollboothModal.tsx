import React from 'react';
import { ShieldAlert, Save } from 'lucide-react';
import { Node, Layer } from '../../types';

interface TollboothModalProps {
  tollboothModalOpen: boolean;
  setTollboothModalOpen: (open: boolean) => void;
  tollboothNode: Node | null;
  setTollboothNode: (node: Node | null) => void;
  pendingAction: (() => void) | null;
  setPendingAction: (action: (() => void) | null) => void;
  tollboothLogMessage: string;
  setTollboothLogMessage: (message: string) => void;
  tollboothDestination: string;
  currentLayer: Layer;
  executeTollboothCheckout: () => void;
  bypassTollboothCheckout: () => void;
  setTollboothSnoozeUntil: (time: number) => void;
}

export default function TollboothModal({
  tollboothModalOpen,
  setTollboothModalOpen,
  tollboothNode,
  setTollboothNode,
  pendingAction,
  setPendingAction,
  tollboothLogMessage,
  setTollboothLogMessage,
  tollboothDestination,
  currentLayer,
  executeTollboothCheckout,
  bypassTollboothCheckout,
  setTollboothSnoozeUntil
}: TollboothModalProps) {
  if (!tollboothModalOpen) return null;

  return (
    <div className="absolute inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md">
        <div className="bg-neutral-900 border border-red-500/50 rounded-xl p-6 max-w-lg w-full shadow-[0_0_50px_rgba(220,38,38,0.2)] animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3 mb-4 text-red-400">
                <ShieldAlert size={28} />
                <h3 className="text-xl font-bold uppercase tracking-widest">Tollbooth Interception</h3>
            </div>
            <p className="text-sm text-white/80 mb-6 leading-relaxed">
                This layer requires checkout. To preserve your context for your future self, you must log what you accomplished or what the next micro-step is before exiting.
            </p>
            <div className="text-xs text-blue-400 mb-2 font-mono">Vector: {currentLayer.name} ➡️ {tollboothDestination}</div>
            <textarea
                autoFocus
                className="w-full bg-black/50 border border-white/20 rounded-lg p-4 text-sm text-white focus:outline-none focus:border-red-400 focus:bg-white/10 resize-none min-h-[120px] mb-4"
                placeholder="Captain's Log: Completed the UI draft. Next step is wiring up the database..."
                value={tollboothLogMessage}
                onChange={(e) => setTollboothLogMessage(e.target.value)}
            />
            <div className="flex justify-end gap-3">
                <button 
                    onClick={() => { setTollboothModalOpen(false); setTollboothNode(null); setPendingAction(null); }}
                    className="px-4 py-2 rounded-lg text-sm font-bold text-white/60 hover:text-white hover:bg-white/10 transition-colors"
                >
                    Stay in Layer
                </button>
                <button 
                    onClick={() => { setTollboothSnoozeUntil(Date.now() + 5 * 60 * 1000); bypassTollboothCheckout(); }}
                    className="px-4 py-2 rounded-lg text-sm font-bold text-white/60 hover:text-white hover:bg-white/10 transition-colors"
                >
                    Snooze (5 Min)
                </button>
                <button 
                    onClick={bypassTollboothCheckout}
                    className="px-4 py-2 rounded-lg text-sm font-bold text-white/60 hover:text-white hover:bg-red-500/20 transition-colors"
                >
                    Leave Without Logging
                </button>
                <button 
                    onClick={executeTollboothCheckout}
                    disabled={!tollboothLogMessage.trim()}
                    className="px-4 py-2 rounded-lg text-sm font-bold bg-red-600 hover:bg-red-500 text-white transition-colors shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                    <Save size={16} />
                    Log & Continue
                </button>
            </div>
        </div>
    </div>
  );
}
