import { Package } from 'lucide-react';

export default function FormIntro({ icon: Icon = Package, title, description, tone = 'berry' }) {
  const tones = {
    berry: 'bg-berry-100 text-berry-600',
    plum: 'bg-plum-100 text-plum-600',
    mint: 'bg-mint-100 text-mint-600',
    mango: 'bg-mango-100 text-mango-600',
    sky: 'bg-sky-100 text-sky-600',
  };
  return (
    <div className="flex items-start gap-3 mb-5 pb-4 border-b border-cream-200">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${tones[tone] || tones.berry}`}>
        <Icon size={19} />
      </div>
      <div className="min-w-0">
        <h3 className="font-display text-lg font-semibold text-cocoa-900 leading-tight">{title}</h3>
        {description && <p className="text-xs sm:text-sm text-cocoa-400 mt-0.5 leading-relaxed">{description}</p>}
      </div>
    </div>
  );
}
