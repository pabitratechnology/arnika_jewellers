import { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Store } from 'lucide-react';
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

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#FBF8F2] flex flex-col lg:flex-row">
      {/* Deep Emerald Sidebar */}
      <aside className="w-full lg:w-64 bg-[#092522] text-[#D8E6DF] flex flex-col justify-between shrink-0">
        <div>
          <div className="p-6 border-b border-[#D8E6DF]/15">
            <Link to="/" className="font-serif text-2xl tracking-[0.22em] text-white block">ARNIKA</Link>
            <span className="text-[10px] uppercase tracking-[0.22em] text-[#B99A62] mt-1 block">{roleLabel}</span>
          </div>
          <nav className="p-4 space-y-1">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => onTabChange(t.id)}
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
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 lg:p-10 overflow-x-auto">
        <div className="max-w-6xl mx-auto">
          <h1 className="font-serif text-3xl sm:text-4xl text-[#092522] mb-6">{title}</h1>
          {children}
        </div>
      </main>
    </div>
  );
}
