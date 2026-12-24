import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, Pause, Sparkles, Flame } from 'lucide-react';
import { Album, Artist, Playlist, Song } from '../types';
import { apiRequest, resolveMediaUrl } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { useLibraryStore } from '../store/libraryStore';
import { usePlayerStore } from '../store/playerStore';
import { getGreeting } from '../utils/format';
import { MediaCard } from '../components/MediaCard';
import { TrackRow } from '../components/TrackRow';
import { CardSkeletonGrid, TrackRowSkeletonList } from '../components/Skeletons';

export function HomePage() {
  const { user } = useAuthStore();
  const { recentSongs } = useLibraryStore();
  const { currentSong, isPlaying, playSong, togglePlay, accentColor } = usePlayerStore();

  const [loading, setLoading] = useState(true);
  const [trendingSongs, setTrendingSongs] = useState<Song[]>([]);
  const [recommendedSongs, setRecommendedSongs] = useState<Song[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [newReleases, setNewReleases] = useState<Album[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);

  useEffect(() => {
    let active = true;
    async function loadHome() {
      setLoading(true);
      try {
        const [songsRes, recRes, albumsRes, artistsRes, playlistsRes] = await Promise.all([
          apiRequest<{ songs: Song[] }>('/api/songs?trending=true&limit=8'),
          apiRequest<{ songs: Song[] }>('/api/songs/recommendations'),
          apiRequest<{ albums: Album[] }>('/api/albums'),
          apiRequest<{ artists: Artist[] }>('/api/artists'),
          apiRequest<{ playlists: Playlist[] }>('/api/playlists?featured=true'),
        ]);
        if (!active) return;
        setTrendingSongs(songsRes.songs || []);
        setRecommendedSongs(recRes.songs || []);
        const allAlbums = albumsRes.albums || [];
        setAlbums(allAlbums);
        setNewReleases(allAlbums.filter((a) => a.isNewRelease));
        setArtists(artistsRes.artists || []);
        setPlaylists(playlistsRes.playlists || []);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadHome();
    return () => {
      active = false;
    };
  }, [user?._id]);

  const handlePlayAlbum = async (album: Album) => {
    const res = await apiRequest<{ songs: Song[] }>(`/api/albums/${album._id}`);
    if (res.songs?.length > 0) {
      playSong(res.songs[0], res.songs);
    }
  };

  const handlePlayArtist = async (artist: Artist) => {
    const res = await apiRequest<{ songs: Song[] }>(`/api/artists/${artist._id}`);
    if (res.songs?.length > 0) {
      playSong(res.songs[0], res.songs);
    }
  };

  const handlePlayPlaylist = (playlist: Playlist) => {
    if (playlist.songs?.length > 0) {
      playSong(playlist.songs[0], playlist.songs);
    }
  };

  const quickPicks = playlists.slice(0, 6);

  return (
    <div className="relative pb-12">
      {/* Dynamic ambient color header gradient */}
      <div
        className="absolute inset-x-0 top-0 h-80 pointer-events-none transition-colors duration-700 opacity-35"
        style={{
          background: `linear-gradient(180deg, ${accentColor} 0%, rgba(18,18,18,0) 100%)`,
        }}
      />

      <div className="relative px-4 sm:px-6 pt-2 space-y-9">
        {/* Greeting + Quick Access Grid */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              {getGreeting()}
              {user ? `, ${user.name.split(' ')[0]}` : ''}
            </h1>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-16 rounded-md bg-white/10 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {quickPicks.map((pl) => {
                const isPlPlaying =
                  isPlaying && pl.songs?.some((s) => s._id === currentSong?._id);
                return (
                  <Link
                    key={pl._id}
                    to={`/playlist/${pl._id}`}
                    className="group flex items-center gap-3.5 bg-white/[0.07] hover:bg-white/[0.15] rounded-md overflow-hidden pr-3 transition"
                  >
                    <img
                      src={resolveMediaUrl(pl.coverImage)}
                      alt={pl.name}
                      className="w-16 h-16 object-cover shrink-0 bg-[#282828]"
                    />
                    <span className="font-bold text-sm text-white truncate flex-1">
                      {pl.name}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        if (isPlPlaying) togglePlay();
                        else handlePlayPlaylist(pl);
                      }}
                      aria-label={`Play ${pl.name}`}
                      className={`w-10 h-10 rounded-full bg-[#1DB954] text-black flex items-center justify-center shadow-xl transition ${
                        isPlPlaying
                          ? 'opacity-100'
                          : 'opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      {isPlPlaying ? (
                        <Pause className="w-4 h-4 fill-black" />
                      ) : (
                        <Play className="w-4 h-4 fill-black ml-0.5" />
                      )}
                    </button>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Recently Played */}
        {recentSongs.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white">Recently Played</h2>
              <Link
                to="/recent"
                className="text-xs font-bold uppercase tracking-wider text-[#B3B3B3] hover:text-white"
              >
                Show all
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
              {recentSongs.slice(0, 6).map((song) => (
                <MediaCard
                  key={song._id}
                  title={song.title}
                  subtitle={song.artist?.name || 'Artist'}
                  image={song.coverImage}
                  to={`/album/${song.album?._id}`}
                  isPlaying={isPlaying && currentSong?._id === song._id}
                  onPlay={() =>
                    currentSong?._id === song._id
                      ? togglePlay()
                      : playSong(song, recentSongs)
                  }
                />
              ))}
            </div>
          </section>
        )}

        {/* Made For You */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#1DB954]" />
              <h2 className="text-xl font-bold text-white">Made For You</h2>
            </div>
            <Link
              to="/search"
              className="text-xs font-bold uppercase tracking-wider text-[#B3B3B3] hover:text-white"
            >
              Explore
            </Link>
          </div>
          {loading ? (
            <CardSkeletonGrid count={6} />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
              {recommendedSongs.slice(0, 6).map((song) => (
                <MediaCard
                  key={song._id}
                  title={song.title}
                  subtitle={`${song.artist?.name || 'Artist'} • ${song.genre}`}
                  image={song.coverImage}
                  to={`/album/${song.album?._id}`}
                  isPlaying={isPlaying && currentSong?._id === song._id}
                  onPlay={() =>
                    currentSong?._id === song._id
                      ? togglePlay()
                      : playSong(song, recommendedSongs)
                  }
                />
              ))}
            </div>
          )}
        </section>

        {/* Trending Songs */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-amber-400" />
              <h2 className="text-xl font-bold text-white">Trending Songs</h2>
            </div>
            {trendingSongs.length > 0 && (
              <button
                type="button"
                onClick={() => playSong(trendingSongs[0], trendingSongs)}
                className="text-xs font-bold px-4 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition"
              >
                Play All
              </button>
            )}
          </div>
          {loading ? (
            <TrackRowSkeletonList count={5} />
          ) : (
            <div className="bg-[#181818]/60 rounded-lg p-2 border border-white/[0.04]">
              {trendingSongs.slice(0, 6).map((song, idx) => (
                <TrackRow
                  key={song._id}
                  song={song}
                  index={idx}
                  queue={trendingSongs}
                />
              ))}
            </div>
          )}
        </section>

        {/* Featured Playlists */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white">Featured Playlists</h2>
          </div>
          {loading ? (
            <CardSkeletonGrid count={4} />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
              {playlists.map((playlist) => (
                <MediaCard
                  key={playlist._id}
                  title={playlist.name}
                  subtitle={playlist.description || `By ${playlist.owner?.name}`}
                  image={playlist.coverImage}
                  to={`/playlist/${playlist._id}`}
                  isPlaying={
                    isPlaying &&
                    playlist.songs?.some((s) => s._id === currentSong?._id)
                  }
                  onPlay={() => handlePlayPlaylist(playlist)}
                />
              ))}
            </div>
          )}
        </section>

        {/* Popular Albums */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white">Popular Albums</h2>
          </div>
          {loading ? (
            <CardSkeletonGrid count={6} />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
              {albums.slice(0, 6).map((album) => (
                <MediaCard
                  key={album._id}
                  title={album.title}
                  subtitle={`${album.releaseYear} • ${album.artist?.name}`}
                  image={album.coverImage}
                  to={`/album/${album._id}`}
                  isPlaying={isPlaying && currentSong?.album?._id === album._id}
                  onPlay={() => handlePlayAlbum(album)}
                />
              ))}
            </div>
          )}
        </section>

        {/* Recommended Artists */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white">Recommended Artists</h2>
          </div>
          {loading ? (
            <CardSkeletonGrid count={6} />
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
              {artists.map((artist) => (
                <MediaCard
                  key={artist._id}
                  title={artist.name}
                  subtitle={`Artist • ${artist.genres?.join(', ')}`}
                  image={artist.image}
                  to={`/artist/${artist._id}`}
                  rounded
                  isPlaying={isPlaying && currentSong?.artist?._id === artist._id}
                  onPlay={() => handlePlayArtist(artist)}
                />
              ))}
            </div>
          )}
        </section>

        {/* New Releases */}
        {newReleases.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white">New Releases</h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
              {newReleases.map((album) => (
                <MediaCard
                  key={album._id}
                  title={album.title}
                  subtitle={`${album.albumType.toUpperCase()} • ${album.artist?.name}`}
                  image={album.coverImage}
                  to={`/album/${album._id}`}
                  isPlaying={isPlaying && currentSong?.album?._id === album._id}
                  onPlay={() => handlePlayAlbum(album)}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
