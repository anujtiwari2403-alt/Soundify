import { Link } from 'react-router-dom';
import { Heart, Play, Pause, Clock } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useLibraryStore } from '../store/libraryStore';
import { usePlayerStore } from '../store/playerStore';
import { TrackRow } from '../components/TrackRow';

export function LikedSongsPage() {
  const { user, token } = useAuthStore();
  const { likedSongs } = useLibraryStore();
  const { currentSong, isPlaying, playSong, togglePlay } = usePlayerStore();

  if (!token) {
    return (
      <div className="px-6 py-20 text-center max-w-md mx-auto">
        <Heart className="w-14 h-14 text-[#1DB954] mx-auto mb-4" />
        <h1 className="text-2xl font-extrabold text-white mb-2">Liked Songs</h1>
        <p className="text-sm text-[#B3B3B3] mb-6">
          Log in to save tracks and build your personal Liked Songs collection.
        </p>
        <Link
          to="/login"
          className="inline-block px-7 py-3 rounded-full bg-[#1DB954] text-black font-bold text-sm"
        >
          Log in
        </Link>
      </div>
    );
  }

  const isCollectionPlaying =
    isPlaying && likedSongs.some((s) => s._id === currentSong?._id);

  return (
    <div className="pb-12">
      <div className="px-6 pt-8 pb-7 bg-gradient-to-b from-indigo-700/80 via-indigo-900/40 to-[#121212] flex flex-col sm:flex-row sm:items-end gap-6">
        <div className="w-44 h-44 rounded-lg shadow-2xl bg-gradient-to-br from-indigo-500 via-purple-600 to-emerald-400 flex items-center justify-center shrink-0">
          <Heart className="w-20 h-20 text-white fill-white" />
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-white/90 mb-2">
            Playlist
          </p>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-white mb-3">
            Liked Songs
          </h1>
          <p className="text-sm text-white/80">
            <span className="font-semibold text-white">{user?.name}</span> •{' '}
            {likedSongs.length} {likedSongs.length === 1 ? 'song' : 'songs'}
          </p>
        </div>
      </div>

      <div className="px-4 sm:px-6 pt-4 space-y-4">
        {likedSongs.length > 0 && (
          <button
            type="button"
            onClick={() =>
              isCollectionPlaying
                ? togglePlay()
                : playSong(likedSongs[0], likedSongs)
            }
            className="w-14 h-14 rounded-full bg-[#1DB954] hover:bg-[#1ED760] hover:scale-105 text-black flex items-center justify-center shadow-xl transition"
            aria-label="Play Liked Songs"
          >
            {isCollectionPlaying ? (
              <Pause className="w-6 h-6 fill-black" />
            ) : (
              <Play className="w-6 h-6 fill-black ml-0.5" />
            )}
          </button>
        )}

        {likedSongs.length > 0 ? (
          <div>
            <div className="hidden md:grid grid-cols-[28px_minmax(180px,2fr)_minmax(120px,1.2fr)_90px_auto] gap-3 px-4 py-2 text-xs uppercase tracking-wider text-[#B3B3B3] border-b border-white/10 mb-2">
              <span className="text-center">#</span>
              <span>Title</span>
              <span>Album</span>
              <span className="text-right">Plays</span>
              <span className="flex justify-end pr-6">
                <Clock className="w-4 h-4" />
              </span>
            </div>
            {likedSongs.map((song, idx) => (
              <TrackRow key={song._id} song={song} index={idx} queue={likedSongs} />
            ))}
          </div>
        ) : (
          <div className="py-16 text-center">
            <p className="text-lg font-bold text-white mb-1">
              Songs you like will appear here
            </p>
            <p className="text-sm text-[#B3B3B3] mb-5">
              Tap the heart icon on any track while exploring Soundify.
            </p>
            <Link
              to="/search"
              className="inline-block px-6 py-2.5 rounded-full bg-white text-black text-sm font-bold"
            >
              Find songs
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
