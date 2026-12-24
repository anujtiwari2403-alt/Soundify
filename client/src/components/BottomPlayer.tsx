import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Volume2,
  Volume1,
  VolumeX,
  ListMusic,
  Heart,
  PanelRight,
  ChevronDown,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { usePlayerStore } from '../store/playerStore';
import { useLibraryStore } from '../store/libraryStore';
import { formatDuration } from '../utils/format';
import { resolveMediaUrl } from '../services/api';

export function BottomPlayer() {
  const {
    currentSong,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    isShuffle,
    repeatMode,
    showRightSidebar,
    rightTab,
    togglePlay,
    seek,
    setVolume,
    toggleMute,
    next,
    prev,
    toggleShuffle,
    cycleRepeat,
    toggleQueuePanel,
    setRightSidebar,
  } = usePlayerStore();

  const { isSongLiked, toggleLikeSong } = useLibraryStore();
  const [mobileExpanded, setMobileExpanded] = useState(false);

  const effectiveDuration = duration || currentSong?.duration || 0;
  const progressPct = effectiveDuration > 0 ? Math.min(100, (currentTime / effectiveDuration) * 100) : 0;
  const liked = currentSong ? isSongLiked(currentSong._id) : false;

  const VolumeIcon = isMuted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  return (
    <>
      <footer className="h-[88px] shrink-0 bg-black border-t border-white/10 px-3 sm:px-5 flex items-center justify-between gap-4 z-40">
        {/* Left: Current Track Info */}
        <div className="flex items-center gap-3 w-full sm:w-[30%] min-w-0">
          {currentSong ? (
            <>
              <button
                type="button"
                onClick={() => setMobileExpanded(true)}
                className="sm:pointer-events-none shrink-0"
              >
                <img
                  src={resolveMediaUrl(currentSong.coverImage)}
                  alt={currentSong.title}
                  className="w-14 h-14 rounded-md object-cover shadow-lg bg-[#282828]"
                />
              </button>
              <div
                onClick={() => setMobileExpanded(true)}
                className="min-w-0 flex-1 sm:cursor-default cursor-pointer"
              >
                <p className="text-sm font-semibold text-white truncate hover:underline">
                  {currentSong.title}
                </p>
                <Link
                  to={`/artist/${currentSong.artist?._id}`}
                  onClick={(e) => e.stopPropagation()}
                  className="text-xs text-[#B3B3B3] hover:text-white hover:underline truncate block"
                >
                  {currentSong.artist?.name || 'Soundify Artist'}
                </Link>
              </div>
              <button
                type="button"
                onClick={() => toggleLikeSong(currentSong)}
                aria-label={liked ? 'Unlike track' : 'Like track'}
                className={`p-1.5 transition shrink-0 ${
                  liked ? 'text-[#1DB954]' : 'text-[#B3B3B3] hover:text-white'
                }`}
              >
                <Heart className={`w-4 h-4 ${liked ? 'fill-[#1DB954]' : ''}`} />
              </button>
              {/* Mobile quick play */}
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="sm:hidden w-9 h-9 rounded-full bg-white text-black flex items-center justify-center shrink-0"
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4 fill-black" />
                ) : (
                  <Play className="w-4 h-4 fill-black ml-0.5" />
                )}
              </button>
            </>
          ) : (
            <div className="flex items-center gap-3 text-[#727272]">
              <div className="w-14 h-14 rounded-md bg-[#181818]" />
              <div>
                <p className="text-xs font-semibold text-[#B3B3B3]">Ready to stream</p>
                <p className="text-[11px]">Select any song to play</p>
              </div>
            </div>
          )}
        </div>

        {/* Center: Playback Controls & Progress */}
        <div className="hidden sm:flex flex-col items-center w-[40%] max-w-xl gap-1.5">
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={toggleShuffle}
              title="Shuffle (S)"
              aria-label="Toggle shuffle"
              className={`transition relative ${
                isShuffle ? 'text-[#1DB954]' : 'text-[#B3B3B3] hover:text-white'
              }`}
            >
              <Shuffle className="w-4 h-4" />
              {isShuffle && (
                <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#1DB954]" />
              )}
            </button>

            <button
              type="button"
              onClick={prev}
              title="Previous (Shift+Left)"
              aria-label="Previous track"
              disabled={!currentSong}
              className="text-[#B3B3B3] hover:text-white transition disabled:opacity-40"
            >
              <SkipBack className="w-5 h-5 fill-current" />
            </button>

            <button
              type="button"
              onClick={togglePlay}
              title="Play/Pause (Space)"
              aria-label={isPlaying ? 'Pause' : 'Play'}
              disabled={!currentSong}
              className="w-9 h-9 rounded-full bg-white hover:scale-105 active:scale-95 text-black flex items-center justify-center transition disabled:opacity-40"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-black" />
              ) : (
                <Play className="w-4 h-4 fill-black ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={next}
              title="Next (Shift+Right)"
              aria-label="Next track"
              disabled={!currentSong}
              className="text-[#B3B3B3] hover:text-white transition disabled:opacity-40"
            >
              <SkipForward className="w-5 h-5 fill-current" />
            </button>

            <button
              type="button"
              onClick={cycleRepeat}
              title="Repeat (R)"
              aria-label="Cycle repeat mode"
              className={`transition relative ${
                repeatMode !== 'off' ? 'text-[#1DB954]' : 'text-[#B3B3B3] hover:text-white'
              }`}
            >
              {repeatMode === 'one' ? (
                <Repeat1 className="w-4 h-4" />
              ) : (
                <Repeat className="w-4 h-4" />
              )}
              {repeatMode !== 'off' && (
                <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#1DB954]" />
              )}
            </button>
          </div>

          <div className="w-full flex items-center gap-2.5">
            <span className="text-[11px] text-[#B3B3B3] tabular-nums w-9 text-right">
              {formatDuration(currentTime)}
            </span>
            <div className="relative flex-1 group h-4 flex items-center">
              <div className="w-full h-1 rounded-full bg-white/20 overflow-hidden">
                <div
                  className="h-full bg-white group-hover:bg-[#1DB954] transition-colors"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={effectiveDuration || 100}
                step={0.5}
                value={currentTime}
                disabled={!currentSong}
                onChange={(e) => seek(Number(e.target.value))}
                aria-label="Seek progress"
                className="absolute inset-0 w-full opacity-0 cursor-pointer"
              />
            </div>
            <span className="text-[11px] text-[#B3B3B3] tabular-nums w-9">
              {formatDuration(effectiveDuration)}
            </span>
          </div>
        </div>

        {/* Right: Queue, Now Playing & Volume */}
        <div className="hidden sm:flex items-center justify-end gap-3 w-[30%]">
          <button
            type="button"
            onClick={() =>
              setRightSidebar(!(showRightSidebar && rightTab === 'now-playing'), 'now-playing')
            }
            title="Now Playing view"
            aria-label="Toggle Now Playing view"
            className={`hidden xl:block p-1.5 transition ${
              showRightSidebar && rightTab === 'now-playing'
                ? 'text-[#1DB954]'
                : 'text-[#B3B3B3] hover:text-white'
            }`}
          >
            <PanelRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={toggleQueuePanel}
            title="Queue"
            aria-label="Toggle Queue panel"
            className={`hidden xl:block p-1.5 transition ${
              showRightSidebar && rightTab === 'queue'
                ? 'text-[#1DB954]'
                : 'text-[#B3B3B3] hover:text-white'
            }`}
          >
            <ListMusic className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2 w-28">
            <button
              type="button"
              onClick={toggleMute}
              title="Mute/Unmute (M)"
              aria-label="Toggle mute"
              className="text-[#B3B3B3] hover:text-white transition"
            >
              <VolumeIcon className="w-4 h-4" />
            </button>
            <div className="relative flex-1 group h-4 flex items-center">
              <div className="w-full h-1 rounded-full bg-white/20 overflow-hidden">
                <div
                  className="h-full bg-white group-hover:bg-[#1DB954] transition-colors"
                  style={{ width: `${(isMuted ? 0 : volume) * 100}%` }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={isMuted ? 0 : volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                aria-label="Volume"
                className="absolute inset-0 w-full opacity-0 cursor-pointer"
              />
            </div>
          </div>
        </div>
      </footer>

      {/* Expandable Full-Screen Mobile Player */}
      <AnimatePresence>
        {mobileExpanded && currentSong && (
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 260 }}
            className="fixed inset-0 z-50 sm:hidden bg-gradient-to-b from-[#282828] to-black p-6 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setMobileExpanded(false)}
                className="p-2 text-white"
                aria-label="Collapse player"
              >
                <ChevronDown className="w-6 h-6" />
              </button>
              <p className="text-xs font-bold uppercase tracking-widest text-[#B3B3B3]">
                Now Playing
              </p>
              <div className="w-10" />
            </div>

            <div className="my-auto space-y-6">
              <img
                src={resolveMediaUrl(currentSong.coverImage)}
                alt={currentSong.title}
                className="w-full max-w-xs mx-auto aspect-square rounded-xl object-cover shadow-2xl"
              />

              <div className="flex items-center justify-between">
                <div className="min-w-0">
                  <h2 className="text-2xl font-extrabold text-white truncate">
                    {currentSong.title}
                  </h2>
                  <p className="text-sm text-[#B3B3B3] truncate">
                    {currentSong.artist?.name}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleLikeSong(currentSong)}
                  className={liked ? 'text-[#1DB954]' : 'text-[#B3B3B3]'}
                >
                  <Heart className={`w-6 h-6 ${liked ? 'fill-[#1DB954]' : ''}`} />
                </button>
              </div>

              <div>
                <input
                  type="range"
                  min={0}
                  max={effectiveDuration || 100}
                  step={0.5}
                  value={currentTime}
                  onChange={(e) => seek(Number(e.target.value))}
                  className="w-full accent-[#1DB954]"
                />
                <div className="flex justify-between text-xs text-[#B3B3B3] tabular-nums mt-1">
                  <span>{formatDuration(currentTime)}</span>
                  <span>{formatDuration(effectiveDuration)}</span>
                </div>
              </div>

              <div className="flex items-center justify-between px-2">
                <button
                  type="button"
                  onClick={toggleShuffle}
                  className={isShuffle ? 'text-[#1DB954]' : 'text-[#B3B3B3]'}
                >
                  <Shuffle className="w-5 h-5" />
                </button>
                <button type="button" onClick={prev} className="text-white">
                  <SkipBack className="w-7 h-7 fill-white" />
                </button>
                <button
                  type="button"
                  onClick={togglePlay}
                  className="w-16 h-16 rounded-full bg-white text-black flex items-center justify-center shadow-xl"
                >
                  {isPlaying ? (
                    <Pause className="w-7 h-7 fill-black" />
                  ) : (
                    <Play className="w-7 h-7 fill-black ml-1" />
                  )}
                </button>
                <button type="button" onClick={next} className="text-white">
                  <SkipForward className="w-7 h-7 fill-white" />
                </button>
                <button
                  type="button"
                  onClick={cycleRepeat}
                  className={repeatMode !== 'off' ? 'text-[#1DB954]' : 'text-[#B3B3B3]'}
                >
                  {repeatMode === 'one' ? (
                    <Repeat1 className="w-5 h-5" />
                  ) : (
                    <Repeat className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
