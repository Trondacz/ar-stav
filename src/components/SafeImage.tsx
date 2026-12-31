import { useState } from 'react';
import { HardHat } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function SafeImage({ src, alt, className = 'w-full h-full object-cover' }: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#1A222A] to-[#2B3744] flex flex-col items-center justify-center p-6 text-center text-white/80">
        <HardHat className="w-8 h-8 mb-2 text-[#F59E0B]" />
        <span className="text-xs font-medium tracking-wide">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

interface TechnicalSchematicProps {
  type: 'hammer' | 'skid' | 'container' | 'roller' | 'laser';
  title: string;
}

export function TechnicalSchematic({ type, title }: TechnicalSchematicProps) {
  return (
    <div
      className="w-full h-full bg-[#151C23] flex flex-col items-center justify-center relative overflow-hidden p-6"
      role="img"
      aria-label={`Technické schéma: ${title}`}
    >
      <div
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, #334155 1px, transparent 1px), linear-gradient(to bottom, #334155 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />
      <svg
        viewBox="0 0 240 130"
        className="w-full max-w-[220px] h-auto relative z-10"
        fill="none"
        stroke="#E2E8F0"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {type === 'hammer' && (
          <>
            <line x1="25" y1="112" x2="215" y2="112" stroke="#475569" strokeDasharray="4 4" />
            <rect x="88" y="22" width="52" height="22" rx="2" stroke="#F59E0B" />
            <rect x="96" y="44" width="36" height="44" rx="2" />
            <path d="M110 88 L118 88 L116 112 L112 112 Z" fill="#F59E0B" stroke="#F59E0B" />
            <path d="M132 32 L175 18" stroke="#94A3B8" strokeWidth="2.5" />
            <path d="M65 112 L75 100 M160 112 L152 99" stroke="#F59E0B" />
            <circle cx="96" cy="104" r="2" fill="#94A3B8" stroke="none" />
            <circle cx="136" cy="106" r="2" fill="#94A3B8" stroke="none" />
          </>
        )}
        {type === 'skid' && (
          <>
            <line x1="25" y1="108" x2="215" y2="108" stroke="#475569" strokeDasharray="4 4" />
            <rect x="64" y="48" width="68" height="36" rx="3" />
            <path d="M78 48 L88 26 L124 26 L132 48" stroke="#F59E0B" />
            <path d="M132 62 L176 76 L190 92 L162 96 L154 78" />
            <path d="M190 92 L208 92 M190 84 L190 96" stroke="#F59E0B" strokeWidth="2" />
            <circle cx="80" cy="92" r="14" stroke="#E2E8F0" />
            <circle cx="80" cy="92" r="5" stroke="#F59E0B" />
            <circle cx="118" cy="92" r="14" stroke="#E2E8F0" />
            <circle cx="118" cy="92" r="5" stroke="#F59E0B" />
          </>
        )}
        {type === 'container' && (
          <>
            <line x1="20" y1="108" x2="220" y2="108" stroke="#475569" strokeDasharray="4 4" />
            <path d="M40 42 L152 42 L152 88 L40 88 Z" stroke="#F59E0B" />
            <line x1="68" y1="42" x2="68" y2="88" stroke="#64748B" />
            <line x1="96" y1="42" x2="96" y2="88" stroke="#64748B" />
            <line x1="124" y1="42" x2="124" y2="88" stroke="#64748B" />
            <path d="M158 88 L158 50 L188 50 L198 68 L198 88 Z" />
            <path d="M168 58 L184 58 L190 68 L168 68 Z" stroke="#94A3B8" />
            <circle cx="62" cy="96" r="10" />
            <circle cx="136" cy="96" r="10" />
            <circle cx="182" cy="96" r="10" />
          </>
        )}
        {type === 'roller' && (
          <>
            <line x1="25" y1="108" x2="215" y2="108" stroke="#475569" strokeDasharray="4 4" />
            <path d="M62 96 L158 96 L168 84 L56 84 Z" stroke="#F59E0B" fill="#F59E0B" fillOpacity="0.12" />
            <rect x="78" y="60" width="60" height="24" rx="2" />
            <path d="M138 66 L176 32 L188 32" strokeWidth="2.2" />
            <path d="M68 48 Q84 36 100 48" stroke="#F59E0B" strokeDasharray="3 3" />
            <path d="M112 48 Q128 36 144 48" stroke="#F59E0B" strokeDasharray="3 3" />
          </>
        )}
        {type === 'laser' && (
          <>
            <line x1="25" y1="108" x2="215" y2="108" stroke="#475569" strokeDasharray="4 4" />
            <line x1="78" y1="54" x2="54" y2="108" />
            <line x1="78" y1="54" x2="102" y2="108" />
            <line x1="78" y1="54" x2="78" y2="108" stroke="#64748B" />
            <rect x="66" y="34" width="24" height="20" rx="2" stroke="#F59E0B" />
            <line x1="90" y1="42" x2="210" y2="42" stroke="#F59E0B" strokeWidth="1.5" strokeDasharray="6 4" />
            <line x1="184" y1="24" x2="184" y2="108" strokeWidth="2" />
            <rect x="176" y="36" width="16" height="12" rx="1" stroke="#F59E0B" />
          </>
        )}
      </svg>
      <span className="relative z-10 mt-3 text-[11px] font-mono text-slate-400 tracking-wide">
        Technický přehled příslušenství
      </span>
    </div>
  );
}
