import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Menu,
  User as UserIcon,
  ShieldCheck,
  LogOut,
  Disc3,
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useLibraryStore } from '../store/libraryStore';
import { useToastStore } from '../store/toastStore';
import { resolveMediaUrl } from '../services/api';

interface TopBarProps {
  onOpenMobileMenu: () => void;
}

export function TopBar({ onOpenMobileMenu }: TopBarProps) {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const resetLibrary = useLibraryStore((s) => s.resetLibrary);
  const showToast = useToastStore((s) => s.showToast);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const handleLogout = () => {
    logout();
    resetLibrary();
    setDropdownOpen(false);
    showToast('Signed out of Soundify', 'info');
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between px-4 sm:px-6 py-3.5 bg-[#121212]/80 backdrop-blur-md">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open menu"
          className="lg:hidden p-2 rounded-full bg-black/50 text-white hover:bg-black/80 transition"
        >
          <Menu className="w-5 h-5" />
        </button>

        <Link to="/" className="lg:hidden flex items-center gap-2 mr-2">
          <Disc3 className="w-6 h-6 text-[#1DB954]" />
          <span className="font-extrabold text-base">Soundify</span>
        </Link>

        <div className="hidden sm:flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Go back"
            className="w-8 h-8 rounded-full bg-black/60 hover:bg-black text-white flex items-center justify-center transition"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => navigate(1)}
            aria-label="Go forward"
            className="w-8 h-8 rounded-full bg-black/60 hover:bg-black text-white flex items-center justify-center transition"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {user ? (
          <div className="relative">
            <button
              type="button"
              onClick={() => setDropdownOpen((v) => !v)}
              className="flex items-center gap-2 p-1 pr-3 rounded-full bg-black/70 hover:bg-[#282828] border border-white/10 transition"
            >
              <img
                src={resolveMediaUrl(user.avatar || '/uploads/images/default-avatar.svg')}
                alt={user.name}
                className="w-7 h-7 rounded-full object-cover bg-[#282828]"
              />
              <span className="text-xs sm:text-sm font-semibold text-white max-w-[120px] truncate">
                {user.name}
              </span>
            </button>

            {dropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setDropdownOpen(false)}
                />
                <div className="absolute right-0 mt-2 w-52 rounded-lg bg-[#282828] border border-white/10 shadow-2xl py-1.5 z-50 text-sm">
                  <div className="px-3 py-2 border-b border-white/10">
                    <p className="font-semibold text-white truncate">{user.name}</p>
                    <p className="text-xs text-[#B3B3B3] truncate">{user.email}</p>
                  </div>
                  <Link
                    to="/profile"
                    onClick={() => setDropdownOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2 text-white/90 hover:bg-white/10"
                  >
                    <UserIcon className="w-4 h-4 text-[#B3B3B3]" />
                    Profile & Settings
                  </Link>
                  {user.role === 'admin' && (
                    <Link
                      to="/admin"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 text-[#1DB954] hover:bg-white/10"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      Admin Dashboard
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-rose-400 hover:bg-white/10 border-t border-white/10 mt-1"
                  >
                    <LogOut className="w-4 h-4" />
                    Log out
                  </button>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Link
              to="/register"
              className="px-4 py-2 rounded-full text-sm font-bold text-[#B3B3B3] hover:text-white transition"
            >
              Sign up
            </Link>
            <Link
              to="/login"
              className="px-5 py-2 rounded-full text-sm font-bold bg-white text-black hover:scale-105 transition"
            >
              Log in
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
