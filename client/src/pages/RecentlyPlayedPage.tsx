import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Play } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useLibraryStore } from '../store/libraryStore';
import { usePlayerStore } from '../store/playerStore';
import { TrackRow } from '../components/TrackRow';
import { MediaCard } from '../components/MediaCard';
import { apiRequest } from '../services/api';
import { Song } from '../types';

export function RecentlyPlayedPage() {
  const { token } = useAuthStore();
  const { recentSongs, recentAlbums, fetchHistory } = useLibraryStore();
  const { playSong, isPlaying, currentSong } = usePlayerStore();

  useEffect(() => {
    if (token) fetchHistory();
  }, [token]);

  if (!token) {
    return (
      <div className="px-6 py-20 text-center max-w-md mx-auto">
        <Clock className="w-14 h-14 text-[#1DB954] mx-auto mb-4" />
        <h1 className="text-2xl font-extrabold text-white mb-2">Recently Played</h1>
        <p className="text-sm text-[#B3B3B3] mb-6">
          Sign in to track your listening history across tracks and albums.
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

  const handlePlayAlbum = async (albumId: string) => {
    const res = await apiRequest<{ songs: Song[] }>(`/api/albums/${albumId}`);
    if (res.songs?.length) playSong(res.songs[0], res.songs);
  };

  return (
    <div className="px-4 sm:px-6 py-4 space-y-8 pb-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Recently Played</h1>
          <p className="text-sm text-[#B3B3B3] mt-1">
            Your latest listening sessions across tracks and albums
          </p>
        </div>
        {recentSongs.length > 0 && (
          <button
            type="button"
            onClick={() => playSong(recentSongs[0], recentSongs)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1DB954] hover:bg-[#1ED760] text-black font-bold text-sm transition"
          >
            <Play className="w-4 h-4 fill-black" />
            Play History
          </button>
        )}
      </div>

      {recentAlbums.length > 0 && (
        <section>
          <h2 className="text-xl font-bold text-white mb-4">Recently Played Albums</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
            {recentAlbums.map((album) => (
              <MediaCard
                key={album._id}
                title={album.title}
                subtitle={`${album.releaseYear} • ${album.artist?.name}`}
                image={album.coverImage}
                to={`/album/${album._id}`}
                isPlaying={isPlaying && currentSong?.album?._id === album._id}
                onPlay={() => handlePlayAlbum(album._id)}
              />
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="text-xl font-bold text-white mb-3">Recently Played Songs</h2>
        {recentSongs.length > 0 ? (
          <div className="bg-[#181818]/60 rounded-lg p-2">
            {recentSongs.map((song, idx) => (
              <TrackRow key={`${song._id}-${idx}`} song={song} index={idx} queue={recentSongs} />
            ))}
          </div>
        ) : (
          <div className="py-12 text-center bg-[#181818] rounded-lg">
            <p className="text-white font-semibold mb-1">No listening history yet</p>
            <p className="text-sm text-[#B3B3B3]">
              Start playing any track to see your history here.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
