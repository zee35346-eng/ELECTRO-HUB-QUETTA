import React, { useState } from 'react';

interface ProductVisualProps {
  imageKey: string;
  alt: string;
  className?: string;
}

const ApplianceVectorIllustration: React.FC<{ variant: string; label: string }> = ({
  variant,
  label,
}) => {
  return (
    <div className="w-full h-full bg-gradient-to-br from-slate-50 via-white to-slate-100 flex flex-col items-center justify-center p-6 select-none">
      {variant === 'mixer' && (
        <svg viewBox="0 0 120 96" className="w-28 h-24" fill="none" aria-hidden="true">
          <rect x="24" y="72" width="72" height="10" rx="4" fill="#092B55" />
          <path d="M30 72V28C30 20 36 16 44 16H82C88 16 92 20 92 26V34H54V72H30Z" fill="#092B55" />
          <path d="M58 44H88L84 70H62L58 44Z" fill="#E2E8F0" stroke="#092B55" strokeWidth="2" />
          <path d="M73 34V46" stroke="#FF7900" strokeWidth="3" strokeLinecap="round" />
          <circle cx="42" cy="25" r="4" fill="#FF7900" />
        </svg>
      )}
      {variant === 'toaster' && (
        <svg viewBox="0 0 120 96" className="w-28 h-24" fill="none" aria-hidden="true">
          <rect x="22" y="54" width="76" height="22" rx="5" fill="#092B55" />
          <rect x="22" y="28" width="76" height="22" rx="5" fill="#092B55" />
          <rect x="30" y="50" width="60" height="4" fill="#FF7900" />
          <rect x="46" y="76" width="28" height="6" rx="2" fill="#94A3B8" />
          <circle cx="84" cy="39" r="3" fill="#FF7900" />
          <rect x="46" y="20" width="28" height="6" rx="3" fill="#CBD5E1" />
        </svg>
      )}
      {variant === 'handblender' && (
        <svg viewBox="0 0 120 96" className="w-28 h-24" fill="none" aria-hidden="true">
          <rect x="50" y="10" width="20" height="34" rx="8" fill="#092B55" />
          <circle cx="60" cy="22" r="3.5" fill="#FF7900" />
          <rect x="57" y="44" width="6" height="32" fill="#94A3B8" />
          <path d="M48 76H72L76 86H44L48 76Z" fill="#092B55" />
          <path d="M54 81H66" stroke="#FF7900" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )}
      {!['mixer', 'toaster', 'handblender'].includes(variant) && (
        <svg viewBox="0 0 120 96" className="w-28 h-24" fill="none" aria-hidden="true">
          <rect x="32" y="16" width="56" height="64" rx="10" fill="#092B55" />
          <circle cx="60" cy="48" r="16" stroke="#FF7900" strokeWidth="3" />
          <path d="M52 48H68M60 40V56" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      )}
      <span className="mt-2 text-[11px] font-mono text-slate-500 text-center line-clamp-1">
        {label}
      </span>
    </div>
  );
};

export const ProductVisual: React.FC<ProductVisualProps> = ({
  imageKey,
  alt,
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  if (imageKey.startsWith('svg:') || failed || !imageKey) {
    const svgVariant = imageKey.startsWith('svg:') ? imageKey.slice(4) : 'generic';
    return (
      <div className={`overflow-hidden bg-slate-50 ${className}`}>
        <ApplianceVectorIllustration variant={svgVariant} label={alt} />
      </div>
    );
  }

  return (
    <div className={`overflow-hidden bg-slate-100 ${className}`}>
      <img
        src={imageKey}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
      />
    </div>
  );
};
