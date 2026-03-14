import React from 'react';
import { Search, X, MapPin, Folder } from 'lucide-react';

interface WorldMapModalProps {
  onClose: () => void;
  flatRegistry: any[];
  handleSearchSelect: (item: any) => void;
}

export default function WorldMapModal({ onClose, flatRegistry, handleSearchSelect }: WorldMapModalProps) {
  const [searchQuery, setSearchQuery] = React.useState('');

  const filteredItems = React.useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    return flatRegistry.filter(item => item.name.toLowerCase().includes(q));
  }, [searchQuery, flatRegistry]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="w-full max-w-2xl bg-neutral-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
        <div className="p-4 border-b border-white/10 flex items-center gap-3">
          <Search size={20} className="text-white/40" />
          <input
            autoFocus
            type="text"
            placeholder="Search layers and nodes... (Cmd + K)"
            className="flex-1 bg-transparent border-none outline-none text-white text-lg placeholder:text-white/20"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <X size={20} className="text-white/40" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {filteredItems.length > 0 ? (
            <div className="space-y-1">
              {filteredItems.map((item) => (
                <div
                  key={`${item.type}-${item.id}`}
                  onClick={() => handleSearchSelect(item)}
                  className="p-3 hover:bg-white/5 rounded-xl cursor-pointer flex items-center justify-between group transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${item.type === 'layer' ? 'bg-blue-500/20 text-blue-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
                      {item.type === 'layer' ? <Folder size={16} /> : <MapPin size={16} />}
                    </div>
                    <div>
                      <div className="text-sm font-medium text-white group-hover:text-blue-300 transition-colors">{item.name}</div>
                      <div className="text-[10px] uppercase tracking-widest text-white/30">In {item.parentName}</div>
                    </div>
                  </div>
                  <div className="text-[10px] uppercase tracking-widest text-white/20 font-bold opacity-0 group-hover:opacity-100 transition-opacity">
                    Jump to {item.type}
                  </div>
                </div>
              ))}
            </div>
          ) : searchQuery.trim() ? (
            <div className="p-8 text-center text-white/20 italic">No results found for "{searchQuery}"</div>
          ) : (
            <div className="p-8 text-center text-white/20 italic">Start typing to search the nexus...</div>
          )}
        </div>
      </div>
    </div>
  );
}
