import { FormEvent, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Play,
  Pause,
  Heart,
  Pencil,
  Trash2,
  Lock,
  Globe,
  Clock,
  Search,
  Plus,
  X,
} from 'lucide-react';
import { Playlist, Song } from '../types';
import { apiRequest, resolveMediaUrl } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { useLibraryStore } from '../store/libraryStore';
import { usePlayerStore } from '../store/playerStore';
import { useToastStore } from '../store/toastStore';
import { TrackRow } from '../components/TrackRow';
import { formatDuration } from '../utils/format';

export function PlaylistDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const {
    isPlaylistLiked,
    toggleLikePlaylist,
    updatePlaylist,
    deletePlaylist,
    addSongToPlaylist,
    removeSongFromPlaylist,
  } = useLibraryStore();
  const { currentSong, isPlaying, playSong, togglePlay } = usePlayerStore();
  const showToast = useToastStore((s) => s.showToast);

  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Edit modal state
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editPublic, setEditPublic] = useState(true);
  const [editCoverFile, setEditCoverFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  // Quick-add song search
  const [songQuery, setSongQuery] = useState('');
  const [songResults, setSongResults] = useState<Song[]>([]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const res = await apiRequest<{ playlist: Playlist }>(`/api/playlists/${id}`);
        if (!active) return;
        setPlaylist(res.playlist);
        setEditName(res.playlist.name);
        setEditDesc(res.playlist.description || '');
        setEditPublic(res.playlist.isPublic);
      } catch (err) {
        if (active) setError((err as Error).message);
      } finally {
        if (active) setLoading(false);
      }
    }
    if (id) load();
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (!songQuery.trim()) {
      setSongResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      const res = await apiRequest<{ songs: Song[] }>(
        `/api/songs/search?q=${encodeURIComponent(songQuery.trim())}`
      );
      setSongResults(res.songs || []);
    }, 220);
    return () => clearTimeout(timer);
  }, [songQuery]);

  if (loading) {
    return (
      <div className="p-6 space-y-6 animate-pulse">
        <div className="flex items-end gap-6">
          <div className="w-48 h-48 rounded-lg bg-white/10" />
          <div className="space-y-3 flex-1">
            <div className="h-4 w-24 bg-white/10 rounded" />
            <div className="h-10 w-64 bg-white/10 rounded" />
            <div className="h-4 w-48 bg-white/10 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !playlist) {
    return (
      <div className="p-12 text-center">
        <h2 className="text-xl font-bold text-white mb-2">Playlist unavailable</h2>
        <p className="text-sm text-[#B3B3B3]">{error || 'This playlist could not be found.'}</p>
      </div>
    );
  }

  const isOwner = Boolean(
    user && (String(user._id) === String(playlist.owner?._id) || user.role === 'admin')
  );
  const liked = isPlaylistLiked(playlist._id);
  const songs = playlist.songs || [];
  const totalSec = songs.reduce((sum, s) => sum + (s.duration || 0), 0);
  const isPlPlaying = isPlaying && songs.some((s) => s._id === currentSong?._id);

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const form = new FormData();
      form.append('name', editName.trim());
      form.append('description', editDesc.trim());
      form.append('isPublic', String(editPublic));
      if (editCoverFile) form.append('cover', editCoverFile);

      const updated = await updatePlaylist(playlist._id, form);
      setPlaylist(updated);
      setEditOpen(false);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete playlist "${playlist.name}"?`)) return;
    await deletePlaylist(playlist._id);
    navigate('/library');
  };

  const handleAddSong = async (song: Song) => {
    const updated = await addSongToPlaylist(playlist._id, song._id);
    setPlaylist(updated);
  };

  const handleRemoveSong = async (songId: string) => {
    const updated = await removeSongFromPlaylist(playlist._id, songId);
    setPlaylist(updated);
  };

  return (
    <div className="pb-12">
      {/* Header */}
      <div
        className="px-6 pt-8 pb-7 flex flex-col sm:flex-row sm:items-end gap-6"
        style={{
          background: `linear-gradient(180deg, ${playlist.accentColor || '#1DB954'}66 0%, #121212 100%)`,
        }}
      >
        <img
          src={resolveMediaUrl(playlist.coverImage)}
          alt={playlist.name}
          className="w-44 h-44 sm:w-52 sm:h-52 rounded-lg object-cover shadow-2xl bg-[#282828] shrink-0"
        />
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/90 mb-2">
            <span>Playlist</span>
            <span>•</span>
            <span className="inline-flex items-center gap-1">
              {playlist.isPublic ? (
                <>
                  <Globe className="w-3.5 h-3.5" /> Public
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5" /> Private
                </>
              )}
            </span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white mb-2 break-words">
            {playlist.name}
          </h1>
          {playlist.description && (
            <p className="text-sm text-white/80 mb-3 max-w-2xl">{playlist.description}</p>
          )}
          <div className="flex flex-wrap items-center gap-2 text-sm text-white/80">
            <span className="font-bold text-white">{playlist.owner?.name || 'Soundify'}</span>
            <span>•</span>
            <span>{songs.length} songs</span>
            {totalSec > 0 && (
              <>
                <span>•</span>
                <span>{formatDuration(totalSec)} total</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="px-4 sm:px-6 py-4 flex flex-wrap items-center gap-4">
        {songs.length > 0 && (
          <button
            type="button"
            onClick={() => (isPlPlaying ? togglePlay() : playSong(songs[0], songs))}
            className="w-14 h-14 rounded-full bg-[#1DB954] hover:bg-[#1ED760] hover:scale-105 text-black flex items-center justify-center shadow-xl transition"
            aria-label="Play playlist"
          >
            {isPlPlaying ? (
              <Pause className="w-6 h-6 fill-black" />
            ) : (
              <Play className="w-6 h-6 fill-black ml-0.5" />
            )}
          </button>
        )}

        <button
          type="button"
          onClick={() => toggleLikePlaylist(playlist)}
          className={`p-2.5 rounded-full border transition ${
            liked
              ? 'border-[#1DB954] text-[#1DB954]'
              : 'border-white/20 text-[#B3B3B3] hover:text-white hover:border-white'
          }`}
          aria-label="Save playlist"
        >
          <Heart className={`w-5 h-5 ${liked ? 'fill-[#1DB954]' : ''}`} />
        </button>

        {isOwner && (
          <>
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-full border border-white/20 hover:border-white text-xs font-semibold text-white transition"
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit details
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="flex items-center gap-1.5 px-4 py-2 rounded-full border border-rose-500/40 hover:bg-rose-500/20 text-xs font-semibold text-rose-400 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </button>
          </>
        )}
      </div>

      {/* Track List */}
      <div className="px-4 sm:px-6 space-y-6">
        {songs.length > 0 ? (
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
            {songs.map((song, idx) => (
              <TrackRow
                key={song._id}
                song={song}
                index={idx}
                queue={songs}
                onRemoveFromPlaylist={isOwner ? handleRemoveSong : undefined}
              />
            ))}
          </div>
        ) : (
          <div className="py-10 text-center bg-[#181818] rounded-xl">
            <p className="text-white font-semibold mb-1">This playlist is empty</p>
            <p className="text-sm text-[#B3B3B3]">
              Use the search bar below to add tracks to your playlist.
            </p>
          </div>
        )}

        {/* Owner Quick-Add Search */}
        {isOwner && (
          <div className="pt-6 border-t border-white/10">
            <h2 className="text-lg font-bold text-white mb-3">
              Let's find something for your playlist
            </h2>
            <div className="relative max-w-md mb-4">
              <Search className="w-4 h-4 text-[#B3B3B3] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={songQuery}
                onChange={(e) => setSongQuery(e.target.value)}
                placeholder="Search for songs to add..."
                className="w-full pl-10 pr-4 py-2.5 rounded-md bg-[#242424] text-sm text-white placeholder-[#727272] focus:outline-none focus:ring-1 focus:ring-[#1DB954]"
              />
            </div>

            {songResults.length > 0 && (
              <div className="space-y-1.5 max-w-2xl">
                {songResults.slice(0, 6).map((song) => {
                  const alreadyIn = songs.some((s) => s._id === song._id);
                  return (
                    <div
                      key={song._id}
                      className="flex items-center justify-between gap-3 p-2 rounded-md hover:bg-white/5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={resolveMediaUrl(song.coverImage)}
                          alt={song.title}
                          className="w-10 h-10 rounded object-cover"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white truncate">
                            {song.title}
                          </p>
                          <p className="text-xs text-[#B3B3B3] truncate">
                            {song.artist?.name}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={alreadyIn}
                        onClick={() => handleAddSong(song)}
                        className="px-4 py-1.5 rounded-full border border-white/25 hover:border-white text-xs font-bold text-white disabled:opacity-40 flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        {alreadyIn ? 'Added' : 'Add'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl bg-[#282828] border border-white/10 p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-white">Edit Playlist</h2>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="p-1 text-[#B3B3B3] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-[#B3B3B3] mb-1">
                  Name
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded bg-[#181818] border border-white/10 text-white text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-[#B3B3B3] mb-1">
                  Description
                </label>
                <textarea
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 rounded bg-[#181818] border border-white/10 text-white text-sm resize-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase text-[#B3B3B3] mb-1">
                  Cover Image
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setEditCoverFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-[#B3B3B3]"
                />
              </div>
              <label className="flex items-center justify-between p-3 rounded bg-[#181818] border border-white/10">
                <span className="text-sm text-white">Public playlist</span>
                <input
                  type="checkbox"
                  checked={editPublic}
                  onChange={(e) => setEditPublic(e.target.checked)}
                  className="w-4 h-4 accent-[#1DB954]"
                />
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  className="px-4 py-2 rounded-full text-sm font-semibold text-white hover:bg-white/10"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-full text-sm font-bold bg-[#1DB954] text-black"
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
