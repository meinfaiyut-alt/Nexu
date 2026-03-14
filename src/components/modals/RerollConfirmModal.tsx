import React from 'react';
import { Dices } from 'lucide-react';

interface RerollConfirmModalProps {
  rerollConfirmOpen: boolean;
  cancelRerollBackground: () => void;
  confirmRerollBackground: () => void;
}

export default function RerollConfirmModal({
  rerollConfirmOpen,
  cancelRerollBackground,
  confirmRerollBackground
}: RerollConfirmModalProps) {
  if (!rerollConfirmOpen) return null;

  return (
    <div className="absolute inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm">
        <div className="bg-neutral-900 border border-white/20 rounded-xl p-6 max-w-sm w-full shadow-2xl animate-in zoom-in-95 duration-200">
            <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2"><Dices className="text-blue-400" size={20} />Reroll Background?</h3>
            <p className="text-sm text-white/70 mb-6 leading-relaxed">Are you sure you want to replace the current background? This will overwrite your existing image.</p>
            <div className="flex justify-end gap-3">
                <button onClick={cancelRerollBackground} className="px-4 py-2 rounded-lg text-sm font-bold text-white/60 hover:text-white hover:bg-white/10 transition-colors">Cancel</button>
                <button onClick={confirmRerollBackground} className="px-4 py-2 rounded-lg text-sm font-bold bg-blue-600 hover:bg-blue-500 text-white transition-colors shadow-lg">Yes, Reroll</button>
            </div>
        </div>
    </div>
  );
}
