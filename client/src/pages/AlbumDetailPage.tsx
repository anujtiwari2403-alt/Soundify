import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Play, Pause, Heart, Clock } from 'lucide-react';
import { Album, Song } from '../types';
import { apiRequest, resolveMediaUrl } from '../services/api';
import { useLibraryStore } from '../store/libraryStore';
import { usePlayerStore } from '../store/playerStore';
import { TrackRow } from '../components/TrackRow';
import { formatDuration } from '../utils/format';

export function AlbumDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { isAlbumSaved, toggleSaveAlbum } = useLibraryStore();
  const { currentSong, isPlaying, playSong, togglePlay } = usePlayerStore();

  const [album, setAlbum] = useState<Album | null>(null);
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await apiRequest<{ album: Album; songs: Song[] }>(`/api/albums/${id}`);
        if (!active) return;
        setAlbum(res.album);
        setSongs(res.songs || []);
      } finally {
        if (active) setLoading(false);
      }
    }
    if (id) load();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return <div className="p-6 text-[#B3B3B3]">Loading album...</div>;
  }

  if (!album) {
    return <div className="p-6 text-white">Album not found.</div>;
  }

  const saved = isAlbumSaved(album._id);
  const isAlbumPlaying = isPlaying && songs.some((s) => s._id === currentSong?._id);
  const totalSec = songs.reduce((sum, s) => sum + (s.duration || 0), 0);

  return (
    <div className="pb-12">
      <div
        className="px-6 pt-8 pb-7 flex flex-col sm:flex-row sm:items-end gap-6"
        style={{
          background: `linear-gradient(180deg, ${album.accentColor || '#1DB954'}66 0%, #121212 100%)`,
        }}
      >
        <img
          src={resolveMediaUrl(album.coverImage)}
          alt={album.title}
          className="w-44 h-44 sm:w-52 sm:h-52 rounded-lg object-cover shadow-2xl shrink-0"
        />
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wider text-white/90 mb-2">
            {album.albumType || 'Album'}
          </p>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white mb-2">
            {album.title}
          </h1>
          {album.description && (
            <p className="text-sm text-white/80 mb-3 max-w-2xl">{album.description}</p>
          )}
          <div className="flex flex-wrap items-center gap-2 text-sm text-white/80">
            <Link
              to={`/artist/${album.artist?._id}`}
              className="font-bold text-white hover:underline"
            >
              {album.artist?.name}
            </Link>
            <span>•</span>
            <span>{album.releaseYear}</span>
            <span>•</span>
            <span>{songs.length} songs</span>
            <span>•</span>
            <span>{formatDuration(totalSec)}</span>
          </div>
        </div>
      </div>

      <div className="px-4 sm:px-6 py-4 flex items-center gap-4">
        {songs.length > 0 && (
          <button
            type="button"
            onClick={() => (isAlbumPlaying ? togglePlay() : playSong(songs[0], songs))}
            className="w-14 h-14 rounded-full bg-[#1DB954] hover:bg-[#1ED760] hover:scale-105 text-black flex items-center justify-center shadow-xl transition"
            aria-label="Play album"
          >
            {isAlbumPlaying ? (
              <Pause className="w-6 h-6 fill-black" />
            ) : (
              <Play className="w-6 h-6 fill-black ml-0.5" />
            )}
          </button>
        )}

        <button
          type="button"
          onClick={() => toggleSaveAlbum(album)}
          className={`px-4 py-2 rounded-full border text-xs font-bold flex items-center gap-2 transition ${
            saved
              ? 'border-[#1DB954] text-[#1DB954]'
              : 'border-white/20 text-white hover:border-white'
          }`}
        >
          <Heart className={`w-4 h-4 ${saved ? 'fill-[#1DB954]' : ''}`} />
          {saved ? 'Saved' : 'Save Album'}
        </button>
      </div>

      <div className="px-4 sm:px-6">
        <div className="hidden md:grid grid-cols-[28px_minmax(180px,2fr)_minmax(120px,1.2fr)_90px_auto] gap-3 px-4 py-2 text-xs uppercase tracking-wider text-[#B3B3B3] border-b border-white/10 mb-2">
          <span className="text-center">#</span>
          <span>Title</span>
          <span>Album</span>
          <span className="text-right">Plays</span>
          <span className="flex justify-end pr-6">
            <Clock className="w-4 h-4" />
          </span>
        </div>
        {songs.map((song, idx) => (
          <TrackRow key={song._id} song={song} index={idx} queue={songs} />
        ))}
      </div>
    </div>
  );
}
