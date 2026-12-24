import { NavLink, Link } from 'react-router-dom';
import {
  Home,
  Search,
  Library,
  PlusSquare,
  Heart,
  Clock,
  Disc3,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useLibraryStore } from '../store/libraryStore';
import { resolveMediaUrl } from '../services/api';

interface LeftSidebarProps {
  onOpenCreatePlaylist: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function LeftSidebar({
  onOpenCreatePlaylist,
  mobileOpen = false,
  onCloseMobile,
}: LeftSidebarProps) {
  const { user, token } = useAuthStore();
  const { userPlaylists, likedSongs } = useLibraryStore();

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3.5 px-3 py-2.5 rounded-md text-sm font-semibold transition-colors ${
      isActive ? 'text-white bg-white/10' : 'text-[#B3B3B3] hover:text-white hover:bg-white/5'
    }`;

  const content = (
    <div className="flex flex-col h-full gap-2">
      {/* Top Navigation Card */}
      <div className="bg-[#121212] rounded-lg p-3 space-y-1">
        <div className="flex items-center justify-between px-2 py-2 mb-1">
          <Link
            to="/"
            onClick={onCloseMobile}
            className="flex items-center gap-2.5 group"
          >
            <div className="w-8 h-8 rounded-full bg-[#1DB954] flex items-center justify-center shadow-lg shadow-[#1DB954]/20 group-hover:scale-105 transition">
              <Disc3 className="w-5 h-5 text-black animate-[spin_8s_linear_infinite]" />
            </div>
            <span className="text-lg font-extrabold tracking-tight text-white">
              Soundify
            </span>
          </Link>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden p-1 text-[#B3B3B3] hover:text-white"
              aria-label="Close navigation"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <NavLink to="/" end className={navClass} onClick={onCloseMobile}>
          <Home className="w-5 h-5" />
          <span>Home</span>
        </NavLink>
        <NavLink to="/search" className={navClass} onClick={onCloseMobile}>
          <Search className="w-5 h-5" />
          <span>Search</span>
        </NavLink>
        <NavLink to="/ai-dj" className={navClass} onClick={onCloseMobile}>
          <Sparkles className="w-5 h-5 text-[#1DB954]" />
          <span>AI DJ</span>
        </NavLink>
      </div>

      {/* Library & Playlists Card */}
      <div className="flex-1 bg-[#121212] rounded-lg p-3 flex flex-col min-h-0">
        <div className="flex items-center justify-between px-2 py-1.5 mb-2">
          <NavLink
            to="/library"
            onClick={onCloseMobile}
            className={({ isActive }) =>
              `flex items-center gap-2.5 text-sm font-bold transition ${
                isActive ? 'text-white' : 'text-[#B3B3B3] hover:text-white'
              }`
            }
          >
            <Library className="w-5 h-5" />
            <span>Your Library</span>
          </NavLink>
          <button
            type="button"
            onClick={() => {
              onCloseMobile?.();
              onOpenCreatePlaylist();
            }}
            title="Create playlist"
            aria-label="Create playlist"
            className="p-1.5 rounded-full text-[#B3B3B3] hover:text-white hover:bg-white/10 transition"
          >
            <PlusSquare className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-1 mb-3">
          <button
            type="button"
            onClick={() => {
              onCloseMobile?.();
              onOpenCreatePlaylist();
            }}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-semibold text-[#B3B3B3] hover:text-white hover:bg-white/5 transition"
          >
            <div className="w-7 h-7 rounded bg-white/10 flex items-center justify-center">
              <PlusSquare className="w-4 h-4 text-white" />
            </div>
            <span>Create Playlist</span>
          </button>

          <NavLink to="/liked" className={navClass} onClick={onCloseMobile}>
            <div className="w-7 h-7 rounded bg-gradient-to-br from-indigo-600 to-emerald-400 flex items-center justify-center shrink-0">
              <Heart className="w-3.5 h-3.5 text-white fill-white" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate leading-tight">Liked Songs</p>
              {token && (
                <p className="text-[11px] font-normal text-[#B3B3B3]">
                  {likedSongs.length} songs
                </p>
              )}
            </div>
          </NavLink>

          <NavLink to="/recent" className={navClass} onClick={onCloseMobile}>
            <div className="w-7 h-7 rounded bg-gradient-to-br from-amber-500 to-rose-500 flex items-center justify-center shrink-0">
              <Clock className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="truncate">Recently Played</span>
          </NavLink>

          {user?.role === 'admin' && (
            <NavLink to="/admin" className={navClass} onClick={onCloseMobile}>
              <div className="w-7 h-7 rounded bg-[#1DB954]/20 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4 text-[#1DB954]" />
              </div>
              <span className="truncate text-[#1DB954]">Admin Studio</span>
            </NavLink>
          )}
        </div>

        <div className="border-t border-white/10 pt-2 flex-1 overflow-y-auto space-y-0.5 pr-1">
          <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#727272]">
            Playlists
          </p>
          {token ? (
            userPlaylists.length > 0 ? (
              userPlaylists.map((playlist) => (
                <NavLink
                  key={playlist._id}
                  to={`/playlist/${playlist._id}`}
                  onClick={onCloseMobile}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-2 py-1.5 rounded-md text-sm transition ${
                      isActive
                        ? 'bg-white/10 text-white font-semibold'
                        : 'text-[#B3B3B3] hover:text-white hover:bg-white/5'
                    }`
                  }
                >
                  <img
                    src={resolveMediaUrl(playlist.coverImage)}
                    alt={playlist.name}
                    className="w-8 h-8 rounded object-cover shrink-0 bg-[#282828]"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-[13px]">{playlist.name}</p>
                    <p className="text-[11px] text-[#727272] truncate">
                      {playlist.songs?.length || 0} songs
                    </p>
                  </div>
                </NavLink>
              ))
            ) : (
              <p className="px-2 py-3 text-xs text-[#727272]">
                Create your first playlist to organize your favorite tracks.
              </p>
            )
          ) : (
            <div className="p-3 rounded-lg bg-[#181818] mt-1">
              <p className="text-xs font-semibold text-white mb-1">
                Build your library
              </p>
              <p className="text-[11px] text-[#B3B3B3] mb-3">
                Sign in to save tracks, create playlists, and sync history.
              </p>
              <Link
                to="/login"
                onClick={onCloseMobile}
                className="inline-block px-3.5 py-1.5 rounded-full bg-white text-black text-xs font-bold hover:scale-105 transition"
              >
                Log in
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex w-64 xl:w-72 shrink-0 flex-col h-full">
        {content}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-72 max-w-[82vw] h-full bg-black p-2">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
