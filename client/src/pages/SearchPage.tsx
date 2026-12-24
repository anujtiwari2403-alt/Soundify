import { useEffect, useState } from 'react';
import { Search as SearchIcon, X, Clock, Sparkles } from 'lucide-react';
import { SearchResults, Song } from '../types';
import { apiRequest } from '../services/api';
import { useAuthStore } from '../store/authStore';
import { usePlayerStore } from '../store/playerStore';
import { MediaCard } from '../components/MediaCard';
import { TrackRow } from '../components/TrackRow';
import { CardSkeletonGrid, TrackRowSkeletonList } from '../components/Skeletons';

const GENRE_CARDS = [
  { name: 'Synthwave', color: 'from-pink-600 to-purple-900' },
  { name: 'Lo-Fi', color: 'from-amber-600 to-stone-900' },
  { name: 'Indie Pop', color: 'from-sky-500 to-indigo-900' },
  { name: 'Electronic', color: 'from-emerald-500 to-teal-950' },
  { name: 'Ambient', color: 'from-violet-600 to-slate-900' },
  { name: 'Jazz-Hop', color: 'from-teal-500 to-zinc-900' },
];

type CategoryTab = 'all' | 'songs' | 'artists' | 'albums' | 'playlists';

export function SearchPage() {
  const { user, addSearchQuery, clearSearchHistory } = useAuthStore();
  const { currentSong, isPlaying, playSong } = usePlayerStore();

  const [query, setQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('');
  const [activeTab, setActiveTab] = useState<CategoryTab>('all');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResults | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed && !selectedGenre) {
      setResults(null);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (trimmed) params.set('q', trimmed);
        if (selectedGenre) params.set('genre', selectedGenre);
        const data = await apiRequest<SearchResults>(`/api/songs/search?${params.toString()}`);
        setResults(data);
        if (trimmed.length >= 2) {
          addSearchQuery(trimmed);
        }
      } finally {
        setLoading(false);
      }
    }, 260);

    return () => clearTimeout(timer);
  }, [query, selectedGenre]);

  const handlePlayAlbum = async (albumId: string) => {
    const res = await apiRequest<{ songs: Song[] }>(`/api/albums/${albumId}`);
    if (res.songs?.length) playSong(res.songs[0], res.songs);
  };

  const handlePlayArtist = async (artistId: string) => {
    const res = await apiRequest<{ songs: Song[] }>(`/api/artists/${artistId}`);
    if (res.songs?.length) playSong(res.songs[0], res.songs);
  };

  const hasQuery = Boolean(query.trim() || selectedGenre);
  const noResults =
    results &&
    results.songs.length === 0 &&
    results.artists.length === 0 &&
    results.albums.length === 0 &&
    results.playlists.length === 0;

  return (
    <div className="px-4 sm:px-6 py-4 space-y-6 pb-12">
      {/* Search Bar & Live Suggestions */}
      <div className="relative max-w-xl">
        <div className="relative flex items-center">
          <SearchIcon className="w-5 h-5 text-[#B3B3B3] absolute left-4 pointer-events-none" />
          <input
            type="text"
            value={query}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedGenre('');
            }}
            placeholder="What do you want to listen to? Songs, artists, albums, genres..."
            className="w-full pl-12 pr-10 py-3 rounded-full bg-[#242424] hover:bg-[#2a2a2a] focus:bg-[#2a2a2a] text-sm text-white placeholder-[#B3B3B3] border border-transparent focus:border-white/30 focus:outline-none transition"
          />
          {(query || selectedGenre) && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedGenre('');
                setResults(null);
              }}
              aria-label="Clear search"
              className="absolute right-3.5 p-1 rounded-full text-[#B3B3B3] hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Live suggestions popover */}
        {showSuggestions && query.trim() && results?.suggestions && results.suggestions.length > 0 && (
          <div className="absolute left-0 right-0 mt-2 rounded-xl bg-[#282828] border border-white/10 shadow-2xl py-2 z-30">
            <p className="px-3.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#B3B3B3]">
              Suggestions
            </p>
            {results.suggestions.map((sug, idx) => (
              <button
                key={`${sug.id}-${idx}`}
                type="button"
                onMouseDown={() => {
                  setQuery(sug.label);
                  setShowSuggestions(false);
                }}
                className="w-full px-3.5 py-2 text-left hover:bg-white/10 flex items-center justify-between text-sm"
              >
                <span className="text-white font-medium truncate">{sug.label}</span>
                <span className="text-xs text-[#B3B3B3] capitalize ml-2 shrink-0">
                  {sug.sub || sug.type}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Category Filter Pills when searching */}
      {hasQuery && (
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'songs', 'artists', 'albums', 'playlists'] as CategoryTab[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize transition ${
                activeTab === tab
                  ? 'bg-white text-black'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              {tab}
            </button>
          ))}
          {selectedGenre && (
            <span className="px-3 py-1.5 rounded-full text-xs font-semibold bg-[#1DB954]/20 text-[#1DB954] flex items-center gap-1.5">
              Genre: {selectedGenre}
              <button type="button" onClick={() => setSelectedGenre('')}>
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          )}
        </div>
      )}

      {/* Default Browse State (Search History + Genre Cards) */}
      {!hasQuery && (
        <div className="space-y-8">
          {user?.searchHistory && user.searchHistory.length > 0 && (
            <section>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#B3B3B3]" />
                  Recent searches
                </h2>
                <button
                  type="button"
                  onClick={clearSearchHistory}
                  className="text-xs font-semibold text-[#B3B3B3] hover:text-white"
                >
                  Clear history
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {user.searchHistory.map((item) => (
                  <button
                    key={item.query}
                    type="button"
                    onClick={() => setQuery(item.query)}
                    className="px-3.5 py-1.5 rounded-full bg-[#242424] hover:bg-[#303030] text-sm text-white transition"
                  >
                    {item.query}
                  </button>
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#1DB954]" />
              Browse by Genre
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
              {GENRE_CARDS.map((g) => (
                <button
                  key={g.name}
                  type="button"
                  onClick={() => setSelectedGenre(g.name)}
                  className={`relative h-32 rounded-xl bg-gradient-to-br ${g.color} p-4 text-left overflow-hidden hover:scale-[1.02] transition shadow-lg`}
                >
                  <span className="text-lg font-extrabold text-white">{g.name}</span>
                  <div className="absolute -bottom-3 -right-3 w-16 h-16 rounded-lg bg-white/15 rotate-12" />
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Loading State */}
      {hasQuery && loading && (
        <div className="space-y-6">
          <TrackRowSkeletonList count={4} />
          <CardSkeletonGrid count={4} />
        </div>
      )}

      {/* Empty State */}
      {hasQuery && !loading && noResults && (
        <div className="py-16 text-center">
          <SearchIcon className="w-12 h-12 text-[#727272] mx-auto mb-3" />
          <h3 className="text-lg font-bold text-white mb-1">
            No results found for "{query || selectedGenre}"
          </h3>
          <p className="text-sm text-[#B3B3B3]">
            Try searching for another song title, artist name, or genre like Synthwave or Lo-Fi.
          </p>
        </div>
      )}

      {/* Results */}
      {hasQuery && !loading && results && !noResults && (
        <div className="space-y-8">
          {(activeTab === 'all' || activeTab === 'songs') && results.songs.length > 0 && (
            <section>
              <h2 className="text-xl font-bold text-white mb-3">Songs</h2>
              <div className="bg-[#181818]/60 rounded-lg p-2">
                {results.songs.map((song, idx) => (
                  <TrackRow key={song._id} song={song} index={idx} queue={results.songs} />
                ))}
              </div>
            </section>
          )}

          {(activeTab === 'all' || activeTab === 'artists') && results.artists.length > 0 && (
            <section>
              <h2 className="text-xl font-bold text-white mb-4">Artists</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
                {results.artists.map((artist) => (
                  <MediaCard
                    key={artist._id}
                    title={artist.name}
                    subtitle={`Artist • ${artist.genres?.join(', ')}`}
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

          {(activeTab === 'all' || activeTab === 'albums') && results.albums.length > 0 && (
            <section>
              <h2 className="text-xl font-bold text-white mb-4">Albums</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
                {results.albums.map((album) => (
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

          {(activeTab === 'all' || activeTab === 'playlists') && results.playlists.length > 0 && (
            <section>
              <h2 className="text-xl font-bold text-white mb-4">Playlists</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
                {results.playlists.map((pl) => (
                  <MediaCard
                    key={pl._id}
                    title={pl.name}
                    subtitle={`By ${pl.owner?.name || 'Soundify'}`}
                    image={pl.coverImage}
                    to={`/playlist/${pl._id}`}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
