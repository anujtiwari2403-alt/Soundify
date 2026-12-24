import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { BadgeCheck, Play, Pause } from 'lucide-react';
import { Album, Artist, Song } from '../types';
import { apiRequest, resolveMediaUrl } from '../services/api';
import { useLibraryStore } from '../store/libraryStore';
import { usePlayerStore } from '../store/playerStore';
import { TrackRow } from '../components/TrackRow';
import { MediaCard } from '../components/MediaCard';
import { formatNumber } from '../utils/format';

export function ArtistDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { isArtistFollowed, toggleFollowArtist } = useLibraryStore();
  const { currentSong, isPlaying, playSong, togglePlay } = usePlayerStore();

  const [artist, setArtist] = useState<Artist | null>(null);
  const [songs, setSongs] = useState<Song[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await apiRequest<{ artist: Artist; songs: Song[]; albums: Album[] }>(
          `/api/artists/${id}`
        );
        if (!active) return;
        setArtist(res.artist);
        setSongs(res.songs || []);
        setAlbums(res.albums || []);
      } finally {
        if (active) setLoading(false);
      }
    }
    if (id) load();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) return <div className="p-6 text-[#B3B3B3]">Loading artist...</div>;
  if (!artist) return <div className="p-6 text-white">Artist not found.</div>;

  const followed = isArtistFollowed(artist._id);
  const isArtistPlaying = isPlaying && songs.some((s) => s._id === currentSong?._id);

  return (
    <div className="pb-12">
      {/* Artist Banner */}
      <div
        className="px-6 pt-12 pb-8 flex flex-col sm:flex-row sm:items-end gap-6"
        style={{
          background: `linear-gradient(180deg, ${artist.accentColor || '#1DB954'}70 0%, #121212 100%)`,
        }}
      >
        <img
          src={resolveMediaUrl(artist.image)}
          alt={artist.name}
          className="w-44 h-44 rounded-full object-cover shadow-2xl border-2 border-white/10 shrink-0"
        />
        <div>
          {artist.verified && (
            <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-400 mb-2">
              <BadgeCheck className="w-4 h-4 fill-sky-400 text-black" />
              <span>Verified Artist</span>
            </div>
          )}
          <h1 className="text-4xl sm:text-6xl font-extrabold text-white mb-2">
            {artist.name}
          </h1>
          <p className="text-sm text-white/80">
            {formatNumber(artist.monthlyListeners)} monthly listeners •{' '}
            {artist.genres?.join(', ')}
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="px-4 sm:px-6 py-4 flex items-center gap-4">
        {songs.length > 0 && (
          <button
            type="button"
            onClick={() => (isArtistPlaying ? togglePlay() : playSong(songs[0], songs))}
            className="w-14 h-14 rounded-full bg-[#1DB954] hover:bg-[#1ED760] hover:scale-105 text-black flex items-center justify-center shadow-xl transition"
            aria-label="Play artist"
          >
            {isArtistPlaying ? (
              <Pause className="w-6 h-6 fill-black" />
            ) : (
              <Play className="w-6 h-6 fill-black ml-0.5" />
            )}
          </button>
        )}

        <button
          type="button"
          onClick={() => toggleFollowArtist(artist)}
          className={`px-5 py-2 rounded-full border text-xs font-bold uppercase tracking-wider transition ${
            followed
              ? 'border-[#1DB954] text-[#1DB954]'
              : 'border-white/30 text-white hover:border-white'
          }`}
        >
          {followed ? 'Following' : 'Follow'}
        </button>
      </div>

      {/* Popular Tracks */}
      <div className="px-4 sm:px-6 space-y-8">
        <section>
          <h2 className="text-xl font-bold text-white mb-3">Popular</h2>
          <div className="bg-[#181818]/60 rounded-lg p-2">
            {songs.map((song, idx) => (
              <TrackRow key={song._id} song={song} index={idx} queue={songs} />
            ))}
          </div>
        </section>

        {albums.length > 0 && (
          <section>
            <h2 className="text-xl font-bold text-white mb-4">Discography</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
              {albums.map((album) => (
                <MediaCard
                  key={album._id}
                  title={album.title}
                  subtitle={`${album.releaseYear} • ${album.albumType.toUpperCase()}`}
                  image={album.coverImage}
                  to={`/album/${album._id}`}
                />
              ))}
            </div>
          </section>
        )}

        {artist.bio && (
          <section className="max-w-2xl p-5 rounded-xl bg-[#181818] border border-white/5">
            <h2 className="text-lg font-bold text-white mb-2">About {artist.name}</h2>
            <p className="text-sm text-[#B3B3B3] leading-relaxed">{artist.bio}</p>
          </section>
        )}
      </div>
    </div>
  );
}
