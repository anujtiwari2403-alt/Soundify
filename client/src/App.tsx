import { useEffect, useState } from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuthStore } from './store/authStore';
import { useLibraryStore } from './store/libraryStore';
import { usePlayerStore } from './store/playerStore';
import { useToastStore } from './store/toastStore';

import { LeftSidebar } from './components/LeftSidebar';
import { TopBar } from './components/TopBar';
import { RightSidebar } from './components/RightSidebar';
import { BottomPlayer } from './components/BottomPlayer';
import { CreatePlaylistModal } from './components/CreatePlaylistModal';
import { ToastContainer } from './components/ToastContainer';

import { HomePage } from './pages/HomePage';
import { SearchPage } from './pages/SearchPage';
import { LibraryPage } from './pages/LibraryPage';
import { LikedSongsPage } from './pages/LikedSongsPage';
import { RecentlyPlayedPage } from './pages/RecentlyPlayedPage';
import { PlaylistDetailPage } from './pages/PlaylistDetailPage';
import { AlbumDetailPage } from './pages/AlbumDetailPage';
import { ArtistDetailPage } from './pages/ArtistDetailPage';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import { ProfilePage } from './pages/ProfilePage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AiDjPage } from './pages/AiDjPage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { token, initialized } = useAuthStore();
  if (!initialized) return null;
  if (!token) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function AppLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { token } = useAuthStore();
  const showToast = useToastStore((s) => s.showToast);

  const [createPlaylistOpen, setCreatePlaylistOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleOpenCreatePlaylist = () => {
    if (!token) {
      showToast('Please log in to create playlists.', 'info');
      navigate('/login');
      return;
    }
    setCreatePlaylistOpen(true);
  };

  return (
    <div className="h-screen w-screen bg-black text-white flex flex-col overflow-hidden">
      <div className="flex-1 flex gap-2 p-2 min-h-0">
        <LeftSidebar
          onOpenCreatePlaylist={handleOpenCreatePlaylist}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <main className="flex-1 bg-[#121212] rounded-lg overflow-y-auto min-w-0 relative">
          <TopBar onOpenMobileMenu={() => setMobileMenuOpen(true)} />
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
            >
              <Routes location={location}>
                <Route path="/" element={<HomePage />} />
                <Route path="/search" element={<SearchPage />} />
                <Route path="/ai-dj" element={<AiDjPage />} />
                <Route
                  path="/library"
                  element={<LibraryPage onOpenCreatePlaylist={handleOpenCreatePlaylist} />}
                />
                <Route path="/liked" element={<LikedSongsPage />} />
                <Route path="/recent" element={<RecentlyPlayedPage />} />
                <Route path="/playlist/:id" element={<PlaylistDetailPage />} />
                <Route path="/album/:id" element={<AlbumDetailPage />} />
                <Route path="/artist/:id" element={<ArtistDetailPage />} />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <ProfilePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute>
                      <AdminDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </motion.div>
          </AnimatePresence>
        </main>

        <RightSidebar />
      </div>

      <BottomPlayer />
      <CreatePlaylistModal
        open={createPlaylistOpen}
        onClose={() => setCreatePlaylistOpen(false)}
      />
    </div>
  );
}

export function App() {
  const { initAuth, token } = useAuthStore();
  const { fetchLibrary, fetchHistory } = useLibraryStore();

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  useEffect(() => {
    if (token) {
      fetchLibrary();
      fetchHistory();
    }
  }, [token, fetchLibrary, fetchHistory]);

  // Global keyboard shortcuts for playback
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isInput) return;

      const player = usePlayerStore.getState();
      if (e.code === 'Space') {
        e.preventDefault();
        player.togglePlay();
      } else if (e.shiftKey && e.code === 'ArrowRight') {
        e.preventDefault();
        player.next();
      } else if (e.shiftKey && e.code === 'ArrowLeft') {
        e.preventDefault();
        player.prev();
      } else if (e.key.toLowerCase() === 'm') {
        player.toggleMute();
      } else if (e.key.toLowerCase() === 's') {
        player.toggleShuffle();
      } else if (e.key.toLowerCase() === 'r') {
        player.cycleRepeat();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <BrowserRouter>
      <ToastContainer />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/*" element={<AppLayout />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
