import { ReactNode, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Store, Menu, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuthStore } from '../store/useAuthStore';

export function DashboardLayout({
  title,
  roleLabel,
  tabs,
  activeTab,
  onTabChange,
  children,
}: {
  title: string;
  roleLabel: string;
  tabs: { id: string; label: string }[];
  activeTab: string;
  onTabChange: (id: string) => void;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleSelectTab = (id: string) => {
    onTabChange(id);
    setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <>
      <div>
        <div className="p-6 border-b border-[#D8E6DF]/15 flex items-center justify-between">
          <div>
            <Link to="/" className="font-serif text-2xl tracking-[0.22em] text-white block">ARNIKA</Link>
            <span className="text-[10px] uppercase tracking-[0.22em] text-[#B99A62] mt-1 block">{roleLabel}</span>
          </div>
          <button onClick={() => setMobileMenuOpen(false)} className="lg:hidden p-1 text-white" aria-label="Close Menu">
            <X className="w-5 h-5" />
          </button>
        </div>
        <nav className="p-4 space-y-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => handleSelectTab(t.id)}
              className={`w-full text-left px-4 py-2.5 rounded-sm text-xs uppercase tracking-[0.14em] transition-colors ${
                activeTab === t.id ? 'bg-[#0D5759] text-white font-semibold' : 'hover:bg-white/5 text-[#D8E6DF]/80'
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </div>

      <div className="p-4 border-t border-[#D8E6DF]/15 space-y-2 text-xs">
        <div className="px-2 pb-2">
          <p className="font-medium text-white truncate">{user?.fullName}</p>
          <p className="text-[10px] text-[#D8E6DF]/65 truncate">{user?.email}</p>
        </div>
        <Link to="/" className="flex items-center gap-2 px-3 py-2 hover:bg-white/5 text-[#B99A62]">
          <Store className="w-4 h-4" /> View Storefront
        </Link>
        <button onClick={handleLogout} className="w-full flex items-center gap-2 px-3 py-2 hover:bg-white/5 text-[#D8E6DF]">
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-[#FBF8F2] flex flex-col lg:flex-row">
      {/* Mobile Top Bar with Hamburger Toggle */}
      <div className="lg:hidden sticky top-0 z-40 bg-[#092522] text-white px-4 h-16 flex items-center justify-between border-b border-[#D8E6DF]/15">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 -ml-2 text-white hover:text-[#B99A62]"
            aria-label="Open Panel Menu"
          >
            <Menu className="w-6 h-6" />
          </button>
          <div>
            <span className="font-serif text-lg tracking-[0.2em] block leading-none">ARNIKA</span>
            <span className="text-[9px] uppercase tracking-[0.18em] text-[#B99A62]">{roleLabel}</span>
          </div>
        </div>
        <Link to="/" className="text-[10px] uppercase tracking-[0.15em] text-[#D8E6DF] border border-[#D8E6DF]/30 px-2.5 py-1.5">
          Storefront
        </Link>
      </div>

      {/* Mobile Slide-Over Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 lg:hidden flex"
            onClick={() => setMobileMenuOpen(false)}
          >
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'tween', duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="w-72 max-w-[82vw] bg-[#092522] text-[#D8E6DF] h-full flex flex-col justify-between overflow-y-auto shadow-2xl"
            >
              {sidebarContent}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Desktop Deep Emerald Sidebar */}
      <aside className="hidden lg:flex w-64 bg-[#092522] text-[#D8E6DF] flex-col justify-between shrink-0 min-h-screen sticky top-0 h-screen overflow-y-auto">
        {sidebarContent}
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-10 overflow-x-auto">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between gap-4 mb-6">
            <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl text-[#092522]">{title}</h1>
            <span className="lg:hidden text-[10px] uppercase tracking-[0.15em] bg-[#0B4A44] text-white px-2.5 py-1 rounded-[2px]">
              {tabs.find((t) => t.id === activeTab)?.label}
            </span>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
