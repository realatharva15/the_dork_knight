import React from 'react';

interface AsciiBannerProps {
  compact?: boolean;
}

const BAT_LINES = [
  '    _,    _   _    ,_    ',
  ' .o888P     Y8o8Y     Y888o. ',
  ' d88888      888      88888b ',
  'd888888b_  _d888b_  _d888888b',
  '88888888888888888888888888888',
  "Y8888P'Y888P'Y8P'Y888P'Y8888P",
  "  'Y'   'Y'   '   'Y'   'Y'  ",
];

export const GoogleColoredDork: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span className={`font-bold tracking-tight ${className}`}>
    <span style={{ color: '#4285F4' }}>D</span>
    <span style={{ color: '#EA4335' }}>o</span>
    <span style={{ color: '#FBBC05' }}>r</span>
    <span style={{ color: '#34A853' }}>k</span>
  </span>
);

export const AsciiBanner: React.FC<AsciiBannerProps> = ({ compact = false }) => {
  if (compact) {
    return (
      <div className="font-mono text-xs leading-tight select-text overflow-x-auto py-1">
        <div className="flex items-center gap-3 whitespace-pre">
          <span className="text-amber-400">[=BATMAN=]</span>
          <span className="text-slate-100 font-bold">
            THE <GoogleColoredDork /> KNIGHT
          </span>
          <span className="text-amber-400">[=BATMAN=]</span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto bg-[#0D1119] border border-[#232A3B] rounded-lg px-5 py-5">
      <div className="min-w-[720px] mx-auto flex items-center justify-center gap-6 font-mono">
        {/* Left Batman Emblem */}
        <pre
          aria-hidden="true"
          className="text-[11px] leading-[1.15] text-amber-400 select-none shrink-0"
        >
          {BAT_LINES.join('\n')}
        </pre>

        {/* Center Command Title with Google-colored "Dork" */}
        <div className="flex flex-col items-center justify-center text-center px-4">
          <div className="text-2xl sm:text-3xl font-bold tracking-wider text-slate-100 whitespace-nowrap">
            THE <GoogleColoredDork /> KNIGHT
          </div>
          <p className="mt-2 text-xs text-slate-400 font-sans tracking-normal">
            Two-Phase Google Dorking &amp; Authorized OSINT Document Workbench
          </p>
        </div>

        {/* Right Batman Emblem */}
        <pre
          aria-hidden="true"
          className="text-[11px] leading-[1.15] text-amber-400 select-none shrink-0"
        >
          {BAT_LINES.join('\n')}
        </pre>
      </div>
    </div>
  );
};
