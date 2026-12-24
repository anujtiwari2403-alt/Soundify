import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ListPlus, Play, Pause, Plus, Trash2, MoreHorizontal } from 'lucide-react';
import { Song } from '../types';
import { usePlayerStore } from '../store/playerStore';
import { useLibraryStore } from '../store/libraryStore';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';
import { formatDuration, formatNumber } from '../utils/format';
import { resolveMediaUrl } from '../services/api';

interface TrackRowProps {
  song: Song;
  index: number;
  queue?: Song[];
  showAlbum?: boolean;
  showPlays?: boolean;
  onRemoveFromPlaylist?: (songId: string) => void;
}

export function TrackRow({
  song,
  index,
  queue,
  showAlbum = true,
  showPlays = true,
  onRemoveFromPlaylist,
}: TrackRowProps) {
  const { currentSong, isPlaying, playSong, togglePlay, addToQueue } = usePlayerStore();
  const { isSongLiked, toggleLikeSong, userPlaylists, addSongToPlaylist } = useLibraryStore();
  const { token } = useAuthStore();
  const { showToast } = useToastStore();

  const [menuOpen, setMenuOpen] = useState(false);

  const isCurrent = currentSong?._id === song._id;
  const isCurrentPlaying = isCurrent && isPlaying;
  const liked = isSongLiked(song._id);

  const handlePlayToggle = () => {
    if (isCurrent) {
      togglePlay();
    } else {
      playSong(song, queue);
    }
  };

  return (
    <div
      onDoubleClick={handlePlayToggle}
      className={`group relative grid items-center gap-3 px-3 sm:px-4 py-2 rounded-md transition-colors ${
        showAlbum && showPlays
          ? 'grid-cols-[28px_1fr_auto] md:grid-cols-[28px_minmax(180px,2fr)_minmax(120px,1.2fr)_90px_auto]'
          : 'grid-cols-[28px_1fr_auto]'
      } ${isCurrent ? 'bg-white/10' : 'hover:bg-white/[0.07]'}`}
    >
      {/* Index / Play toggle / Equalizer */}
      <div className="flex items-center justify-center w-7">
        <button
          type="button"
          onClick={handlePlayToggle}
          aria-label={isCurrentPlaying ? `Pause ${song.title}` : `Play ${song.title}`}
          className="flex items-center justify-center w-7 h-7"
        >
          {isCurrentPlaying ? (
            <>
              <div className="flex items-end gap-[2px] h-3.5 group-hover:hidden">
                <span className="w-[3px] bg-[#1DB954] eq-bar-1 rounded-sm" />
                <span className="w-[3px] bg-[#1DB954] eq-bar-2 rounded-sm" />
                <span className="w-[3px] bg-[#1DB954] eq-bar-3 rounded-sm" />
              </div>
              <Pause className="w-4 h-4 text-[#1DB954] fill-[#1DB954] hidden group-hover:block" />
            </>
          ) : (
            <>
              <span
                className={`text-sm tabular-nums group-hover:hidden ${
                  isCurrent ? 'text-[#1DB954] font-semibold' : 'text-[#B3B3B3]'
                }`}
              >
                {index + 1}
              </span>
              <Play className="w-4 h-4 text-white fill-white hidden group-hover:block" />
            </>
          )}
        </button>
      </div>

      {/* Song info */}
      <div className="flex items-center gap-3 min-w-0">
        <img
          src={resolveMediaUrl(song.coverImage)}
          alt={song.title}
          className="w-10 h-10 rounded object-cover shrink-0 bg-[#282828]"
        />
        <div className="min-w-0">
          <p
            onClick={handlePlayToggle}
            className={`text-sm font-medium truncate cursor-pointer ${
              isCurrent ? 'text-[#1DB954]' : 'text-white'
            }`}
          >
            {song.title}
          </p>
          <p className="text-xs text-[#B3B3B3] truncate">
            {song.artist?._id ? (
              <Link
                to={`/artist/${song.artist._id}`}
                className="hover:underline hover:text-white"
              >
                {song.artist.name}
              </Link>
            ) : (
              song.artist?.name || 'Unknown Artist'
            )}
          </p>
        </div>
      </div>

      {/* Album */}
      {showAlbum && showPlays && (
        <div className="hidden md:block min-w-0">
          {song.album?._id ? (
            <Link
              to={`/album/${song.album._id}`}
              className="text-xs text-[#B3B3B3] hover:text-white hover:underline truncate block"
            >
              {song.album.title}
            </Link>
          ) : (
            <span className="text-xs text-[#B3B3B3]">Single</span>
          )}
        </div>
      )}

      {/* Plays */}
      {showAlbum && showPlays && (
        <div className="hidden md:block text-right text-xs text-[#B3B3B3] tabular-nums">
          {formatNumber(song.plays)}
        </div>
      )}

      {/* Actions & Duration */}
      <div className="flex items-center justify-end gap-2 sm:gap-3">
        <button
          type="button"
          onClick={() => toggleLikeSong(song)}
          aria-label={liked ? 'Unlike song' : 'Like song'}
          className={`transition ${
            liked
              ? 'text-[#1DB954] opacity-100'
              : 'text-[#B3B3B3] hover:text-white opacity-0 group-hover:opacity-100'
          }`}
        >
          <Heart className={`w-4 h-4 ${liked ? 'fill-[#1DB954]' : ''}`} />
        </button>

        <span className="text-xs text-[#B3B3B3] tabular-nums w-10 text-right">
          {formatDuration(song.duration)}
        </span>

        <div className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Track options"
            className="p-1 text-[#B3B3B3] hover:text-white opacity-0 group-hover:opacity-100 focus:opacity-100 transition"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          {menuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setMenuOpen(false)}
              />
              <div className="absolute right-0 top-8 z-50 w-56 rounded-md bg-[#282828] border border-white/10 shadow-2xl py-1.5 text-sm">
                <button
                  type="button"
                  onClick={() => {
                    addToQueue(song);
                    showToast(`Added "${song.title}" to queue`, 'info');
                    setMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 text-left text-white/90 hover:bg-white/10 flex items-center gap-2.5"
                >
                  <ListPlus className="w-4 h-4 text-[#B3B3B3]" />
                  Add to queue
                </button>

                {token && userPlaylists.length > 0 && (
                  <div className="border-t border-white/10 my-1 pt-1">
                    <p className="px-3 py-1 text-[11px] uppercase tracking-wider text-[#B3B3B3] font-semibold">
                      Add to playlist
                    </p>
                    <div className="max-h-40 overflow-y-auto">
                      {userPlaylists.map((pl) => (
                        <button
                          key={pl._id}
                          type="button"
                          onClick={async () => {
                            await addSongToPlaylist(pl._id, song._id);
                            setMenuOpen(false);
                          }}
                          className="w-full px-3 py-1.5 text-left text-white/90 hover:bg-white/10 flex items-center gap-2 truncate"
                        >
                          <Plus className="w-3.5 h-3.5 text-[#1DB954] shrink-0" />
                          <span className="truncate">{pl.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {onRemoveFromPlaylist && (
                  <button
                    type="button"
                    onClick={() => {
                      onRemoveFromPlaylist(song._id);
                      setMenuOpen(false);
                    }}
                    className="w-full px-3 py-2 text-left text-rose-400 hover:bg-white/10 flex items-center gap-2.5 border-t border-white/10 mt-1"
                  >
                    <Trash2 className="w-4 h-4" />
                    Remove from playlist
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
