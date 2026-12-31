import { Menu, X } from 'lucide-react';
import { useState } from 'react';

interface HeaderProps {
  activeSection: 'public' | 'admin';
  onOpenAdmin: () => void;
  onNavigatePublic: (hash: string) => void;
  pendingCount?: number;
}

const NAV_LINKS = [
  { label: 'Služby', href: '#sluzby' },
  { label: 'Realizace', href: '#realizace' },
  { label: 'Technika', href: '#technika' },
  { label: 'Reference', href: '#reference' },
];

export function Header({
  activeSection,
  onOpenAdmin,
  onNavigatePublic,
  pendingCount = 0,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (href: string) => {
    setMobileOpen(false);
    onNavigatePublic(href);
  };

  const handleAdminClick = () => {
    setMobileOpen(false);
    onOpenAdmin();
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#DDE2E8]">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single clean display wordmark */}
        <button
          type="button"
          onClick={() => handleLinkClick('#uvod')}
          className="font-display text-xl font-bold tracking-tight text-[#11161B] whitespace-nowrap shrink-0 hover:text-[#D97706] transition-colors"
        >
          AR-STAV
        </button>

        {/* Zone 2: 5 concise single-line text links */}
        <nav
          aria-label="Hlavní navigace"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#475569]"
        >
          {NAV_LINKS.map((link) => (
            <button
              key={link.href}
              type="button"
              onClick={() => handleLinkClick(link.href)}
              className="whitespace-nowrap shrink-0 py-1 hover:text-[#11161B] border-b border-transparent hover:border-[#11161B] transition-colors"
            >
              {link.label}
            </button>
          ))}
          <button
            type="button"
            onClick={handleAdminClick}
            className={`whitespace-nowrap shrink-0 py-1 border-b transition-colors ${
              activeSection === 'admin'
                ? 'text-[#11161B] border-[#D97706] font-semibold'
                : 'border-transparent hover:text-[#11161B] hover:border-[#11161B]'
            }`}
          >
            {pendingCount > 0 ? `Správa (${pendingCount})` : 'Správa'}
          </button>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="hidden md:flex items-center shrink-0">
          <button
            type="button"
            onClick={() => handleLinkClick('#poptavka')}
            className="px-5 py-2.5 text-sm font-semibold bg-[#D97706] text-white hover:bg-[#B45309] transition-colors whitespace-nowrap shrink-0"
          >
            Nezávazná poptávka
          </button>
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Zavřít menu' : 'Otevřít menu'}
          className="md:hidden p-2 -mr-2 text-[#11161B] hover:bg-[#F5F6F7] transition-colors shrink-0"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-white border-t border-[#DDE2E8] px-5 py-4 space-y-1">
          {NAV_LINKS.map((link) => (
            <button
              key={link.href}
              type="button"
              onClick={() => handleLinkClick(link.href)}
              className="block w-full text-left py-2.5 text-sm font-medium text-[#11161B] hover:text-[#D97706] transition-colors"
            >
              {link.label}
            </button>
          ))}
          <button
            type="button"
            onClick={handleAdminClick}
            className="block w-full text-left py-2.5 text-sm font-medium text-[#11161B] hover:text-[#D97706] transition-colors"
          >
            {pendingCount > 0 ? `Správa (${pendingCount})` : 'Správa'}
          </button>
          <div className="pt-3 border-t border-[#DDE2E8]">
            <button
              type="button"
              onClick={() => handleLinkClick('#poptavka')}
              className="w-full py-3 px-4 text-sm font-semibold bg-[#D97706] text-white hover:bg-[#B45309] transition-colors"
            >
              Nezávazná poptávka
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
