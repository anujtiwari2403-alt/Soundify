import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, Disc3, ListMusic, Play, Trash2, Heart, Sparkles } from 'lucide-react';
import { usePlayerStore } from '../store/playerStore';
import { useLibraryStore } from '../store/libraryStore';
import { formatDuration, formatNumber } from '../utils/format';
import { apiRequest, resolveMediaUrl } from '../services/api';
import { AiSongInsights } from '../types';

export function RightSidebar() {
  const {
    currentSong,
    queue,
    currentIndex,
    isPlaying,
    showRightSidebar,
    rightTab,
    setRightSidebar,
    playSong,
    addToQueue,
    removeFromQueue,
    clearUpcomingQueue,
  } = usePlayerStore();
  const { isSongLiked, toggleLikeSong } = useLibraryStore();

  const [insights, setInsights] = useState<AiSongInsights | null>(null);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [insightsError, setInsightsError] = useState('');

  useEffect(() => {
    setInsights(null);
    setInsightsError('');
  }, [currentSong?._id]);

  const fetchTrackInsights = async () => {
    if (!currentSong) return;
    setInsightsLoading(true);
    setInsightsError('');
    try {
      const res = await apiRequest<{ insights: AiSongInsights }>('/api/ai/insights', {
        method: 'POST',
        body: JSON.stringify({ songId: currentSong._id }),
      });
      setInsights(res.insights);
    } catch (err) {
      setInsightsError((err as Error).message);
    } finally {
      setInsightsLoading(false);
    }
  };

  if (!showRightSidebar) return null;

  const upcomingSongs = queue
    .map((song, idx) => ({ song, idx }))
    .filter(({ idx }) => idx > currentIndex);

  return (
    <aside className="hidden xl:flex w-80 shrink-0 flex-col bg-[#121212] rounded-lg overflow-hidden h-full border border-white/[0.04]">
      {/* Header & Tabs */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRightSidebar(true, 'now-playing')}
            className={`px-3 py-1 rounded-full text-xs font-bold transition ${
              rightTab === 'now-playing'
                ? 'bg-white text-black'
                : 'text-[#B3B3B3] hover:text-white bg-white/5'
            }`}
          >
            Now Playing
          </button>
          <button
            type="button"
            onClick={() => setRightSidebar(true, 'queue')}
            className={`px-3 py-1 rounded-full text-xs font-bold transition ${
              rightTab === 'queue'
                ? 'bg-white text-black'
                : 'text-[#B3B3B3] hover:text-white bg-white/5'
            }`}
          >
            Queue ({upcomingSongs.length})
          </button>
        </div>
        <button
          type="button"
          onClick={() => setRightSidebar(false)}
          aria-label="Close panel"
          className="p-1 rounded-full text-[#B3B3B3] hover:text-white hover:bg-white/10"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {rightTab === 'now-playing' ? (
          currentSong ? (
            <div className="space-y-5">
              {/* Album Art with dynamic ambient glow */}
              <div className="relative group">
                <div
                  className="absolute -inset-2 rounded-2xl opacity-30 blur-xl transition-colors duration-700"
                  style={{ backgroundColor: currentSong.accentColor || '#1DB954' }}
                />
                <img
                  src={resolveMediaUrl(currentSong.coverImage)}
                  alt={currentSong.title}
                  className="relative w-full aspect-square rounded-lg object-cover shadow-2xl bg-[#282828]"
                />
              </div>

              {/* Song Info */}
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-lg font-extrabold text-white truncate">
                    {currentSong.title}
                  </h3>
                  <Link
                    to={`/artist/${currentSong.artist?._id}`}
                    className="text-sm text-[#B3B3B3] hover:text-white hover:underline block truncate"
                  >
                    {currentSong.artist?.name}
                  </Link>
                </div>
                <button
                  type="button"
                  onClick={() => toggleLikeSong(currentSong)}
                  className={`p-1.5 rounded-full transition ${
                    isSongLiked(currentSong._id)
                      ? 'text-[#1DB954]'
                      : 'text-[#B3B3B3] hover:text-white'
                  }`}
                >
                  <Heart
                    className={`w-5 h-5 ${
                      isSongLiked(currentSong._id) ? 'fill-[#1DB954]' : ''
                    }`}
                  />
                </button>
              </div>

              {/* Album Card */}
              {currentSong.album && (
                <Link
                  to={`/album/${currentSong.album._id}`}
                  className="block p-3.5 rounded-lg bg-[#181818] hover:bg-[#242424] transition"
                >
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#B3B3B3] mb-1">
                    From the album
                  </p>
                  <p className="text-sm font-bold text-white truncate">
                    {currentSong.album.title}
                  </p>
                  <p className="text-xs text-[#B3B3B3] mt-0.5">
                    {currentSong.genre} • {currentSong.releaseYear || 2026}
                  </p>
                </Link>
              )}

              {/* About Artist */}
              {currentSong.artist && (
                <div className="rounded-lg bg-[#181818] overflow-hidden">
                  <div className="relative h-36">
                    <img
                      src={resolveMediaUrl(currentSong.artist.image)}
                      alt={currentSong.artist.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#181818] via-black/30 to-transparent" />
                    <span className="absolute top-3 left-3 text-[11px] font-bold px-2.5 py-1 rounded-full bg-black/60 text-white">
                      About the artist
                    </span>
                  </div>
                  <div className="p-3.5">
                    <Link
                      to={`/artist/${currentSong.artist._id}`}
                      className="text-base font-bold text-white hover:underline block"
                    >
                      {currentSong.artist.name}
                    </Link>
                    <p className="text-xs text-[#B3B3B3] mt-1">
                      {formatNumber(currentSong.plays)} plays on Soundify
                    </p>
                  </div>
                </div>
              )}

              {/* Gemini AI Track Insights */}
              <div className="p-3.5 rounded-lg bg-[#181818] border border-white/5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#1DB954]" />
                    AI Track Insights
                  </span>
                  <button
                    type="button"
                    disabled={insightsLoading}
                    onClick={fetchTrackInsights}
                    className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#1DB954]/15 hover:bg-[#1DB954]/30 text-[#1DB954] transition disabled:opacity-50"
                  >
                    {insightsLoading ? 'Analyzing...' : insights ? 'Refresh' : 'Analyze'}
                  </button>
                </div>

                {insightsError && (
                  <p className="text-xs text-rose-400">{insightsError}</p>
                )}

                {insights && insights.songId === currentSong._id ? (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white/10 text-white">
                        {insights.vibeTag}
                      </span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#1DB954]/15 text-[#1DB954]">
                        {insights.bestMoment}
                      </span>
                    </div>
                    <p className="text-xs text-[#B3B3B3] leading-relaxed">
                      {insights.sonicSummary}
                    </p>
                    {insights.recommendedSongs?.length > 0 && (
                      <div className="pt-1 border-t border-white/10 space-y-1.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#727272]">
                          AI Recommended Next
                        </p>
                        {insights.recommendedSongs.map((rec) => (
                          <div
                            key={rec._id}
                            className="flex items-center justify-between gap-2 p-1 rounded hover:bg-white/5"
                          >
                            <button
                              type="button"
                              onClick={() => playSong(rec)}
                              className="flex items-center gap-2 min-w-0 text-left flex-1"
                            >
                              <img
                                src={resolveMediaUrl(rec.coverImage)}
                                alt={rec.title}
                                className="w-8 h-8 rounded object-cover shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-medium text-white truncate">
                                  {rec.title}
                                </p>
                                <p className="text-[11px] text-[#B3B3B3] truncate">
                                  {rec.artist?.name}
                                </p>
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() => addToQueue(rec)}
                              className="text-[11px] font-semibold text-[#B3B3B3] hover:text-white px-2 py-0.5 rounded bg-white/5"
                            >
                              + Queue
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  !insightsLoading &&
                  !insightsError && (
                    <p className="text-xs text-[#727272]">
                      Tap Analyze for Gemini vibe tags and similar track picks.
                    </p>
                  )
                )}
              </div>

              {/* Up Next Preview */}
              {upcomingSongs.length > 0 && (
                <div className="p-3.5 rounded-lg bg-[#181818]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-white">Next in queue</span>
                    <button
                      type="button"
                      onClick={() => setRightSidebar(true, 'queue')}
                      className="text-xs font-semibold text-[#B3B3B3] hover:text-white"
                    >
                      Open queue
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => playSong(upcomingSongs[0].song, queue)}
                    className="w-full flex items-center gap-2.5 text-left hover:bg-white/5 p-1.5 rounded-md transition"
                  >
                    <img
                      src={resolveMediaUrl(upcomingSongs[0].song.coverImage)}
                      alt={upcomingSongs[0].song.title}
                      className="w-10 h-10 rounded object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-white truncate">
                        {upcomingSongs[0].song.title}
                      </p>
                      <p className="text-xs text-[#B3B3B3] truncate">
                        {upcomingSongs[0].song.artist?.name}
                      </p>
                    </div>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
              <Disc3 className="w-12 h-12 text-[#727272] mb-3" />
              <p className="text-sm font-bold text-white mb-1">Nothing playing yet</p>
              <p className="text-xs text-[#B3B3B3]">
                Pick any track from Home or Search to start listening.
              </p>
            </div>
          )
        ) : (
          <div className="space-y-4">
            {currentSong && (
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#B3B3B3] mb-2">
                  Now Playing
                </p>
                <div className="flex items-center gap-3 p-2 rounded-md bg-white/10">
                  <img
                    src={resolveMediaUrl(currentSong.coverImage)}
                    alt={currentSong.title}
                    className="w-10 h-10 rounded object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#1DB954] truncate">
                      {currentSong.title}
                    </p>
                    <p className="text-xs text-[#B3B3B3] truncate">
                      {currentSong.artist?.name}
                    </p>
                  </div>
                  {isPlaying && (
                    <div className="flex items-end gap-[2px] h-3.5 pr-1">
                      <span className="w-[3px] bg-[#1DB954] eq-bar-1 rounded-sm" />
                      <span className="w-[3px] bg-[#1DB954] eq-bar-2 rounded-sm" />
                      <span className="w-[3px] bg-[#1DB954] eq-bar-3 rounded-sm" />
                    </div>
                  )}
                </div>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#B3B3B3]">
                  Next Up
                </p>
                {upcomingSongs.length > 0 && (
                  <button
                    type="button"
                    onClick={clearUpcomingQueue}
                    className="text-xs font-semibold text-[#B3B3B3] hover:text-white"
                  >
                    Clear queue
                  </button>
                )}
              </div>

              {upcomingSongs.length > 0 ? (
                <div className="space-y-1">
                  {upcomingSongs.map(({ song, idx }) => (
                    <div
                      key={`${song._id}-${idx}`}
                      className="group flex items-center gap-2.5 p-2 rounded-md hover:bg-white/5 transition"
                    >
                      <button
                        type="button"
                        onClick={() => playSong(song, queue)}
                        className="relative w-10 h-10 rounded overflow-hidden shrink-0"
                      >
                        <img
                          src={resolveMediaUrl(song.coverImage)}
                          alt={song.title}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                          <Play className="w-4 h-4 text-white fill-white" />
                        </div>
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-white truncate">
                          {song.title}
                        </p>
                        <p className="text-xs text-[#B3B3B3] truncate">
                          {song.artist?.name} • {formatDuration(song.duration)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromQueue(idx)}
                        aria-label="Remove from queue"
                        className="p-1 text-[#727272] hover:text-rose-400 opacity-0 group-hover:opacity-100 transition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-10 text-center">
                  <ListMusic className="w-10 h-10 text-[#727272] mx-auto mb-2" />
                  <p className="text-xs text-[#B3B3B3]">
                    Your queue is empty. Add songs via the track menu.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
