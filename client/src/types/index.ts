export interface User {
  _id: string;
  id?: string;
  name: string;
  email: string;
  avatar: string;
  bio: string;
  role: 'user' | 'admin';
  likedSongs: string[];
  likedPlaylists: string[];
  savedAlbums: string[];
  followedArtists: string[];
  searchHistory?: { query: string; searchedAt: string }[];
  createdAt?: string;
}

export interface Artist {
  _id: string;
  name: string;
  bio?: string;
  image: string;
  coverImage?: string;
  genres: string[];
  monthlyListeners: number;
  followersCount: number;
  verified?: boolean;
  accentColor?: string;
}

export interface Album {
  _id: string;
  title: string;
  artist: Artist;
  coverImage: string;
  releaseYear: number;
  genre: string;
  albumType: 'album' | 'ep' | 'single';
  description?: string;
  accentColor?: string;
  isNewRelease?: boolean;
}

export interface Song {
  _id: string;
  title: string;
  artist: Artist;
  album: Album;
  duration: number;
  audioUrl: string;
  coverImage: string;
  genre: string;
  trackNumber?: number;
  releaseYear?: number;
  plays: number;
  likesCount: number;
  accentColor?: string;
  isTrending?: boolean;
  isFeatured?: boolean;
  playedAt?: string;
}

export interface Playlist {
  _id: string;
  name: string;
  description: string;
  coverImage: string;
  owner: Pick<User, '_id' | 'name' | 'avatar'>;
  songs: Song[];
  isPublic: boolean;
  isFeatured?: boolean;
  category?: string;
  likesCount: number;
  accentColor?: string;
  createdAt?: string;
}

export interface SearchResults {
  query: string;
  songs: Song[];
  artists: Artist[];
  albums: Album[];
  playlists: Playlist[];
  genres: string[];
  suggestions: { type: string; label: string; sub?: string; id: string }[];
}

export interface AdminStats {
  usersCount: number;
  songsCount: number;
  artistsCount: number;
  albumsCount: number;
  playlistsCount: number;
  totalPlays: number;
  genreBreakdown: { genre: string; count: number }[];
  recentUsers: User[];
}

export interface AiCuration {
  title: string;
  description: string;
  djNote: string;
  songs: Song[];
  reasons: Record<string, string>;
}

export interface AiSongInsights {
  songId: string;
  vibeTag: string;
  sonicSummary: string;
  bestMoment: string;
  recommendedSongs: Song[];
}
