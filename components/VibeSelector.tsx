import React from 'react';
import { Vibe } from '../types.js';

interface VibeSelectorProps {
  selected: Vibe;
  onSelect: (vibe: Vibe) => void;
}

const VIBE_META: Record<Vibe, { emoji: string; label: string; desc: string; bg: string }> = {
  [Vibe.SERIOUS]: { emoji: '⚖️', label: 'جـاد / رصيـن', desc: 'تغطية تحليلية هادئة بليغة الملامح', bg: 'hover:border-blue-500/50' },
  [Vibe.SARCASTIC]: { emoji: '🎭', label: 'ساخـر / تهكّمي', desc: 'إسقاط سريالي ذكي على مفارقات الحدث', bg: 'hover:border-yellow-500/50' },
  [Vibe.URGENT]: { emoji: '🚨', label: 'عـاجل / صـادم', desc: 'توتر حركي وإضاءة عالية الاستنفار', bg: 'hover:border-red-500/50' },
  [Vibe.VIRAL]: { emoji: '⚡', label: 'متفجـّر / وايرال', desc: 'إبهار رقمي فائق لانتشار فوري وجذاب', bg: 'hover:border-orange-500/50' },
  [Vibe.CINEMATIC]: { emoji: '🎬', label: 'سينمـائي مذهـل', desc: 'أجواء عريضة سينمائية ومشاعر تراجيدية', bg: 'hover:border-purple-500/50' },
  [Vibe.MINIMALIST]: { emoji: '⚪', label: 'بسـيط / اختـزالي', desc: 'تركيز لامتناهي على عنصر واحد نقي', bg: 'hover:border-neutral-500/50' },
  [Vibe.DRAMATIC]: { emoji: '🕯️', label: 'درامـاتي / مؤثّـر', desc: 'ظلال قاتمة وإضاءة جانبية جياشة بالأسى', bg: 'hover:border-amber-500/50' },
  [Vibe.FUTURISTIC]: { emoji: '🌌', label: 'مستقبـلي / خيـال', desc: 'طابع مستقبلي وتناغم مع الفضاء والتقنية', bg: 'hover:border-cyan-500/50' }
};

const VibeSelector: React.FC<VibeSelectorProps> = ({ selected, onSelect }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 w-full text-right" dir="rtl">
      {(Object.keys(VIBE_META) as Vibe[]).map((vibeKey) => {
        const meta = VIBE_META[vibeKey];
        const isSelected = selected === vibeKey;

        return (
          <button
            key={vibeKey}
            type="button"
            onClick={() => onSelect(vibeKey)}
            className={`p-6 rounded-[2rem] border text-right transition-all duration-300 relative overflow-hidden group cursor-pointer ${
              isSelected
                ? 'border-orange-500 bg-orange-500/10 shadow-[0_15px_30px_rgba(243,112,33,0.15)] scale-[1.02]'
                : `border-neutral-800 bg-black/40 hover:bg-neutral-900/60 ${meta.bg}`
            }`}
          >
            {/* Subtle light effect on hover */}
            <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/5 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
            
            <div className="flex justify-between items-center mb-3">
              <span className="text-4xl">{meta.emoji}</span>
              <div className={`w-4 h-4 rounded-full transition-transform duration-300 ${isSelected ? 'bg-orange-500 scale-125' : 'bg-neutral-800'}`} />
            </div>
            
            <h4 className={`text-xl font-black mb-1 ${isSelected ? 'text-white' : 'text-neutral-300'}`}>
              {meta.label}
            </h4>
            <p className="text-neutral-500 text-sm leading-relaxed font-medium">
              {meta.desc}
            </p>
          </button>
        );
      })}
    </div>
  );
};

export default VibeSelector;
