import { FormEvent, useEffect, useState } from 'react';
import {
  ShieldCheck,
  Music,
  Users,
  Disc,
  Mic2,
  ListMusic,
  Trash2,
  Upload,
  Plus,
  Play,
  BarChart3,
} from 'lucide-react';
import { AdminStats, Album, Artist, Song, User } from '../types';
import { apiRequest, resolveMediaUrl } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { usePlayerStore } from '../store/playerStore';
import { useToastStore } from '../store/toastStore';
import { formatDuration, formatNumber } from '../utils/format';

type AdminTab = 'overview' | 'songs' | 'artists' | 'albums' | 'users';

export function AdminDashboardPage() {
  const { user } = useAuthStore();
  const { playSong } = usePlayerStore();
  const showToast = useToastStore((s) => s.showToast);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [songs, setSongs] = useState<Song[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  // Add Song form
  const [songTitle, setSongTitle] = useState('');
  const [songArtistId, setSongArtistId] = useState('');
  const [songAlbumId, setSongAlbumId] = useState('');
  const [songGenre, setSongGenre] = useState('Electronic');
  const [songDuration, setSongDuration] = useState('30');
  const [songAudioUrl, setSongAudioUrl] = useState('');
  const [songAudioFile, setSongAudioFile] = useState<File | null>(null);
  const [songCoverFile, setSongCoverFile] = useState<File | null>(null);
  const [songTrending, setSongTrending] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Add Artist form
  const [artistName, setArtistName] = useState('');
  const [artistBio, setArtistBio] = useState('');
  const [artistGenres, setArtistGenres] = useState('Electronic, Synthwave');
  const [artistImageFile, setArtistImageFile] = useState<File | null>(null);

  // Add Album form
  const [albumTitle, setAlbumTitle] = useState('');
  const [albumArtistId, setAlbumArtistId] = useState('');
  const [albumYear, setAlbumYear] = useState('2026');
  const [albumGenre, setAlbumGenre] = useState('Electronic');
  const [albumType, setAlbumType] = useState<'album' | 'ep' | 'single'>('album');
  const [albumCoverFile, setAlbumCoverFile] = useState<File | null>(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [statsRes, songsRes, artistsRes, albumsRes, usersRes] = await Promise.all([
        apiRequest<{ stats: AdminStats }>('/api/admin/stats'),
        apiRequest<{ songs: Song[] }>('/api/songs?limit=100'),
        apiRequest<{ artists: Artist[] }>('/api/artists'),
        apiRequest<{ albums: Album[] }>('/api/albums'),
        apiRequest<{ users: User[] }>('/api/admin/users'),
      ]);
      setStats(statsRes.stats);
      setSongs(songsRes.songs || []);
      setArtists(artistsRes.artists || []);
      setAlbums(albumsRes.albums || []);
      setUsers(usersRes.users || []);
      if (!songArtistId && artistsRes.artists?.length) {
        setSongArtistId(artistsRes.artists[0]._id);
        setAlbumArtistId(artistsRes.artists[0]._id);
      }
      if (!songAlbumId && albumsRes.albums?.length) {
        setSongAlbumId(albumsRes.albums[0]._id);
      }
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') loadAll();
  }, [user?.role]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="p-12 text-center max-w-md mx-auto">
        <ShieldCheck className="w-14 h-14 text-rose-400 mx-auto mb-3" />
        <h1 className="text-2xl font-bold text-white mb-2">Admin Access Required</h1>
        <p className="text-sm text-[#B3B3B3]">
          This studio is restricted to Soundify administrators.
        </p>
      </div>
    );
  }

  const handleCreateSong = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const form = new FormData();
      form.append('title', songTitle.trim());
      form.append('artistId', songArtistId);
      form.append('albumId', songAlbumId);
      form.append('genre', songGenre.trim());
      form.append('duration', songDuration);
      form.append('isTrending', String(songTrending));
      if (songAudioFile) form.append('audio', songAudioFile);
      else if (songAudioUrl.trim()) form.append('audioUrl', songAudioUrl.trim());
      if (songCoverFile) form.append('cover', songCoverFile);

      await apiRequest('/api/admin/songs', { method: 'POST', body: form });
      showToast(`Added song "${songTitle}"`, 'success');
      setSongTitle('');
      setSongAudioUrl('');
      setSongAudioFile(null);
      setSongCoverFile(null);
      await loadAll();
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSong = async (id: string, title: string) => {
    if (!window.confirm(`Delete "${title}"?`)) return;
    await apiRequest(`/api/admin/songs/${id}`, { method: 'DELETE' });
    showToast(`Deleted "${title}"`, 'info');
    await loadAll();
  };

  const handleCreateArtist = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const form = new FormData();
      form.append('name', artistName.trim());
      form.append('bio', artistBio.trim());
      form.append('genres', artistGenres);
      if (artistImageFile) form.append('image', artistImageFile);
      await apiRequest('/api/admin/artists', { method: 'POST', body: form });
      showToast(`Created artist "${artistName}"`, 'success');
      setArtistName('');
      setArtistBio('');
      setArtistImageFile(null);
      await loadAll();
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteArtist = async (id: string, name: string) => {
    if (!window.confirm(`Delete artist "${name}" and their songs/albums?`)) return;
    await apiRequest(`/api/admin/artists/${id}`, { method: 'DELETE' });
    showToast(`Deleted artist "${name}"`, 'info');
    await loadAll();
  };

  const handleCreateAlbum = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const form = new FormData();
      form.append('title', albumTitle.trim());
      form.append('artistId', albumArtistId);
      form.append('releaseYear', albumYear);
      form.append('genre', albumGenre);
      form.append('albumType', albumType);
      if (albumCoverFile) form.append('cover', albumCoverFile);
      await apiRequest('/api/admin/albums', { method: 'POST', body: form });
      showToast(`Created album "${albumTitle}"`, 'success');
      setAlbumTitle('');
      setAlbumCoverFile(null);
      await loadAll();
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteAlbum = async (id: string, title: string) => {
    if (!window.confirm(`Delete album "${title}" and its tracks?`)) return;
    await apiRequest(`/api/admin/albums/${id}`, { method: 'DELETE' });
    showToast(`Deleted album "${title}"`, 'info');
    await loadAll();
  };

  const handleRoleToggle = async (targetUser: User) => {
    const nextRole = targetUser.role === 'admin' ? 'user' : 'admin';
    await apiRequest(`/api/admin/users/${targetUser._id}/role`, {
      method: 'PUT',
      body: JSON.stringify({ role: nextRole }),
    });
    showToast(`Updated ${targetUser.name} to ${nextRole}`, 'success');
    await loadAll();
  };

  return (
    <div className="px-4 sm:px-6 py-4 space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#1DB954] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            Admin Studio
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white mt-1">
            Platform Management
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {(['overview', 'songs', 'artists', 'albums', 'users'] as AdminTab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold capitalize transition ${
                tab === t
                  ? 'bg-[#1DB954] text-black'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {loading && !stats ? (
        <div className="p-8 text-[#B3B3B3]">Loading platform metrics...</div>
      ) : (
        <>
          {/* OVERVIEW */}
          {tab === 'overview' && stats && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                {[
                  { label: 'Total Plays', value: formatNumber(stats.totalPlays), icon: BarChart3 },
                  { label: 'Songs', value: stats.songsCount, icon: Music },
                  { label: 'Artists', value: stats.artistsCount, icon: Mic2 },
                  { label: 'Albums', value: stats.albumsCount, icon: Disc },
                  { label: 'Playlists', value: stats.playlistsCount, icon: ListMusic },
                  { label: 'Users', value: stats.usersCount, icon: Users },
                ].map((card) => (
                  <div
                    key={card.label}
                    className="p-4 rounded-xl bg-[#181818] border border-white/10"
                  >
                    <card.icon className="w-5 h-5 text-[#1DB954] mb-2" />
                    <p className="text-2xl font-extrabold text-white">{card.value}</p>
                    <p className="text-xs text-[#B3B3B3] mt-0.5">{card.label}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="p-5 rounded-xl bg-[#181818] border border-white/10">
                  <h2 className="text-base font-bold text-white mb-4">Catalog by Genre</h2>
                  <div className="space-y-3">
                    {stats.genreBreakdown.map((g) => (
                      <div key={g.genre}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-white font-medium">{g.genre}</span>
                          <span className="text-[#B3B3B3]">{g.count} tracks</span>
                        </div>
                        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full bg-[#1DB954] rounded-full"
                            style={{
                              width: `${Math.min(100, (g.count / Math.max(1, stats.songsCount)) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-5 rounded-xl bg-[#181818] border border-white/10">
                  <h2 className="text-base font-bold text-white mb-4">Recent Registered Users</h2>
                  <div className="space-y-2.5">
                    {stats.recentUsers.map((u) => (
                      <div
                        key={u._id}
                        className="flex items-center justify-between p-2 rounded-lg bg-white/[0.03]"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={resolveMediaUrl(u.avatar || '/uploads/images/default-avatar.svg')}
                            alt={u.name}
                            className="w-8 h-8 rounded-full object-cover"
                          />
                          <div>
                            <p className="text-sm font-semibold text-white">{u.name}</p>
                            <p className="text-xs text-[#B3B3B3]">{u.email}</p>
                          </div>
                        </div>
                        <span
                          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                            u.role === 'admin'
                              ? 'bg-[#1DB954]/20 text-[#1DB954]'
                              : 'bg-white/10 text-[#B3B3B3]'
                          }`}
                        >
                          {u.role}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SONGS MANAGEMENT */}
          {tab === 'songs' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <form
                onSubmit={handleCreateSong}
                className="p-5 rounded-xl bg-[#181818] border border-white/10 space-y-3.5 h-fit"
              >
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Upload className="w-5 h-5 text-[#1DB954]" />
                  Upload / Add Song
                </h2>

                <input
                  type="text"
                  placeholder="Song Title"
                  value={songTitle}
                  onChange={(e) => setSongTitle(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded bg-[#121212] border border-white/10 text-sm text-white"
                />

                <select
                  value={songArtistId}
                  onChange={(e) => setSongArtistId(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded bg-[#121212] border border-white/10 text-sm text-white"
                >
                  {artists.map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.name}
                    </option>
                  ))}
                </select>

                <select
                  value={songAlbumId}
                  onChange={(e) => setSongAlbumId(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded bg-[#121212] border border-white/10 text-sm text-white"
                >
                  {albums.map((al) => (
                    <option key={al._id} value={al._id}>
                      {al.title}
                    </option>
                  ))}
                </select>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Genre"
                    value={songGenre}
                    onChange={(e) => setSongGenre(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded bg-[#121212] border border-white/10 text-sm text-white"
                  />
                  <input
                    type="number"
                    placeholder="Duration (sec)"
                    value={songDuration}
                    onChange={(e) => setSongDuration(e.target.value)}
                    min={1}
                    required
                    className="w-full px-3 py-2 rounded bg-[#121212] border border-white/10 text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs text-[#B3B3B3] mb-1">
                    Upload Audio File (.mp3, .wav, .ogg)
                  </label>
                  <input
                    type="file"
                    accept="audio/*"
                    onChange={(e) => setSongAudioFile(e.target.files?.[0] || null)}
                    className="w-full text-xs text-[#B3B3B3]"
                  />
                </div>

                <input
                  type="text"
                  placeholder="Or paste Audio URL (e.g. /uploads/audio/track-1.wav)"
                  value={songAudioUrl}
                  onChange={(e) => setSongAudioUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-[#121212] border border-white/10 text-sm text-white"
                />

                <div>
                  <label className="block text-xs text-[#B3B3B3] mb-1">
                    Upload Cover Artwork (optional)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setSongCoverFile(e.target.files?.[0] || null)}
                    className="w-full text-xs text-[#B3B3B3]"
                  />
                </div>

                <label className="flex items-center gap-2 text-sm text-white">
                  <input
                    type="checkbox"
                    checked={songTrending}
                    onChange={(e) => setSongTrending(e.target.checked)}
                    className="accent-[#1DB954]"
                  />
                  Mark as Trending
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-full bg-[#1DB954] hover:bg-[#1ED760] text-black font-bold text-sm transition disabled:opacity-50"
                >
                  {submitting ? 'Uploading...' : 'Publish Song'}
                </button>
              </form>

              <div className="lg:col-span-2 p-5 rounded-xl bg-[#181818] border border-white/10">
                <h2 className="text-lg font-bold text-white mb-4">
                  All Catalog Songs ({songs.length})
                </h2>
                <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
                  {songs.map((song) => (
                    <div
                      key={song._id}
                      className="flex items-center justify-between gap-3 p-2.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.07]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={resolveMediaUrl(song.coverImage)}
                          alt={song.title}
                          className="w-10 h-10 rounded object-cover"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate">
                            {song.title}
                          </p>
                          <p className="text-xs text-[#B3B3B3] truncate">
                            {song.artist?.name} • {song.genre} • {formatDuration(song.duration)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => playSong(song, songs)}
                          className="p-2 rounded-full bg-white/10 hover:bg-[#1DB954] hover:text-black text-white transition"
                          title="Preview track"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteSong(song._id, song.title)}
                          className="p-2 rounded-full text-rose-400 hover:bg-rose-500/20 transition"
                          title="Delete song"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ARTISTS MANAGEMENT */}
          {tab === 'artists' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <form
                onSubmit={handleCreateArtist}
                className="p-5 rounded-xl bg-[#181818] border border-white/10 space-y-3.5 h-fit"
              >
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Plus className="w-5 h-5 text-[#1DB954]" />
                  Add Artist
                </h2>
                <input
                  type="text"
                  placeholder="Artist Name"
                  value={artistName}
                  onChange={(e) => setArtistName(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded bg-[#121212] border border-white/10 text-sm text-white"
                />
                <input
                  type="text"
                  placeholder="Genres (comma-separated)"
                  value={artistGenres}
                  onChange={(e) => setArtistGenres(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-[#121212] border border-white/10 text-sm text-white"
                />
                <textarea
                  placeholder="Artist Bio"
                  value={artistBio}
                  onChange={(e) => setArtistBio(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 rounded bg-[#121212] border border-white/10 text-sm text-white resize-none"
                />
                <div>
                  <label className="block text-xs text-[#B3B3B3] mb-1">Artist Image</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setArtistImageFile(e.target.files?.[0] || null)}
                    className="w-full text-xs text-[#B3B3B3]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-full bg-[#1DB954] text-black font-bold text-sm"
                >
                  Create Artist
                </button>
              </form>

              <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 h-fit">
                {artists.map((artist) => (
                  <div
                    key={artist._id}
                    className="flex items-center justify-between gap-3 p-4 rounded-xl bg-[#181818] border border-white/10"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={resolveMediaUrl(artist.image)}
                        alt={artist.name}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                      <div className="min-w-0">
                        <p className="font-bold text-white truncate">{artist.name}</p>
                        <p className="text-xs text-[#B3B3B3] truncate">
                          {artist.genres?.join(', ')}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteArtist(artist._id, artist.name)}
                      className="p-2 rounded-full text-rose-400 hover:bg-rose-500/20"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ALBUMS MANAGEMENT */}
          {tab === 'albums' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <form
                onSubmit={handleCreateAlbum}
                className="p-5 rounded-xl bg-[#181818] border border-white/10 space-y-3.5 h-fit"
              >
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Plus className="w-5 h-5 text-[#1DB954]" />
                  Add Album
                </h2>
                <input
                  type="text"
                  placeholder="Album Title"
                  value={albumTitle}
                  onChange={(e) => setAlbumTitle(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded bg-[#121212] border border-white/10 text-sm text-white"
                />
                <select
                  value={albumArtistId}
                  onChange={(e) => setAlbumArtistId(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded bg-[#121212] border border-white/10 text-sm text-white"
                >
                  {artists.map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.name}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    placeholder="Year"
                    value={albumYear}
                    onChange={(e) => setAlbumYear(e.target.value)}
                    className="w-full px-3 py-2 rounded bg-[#121212] border border-white/10 text-sm text-white"
                  />
                  <select
                    value={albumType}
                    onChange={(e) =>
                      setAlbumType(e.target.value as 'album' | 'ep' | 'single')
                    }
                    className="w-full px-3 py-2 rounded bg-[#121212] border border-white/10 text-sm text-white"
                  >
                    <option value="album">Album</option>
                    <option value="ep">EP</option>
                    <option value="single">Single</option>
                  </select>
                </div>
                <input
                  type="text"
                  placeholder="Genre"
                  value={albumGenre}
                  onChange={(e) => setAlbumGenre(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-[#121212] border border-white/10 text-sm text-white"
                />
                <div>
                  <label className="block text-xs text-[#B3B3B3] mb-1">Album Cover</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setAlbumCoverFile(e.target.files?.[0] || null)}
                    className="w-full text-xs text-[#B3B3B3]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 rounded-full bg-[#1DB954] text-black font-bold text-sm"
                >
                  Create Album
                </button>
              </form>

              <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 h-fit">
                {albums.map((album) => (
                  <div
                    key={album._id}
                    className="flex items-center justify-between gap-3 p-4 rounded-xl bg-[#181818] border border-white/10"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={resolveMediaUrl(album.coverImage)}
                        alt={album.title}
                        className="w-12 h-12 rounded object-cover"
                      />
                      <div className="min-w-0">
                        <p className="font-bold text-white truncate">{album.title}</p>
                        <p className="text-xs text-[#B3B3B3] truncate">
                          {album.artist?.name} • {album.releaseYear}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteAlbum(album._id, album.title)}
                      className="p-2 rounded-full text-rose-400 hover:bg-rose-500/20"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* USERS MANAGEMENT */}
          {tab === 'users' && (
            <div className="p-5 rounded-xl bg-[#181818] border border-white/10 overflow-x-auto">
              <h2 className="text-lg font-bold text-white mb-4">
                Registered Users ({users.length})
              </h2>
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-xs uppercase text-[#B3B3B3]">
                    <th className="pb-3">User</th>
                    <th className="pb-3">Email</th>
                    <th className="pb-3">Role</th>
                    <th className="pb-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {users.map((u) => (
                    <tr key={u._id}>
                      <td className="py-3 font-medium text-white">{u.name}</td>
                      <td className="py-3 text-[#B3B3B3]">{u.email}</td>
                      <td className="py-3">
                        <span
                          className={`text-xs font-bold px-2.5 py-0.5 rounded-full uppercase ${
                            u.role === 'admin'
                              ? 'bg-[#1DB954]/20 text-[#1DB954]'
                              : 'bg-white/10 text-[#B3B3B3]'
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        {u._id !== user._id && (
                          <button
                            type="button"
                            onClick={() => handleRoleToggle(u)}
                            className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold text-white"
                          >
                            Make {u.role === 'admin' ? 'User' : 'Admin'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
