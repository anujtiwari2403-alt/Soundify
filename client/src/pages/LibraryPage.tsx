import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Library as LibraryIcon, Plus } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useLibraryStore } from '../store/libraryStore';
import { usePlayerStore } from '../store/playerStore';
import { MediaCard } from '../components/MediaCard';
import { apiRequest } from '../services/api';
import { Song } from '../types';

type LibFilter = 'all' | 'playlists' | 'artists' | 'albums';

export function LibraryPage({ onOpenCreatePlaylist }: { onOpenCreatePlaylist: () => void }) {
  const { token } = useAuthStore();
  const { likedSongs, userPlaylists, likedPlaylists, savedAlbums, followedArtists } =
    useLibraryStore();
  const { playSong, isPlaying, currentSong } = usePlayerStore();

  const [filter, setFilter] = useState<LibFilter>('all');

  if (!token) {
    return (
      <div className="px-6 py-20 text-center max-w-md mx-auto">
        <LibraryIcon className="w-14 h-14 text-[#1DB954] mx-auto mb-4" />
        <h1 className="text-2xl font-extrabold text-white mb-2">Your Soundify Library</h1>
        <p className="text-sm text-[#B3B3B3] mb-6">
          Sign in to access your liked songs, custom playlists, saved albums, and followed artists.
        </p>
        <Link
          to="/login"
          className="inline-block px-7 py-3 rounded-full bg-[#1DB954] hover:bg-[#1ED760] text-black font-bold text-sm transition"
        >
          Log in to Soundify
        </Link>
      </div>
    );
  }

  const allPlaylists = [
    ...userPlaylists,
    ...likedPlaylists.filter((lp) => !userPlaylists.some((up) => up._id === lp._id)),
  ];

  const handlePlayAlbum = async (albumId: string) => {
    const res = await apiRequest<{ songs: Song[] }>(`/api/albums/${albumId}`);
    if (res.songs?.length) playSong(res.songs[0], res.songs);
  };

  const handlePlayArtist = async (artistId: string) => {
    const res = await apiRequest<{ songs: Song[] }>(`/api/artists/${artistId}`);
    if (res.songs?.length) playSong(res.songs[0], res.songs);
  };

  return (
    <div className="px-4 sm:px-6 py-4 space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Your Library</h1>
        <button
          type="button"
          onClick={onOpenCreatePlaylist}
          className="flex items-center gap-2 px-4 py-2 rounded-full bg-[#1DB954] hover:bg-[#1ED760] text-black text-sm font-bold transition"
        >
          <Plus className="w-4 h-4" />
          New Playlist
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {(['all', 'playlists', 'artists', 'albums'] as LibFilter[]).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize transition ${
              filter === tab
                ? 'bg-white text-black'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Liked Songs Banner + Grid */}
      {(filter === 'all' || filter === 'playlists') && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          <Link
            to="/liked"
            className="md:col-span-2 xl:col-span-1 rounded-xl p-5 bg-gradient-to-br from-indigo-600 via-purple-700 to-emerald-600 flex flex-col justify-between min-h-[180px] hover:scale-[1.01] transition shadow-xl"
          >
            <div className="text-sm text-white/80 line-clamp-3">
              {likedSongs.length > 0
                ? likedSongs
                    .slice(0, 4)
                    .map((s) => `${s.artist?.name} • ${s.title}`)
                    .join('  •  ')
                : 'Songs you like will appear here.'}
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Heart className="w-5 h-5 fill-white text-white" />
                <h2 className="text-2xl font-extrabold text-white">Liked Songs</h2>
              </div>
              <p className="text-sm text-white/90 font-medium">
                {likedSongs.length} liked {likedSongs.length === 1 ? 'song' : 'songs'}
              </p>
            </div>
          </Link>
        </div>
      )}

      {(filter === 'all' || filter === 'playlists') && allPlaylists.length > 0 && (
        <section>
          <h2 className="text-xl font-bold text-white mb-4">Playlists</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
            {allPlaylists.map((pl) => (
              <MediaCard
                key={pl._id}
                title={pl.name}
                subtitle={`By ${pl.owner?.name || 'You'} • ${pl.songs?.length || 0} songs`}
                image={pl.coverImage}
                to={`/playlist/${pl._id}`}
              />
            ))}
          </div>
        </section>
      )}

      {(filter === 'all' || filter === 'artists') && followedArtists.length > 0 && (
        <section>
          <h2 className="text-xl font-bold text-white mb-4">Followed Artists</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
            {followedArtists.map((artist) => (
              <MediaCard
                key={artist._id}
                title={artist.name}
                subtitle="Artist"
                image={artist.image}
                to={`/artist/${artist._id}`}
                rounded
                isPlaying={isPlaying && currentSong?.artist?._id === artist._id}
                onPlay={() => handlePlayArtist(artist._id)}
              />
            ))}
          </div>
        </section>
      )}

      {(filter === 'all' || filter === 'albums') && savedAlbums.length > 0 && (
        <section>
          <h2 className="text-xl font-bold text-white mb-4">Saved Albums</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
            {savedAlbums.map((album) => (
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
    </div>
  );
}
