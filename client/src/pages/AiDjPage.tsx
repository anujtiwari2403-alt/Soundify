import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Play, Pause, BookmarkPlus, Wand2, AlertCircle } from 'lucide-react';
import { AiCuration } from '../types';
import { apiRequest } from '../services/api';
import { usePlayerStore } from '../store/playerStore';
import { useAuthStore } from '../store/authStore';
import { useLibraryStore } from '../store/libraryStore';
import { useToastStore } from '../store/toastStore';
import { TrackRow } from '../components/TrackRow';
import { TrackRowSkeletonList } from '../components/Skeletons';

const PRESET_VIBES = [
  'Late night coding in neon rain',
  'High-energy midnight synthwave drive',
  'Calm Sunday morning coffee & lo-fi',
  'Deep focus ambient space study',
  'Tokyo jazz-hop evening stroll',
];

export function AiDjPage() {
  const navigate = useNavigate();
  const { token } = useAuthStore();
  const { createPlaylist } = useLibraryStore();
  const { currentSong, isPlaying, playSong, togglePlay } = usePlayerStore();
  const showToast = useToastStore((s) => s.showToast);

  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [curation, setCuration] = useState<AiCuration | null>(null);

  const runCurate = async (vibeText: string) => {
    const clean = vibeText.trim();
    if (clean.length < 2) return;
    setPrompt(clean);
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ success: boolean; curation: AiCuration }>('/api/ai/curate', {
        method: 'POST',
        body: JSON.stringify({ prompt: clean }),
      });
      setCuration(res.curation);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    runCurate(prompt);
  };

  const handleSaveAsPlaylist = async () => {
    if (!curation) return;
    if (!token) {
      showToast('Log in to save AI mixes to Your Library.', 'info');
      navigate('/login');
      return;
    }
    setSaving(true);
    try {
      const pl = await createPlaylist({
        name: curation.title,
        description: `${curation.description} — Curated by Soundify AI DJ`,
        isPublic: true,
        songs: curation.songs.map((s) => s._id),
      });
      navigate(`/playlist/${pl._id}`);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const isMixPlaying =
    Boolean(curation) &&
    isPlaying &&
    curation!.songs.some((s) => s._id === currentSong?._id);

  return (
    <div className="px-4 sm:px-6 py-4 space-y-8 pb-12">
      {/* Hero Banner */}
      <div className="rounded-2xl p-6 sm:p-8 bg-gradient-to-br from-[#1DB954]/25 via-[#1a2e22] to-[#181818] border border-white/10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1DB954]/20 text-[#1DB954] text-xs font-bold mb-3">
          <Sparkles className="w-3.5 h-3.5" />
          Powered by Google Gemini
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white mb-2">
          Soundify AI DJ
        </h1>
        <p className="text-sm text-[#B3B3B3] max-w-2xl mb-6">
          Describe any mood, scene, tempo, or activity. Soundify AI analyzes our catalog and builds a custom playable mix on demand.
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 max-w-2xl">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g., Moody synthwave for a rainy midnight highway drive..."
            className="flex-1 px-4 py-3 rounded-full bg-black/50 border border-white/15 text-sm text-white placeholder-[#727272] focus:outline-none focus:border-[#1DB954]"
          />
          <button
            type="submit"
            disabled={loading || prompt.trim().length < 2}
            className="px-6 py-3 rounded-full bg-[#1DB954] hover:bg-[#1ED760] text-black font-extrabold text-sm flex items-center justify-center gap-2 transition disabled:opacity-50 shrink-0"
          >
            <Wand2 className="w-4 h-4" />
            {loading ? 'Curating...' : 'Generate Mix'}
          </button>
        </form>

        <div className="flex flex-wrap gap-2 mt-4">
          {PRESET_VIBES.map((vibe) => (
            <button
              key={vibe}
              type="button"
              disabled={loading}
              onClick={() => runCurate(vibe)}
              className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition disabled:opacity-50"
            >
              {vibe}
            </button>
          ))}
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-between gap-4 text-sm text-rose-200">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => runCurate(prompt)}
            className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold text-white"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="space-y-4">
          <div className="h-24 rounded-xl bg-[#181818] animate-pulse" />
          <TrackRowSkeletonList count={5} />
        </div>
      )}

      {/* Curated Mix Results */}
      {!loading && curation && (
        <div className="space-y-5">
          <div className="p-5 rounded-xl bg-[#181818] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#1DB954]">
                AI Curated Mix • {curation.songs.length} tracks
              </p>
              <h2 className="text-2xl font-extrabold text-white">{curation.title}</h2>
              <p className="text-sm text-[#B3B3B3]">{curation.djNote}</p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {curation.songs.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    isMixPlaying
                      ? togglePlay()
                      : playSong(curation.songs[0], curation.songs)
                  }
                  className="px-5 py-2.5 rounded-full bg-[#1DB954] hover:bg-[#1ED760] text-black font-bold text-sm flex items-center gap-2 transition"
                >
                  {isMixPlaying ? (
                    <>
                      <Pause className="w-4 h-4 fill-black" /> Pause
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-black" /> Play Mix
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                disabled={saving}
                onClick={handleSaveAsPlaylist}
                className="px-4 py-2.5 rounded-full border border-white/25 hover:border-white text-white text-xs font-bold flex items-center gap-2 transition disabled:opacity-50"
              >
                <BookmarkPlus className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save Playlist'}
              </button>
            </div>
          </div>

          <div className="bg-[#181818]/60 rounded-xl p-2 border border-white/[0.05] space-y-1">
            {curation.songs.map((song, idx) => (
              <div key={song._id}>
                <TrackRow song={song} index={idx} queue={curation.songs} />
                {curation.reasons?.[song._id] && (
                  <p className="text-[11px] text-[#1DB954]/90 pl-14 pb-1.5 -mt-1">
                    AI note: {curation.reasons[song._id]}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
