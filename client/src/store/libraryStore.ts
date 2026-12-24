import { create } from 'zustand';
import { Album, Artist, Playlist, Song } from '../types';
import { apiRequest } from '../services/api';
import { useAuthStore } from './authStore';
import { useToastStore } from './toastStore';

interface LibraryState {
  likedSongs: Song[];
  likedPlaylists: Playlist[];
  savedAlbums: Album[];
  followedArtists: Artist[];
  userPlaylists: Playlist[];
  recentSongs: Song[];
  recentAlbums: Album[];
  loading: boolean;
  fetchLibrary: () => Promise<void>;
  fetchHistory: () => Promise<void>;
  resetLibrary: () => void;
  isSongLiked: (songId: string) => boolean;
  isArtistFollowed: (artistId: string) => boolean;
  isAlbumSaved: (albumId: string) => boolean;
  isPlaylistLiked: (playlistId: string) => boolean;
  toggleLikeSong: (song: Song) => Promise<void>;
  toggleFollowArtist: (artist: Artist) => Promise<void>;
  toggleSaveAlbum: (album: Album) => Promise<void>;
  toggleLikePlaylist: (playlist: Playlist) => Promise<void>;
  createPlaylist: (payload: {
    name: string;
    description?: string;
    isPublic?: boolean;
    songs?: string[];
  }) => Promise<Playlist>;
  updatePlaylist: (id: string, payload: FormData | Record<string, unknown>) => Promise<Playlist>;
  deletePlaylist: (id: string) => Promise<void>;
  addSongToPlaylist: (playlistId: string, songId: string) => Promise<Playlist>;
  removeSongFromPlaylist: (playlistId: string, songId: string) => Promise<Playlist>;
}

export const useLibraryStore = create<LibraryState>((set, get) => ({
  likedSongs: [],
  likedPlaylists: [],
  savedAlbums: [],
  followedArtists: [],
  userPlaylists: [],
  recentSongs: [],
  recentAlbums: [],
  loading: false,

  fetchLibrary: async () => {
    if (!useAuthStore.getState().token) return;
    set({ loading: true });
    try {
      const res = await apiRequest<{
        likedSongs: Song[];
        likedPlaylists: Playlist[];
        savedAlbums: Album[];
        followedArtists: Artist[];
        userPlaylists: Playlist[];
      }>('/api/library');
      set({
        likedSongs: res.likedSongs || [],
        likedPlaylists: res.likedPlaylists || [],
        savedAlbums: res.savedAlbums || [],
        followedArtists: res.followedArtists || [],
        userPlaylists: res.userPlaylists || [],
        loading: false,
      });
    } catch {
      set({ loading: false });
    }
  },

  fetchHistory: async () => {
    if (!useAuthStore.getState().token) return;
    try {
      const res = await apiRequest<{
        recentSongs: Song[];
        recentAlbums: Album[];
      }>('/api/history');
      set({
        recentSongs: res.recentSongs || [],
        recentAlbums: res.recentAlbums || [],
      });
    } catch {
      // ignore
    }
  },

  resetLibrary: () =>
    set({
      likedSongs: [],
      likedPlaylists: [],
      savedAlbums: [],
      followedArtists: [],
      userPlaylists: [],
      recentSongs: [],
      recentAlbums: [],
    }),

  isSongLiked: (songId) => get().likedSongs.some((s) => s._id === songId),
  isArtistFollowed: (artistId) => get().followedArtists.some((a) => a._id === artistId),
  isAlbumSaved: (albumId) => get().savedAlbums.some((a) => a._id === albumId),
  isPlaylistLiked: (playlistId) => get().likedPlaylists.some((p) => p._id === playlistId),

  toggleLikeSong: async (song) => {
    const showToast = useToastStore.getState().showToast;
    if (!useAuthStore.getState().token) {
      showToast('Sign in to save songs to your Liked Songs.', 'info');
      return;
    }
    const liked = get().isSongLiked(song._id);
    if (liked) {
      set({ likedSongs: get().likedSongs.filter((s) => s._id !== song._id) });
      try {
        await apiRequest(`/api/library/like/${song._id}`, { method: 'DELETE' });
        showToast('Removed from Liked Songs', 'info');
      } catch (err) {
        set({ likedSongs: [song, ...get().likedSongs] });
        showToast((err as Error).message, 'error');
      }
    } else {
      set({ likedSongs: [song, ...get().likedSongs] });
      try {
        await apiRequest(`/api/library/like/${song._id}`, { method: 'POST' });
        showToast('Added to Liked Songs', 'success');
      } catch (err) {
        set({ likedSongs: get().likedSongs.filter((s) => s._id !== song._id) });
        showToast((err as Error).message, 'error');
      }
    }
  },

  toggleFollowArtist: async (artist) => {
    const showToast = useToastStore.getState().showToast;
    if (!useAuthStore.getState().token) {
      showToast('Sign in to follow artists.', 'info');
      return;
    }
    const followed = get().isArtistFollowed(artist._id);
    if (followed) {
      set({ followedArtists: get().followedArtists.filter((a) => a._id !== artist._id) });
      await apiRequest(`/api/library/follow/${artist._id}`, { method: 'DELETE' });
      showToast(`Unfollowed ${artist.name}`, 'info');
    } else {
      set({ followedArtists: [artist, ...get().followedArtists] });
      await apiRequest(`/api/library/follow/${artist._id}`, { method: 'POST' });
      showToast(`Following ${artist.name}`, 'success');
    }
  },

  toggleSaveAlbum: async (album) => {
    const showToast = useToastStore.getState().showToast;
    if (!useAuthStore.getState().token) {
      showToast('Sign in to save albums to your library.', 'info');
      return;
    }
    const saved = get().isAlbumSaved(album._id);
    if (saved) {
      set({ savedAlbums: get().savedAlbums.filter((a) => a._id !== album._id) });
      await apiRequest(`/api/library/save-album/${album._id}`, { method: 'DELETE' });
      showToast('Removed album from Your Library', 'info');
    } else {
      set({ savedAlbums: [album, ...get().savedAlbums] });
      await apiRequest(`/api/library/save-album/${album._id}`, { method: 'POST' });
      showToast('Saved album to Your Library', 'success');
    }
  },

  toggleLikePlaylist: async (playlist) => {
    const showToast = useToastStore.getState().showToast;
    if (!useAuthStore.getState().token) {
      showToast('Sign in to save playlists.', 'info');
      return;
    }
    const liked = get().isPlaylistLiked(playlist._id);
    if (liked) {
      set({ likedPlaylists: get().likedPlaylists.filter((p) => p._id !== playlist._id) });
      await apiRequest(`/api/playlists/${playlist._id}/like`, { method: 'DELETE' });
      showToast('Removed playlist from Your Library', 'info');
    } else {
      set({ likedPlaylists: [playlist, ...get().likedPlaylists] });
      await apiRequest(`/api/playlists/${playlist._id}/like`, { method: 'POST' });
      showToast('Saved playlist to Your Library', 'success');
    }
  },

  createPlaylist: async (payload) => {
    const res = await apiRequest<{ playlist: Playlist }>('/api/playlists', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    set({ userPlaylists: [res.playlist, ...get().userPlaylists] });
    useToastStore.getState().showToast(`Created "${res.playlist.name}"`, 'success');
    return res.playlist;
  },

  updatePlaylist: async (id, payload) => {
    const isFormData = payload instanceof FormData;
    const res = await apiRequest<{ playlist: Playlist }>(`/api/playlists/${id}`, {
      method: 'PUT',
      body: isFormData ? payload : JSON.stringify(payload),
    });
    set({
      userPlaylists: get().userPlaylists.map((p) => (p._id === id ? res.playlist : p)),
    });
    useToastStore.getState().showToast('Playlist updated', 'success');
    return res.playlist;
  },

  deletePlaylist: async (id) => {
    await apiRequest(`/api/playlists/${id}`, { method: 'DELETE' });
    set({
      userPlaylists: get().userPlaylists.filter((p) => p._id !== id),
      likedPlaylists: get().likedPlaylists.filter((p) => p._id !== id),
    });
    useToastStore.getState().showToast('Playlist deleted', 'info');
  },

  addSongToPlaylist: async (playlistId, songId) => {
    const res = await apiRequest<{ playlist: Playlist }>(`/api/playlists/${playlistId}/songs`, {
      method: 'POST',
      body: JSON.stringify({ songId }),
    });
    set({
      userPlaylists: get().userPlaylists.map((p) => (p._id === playlistId ? res.playlist : p)),
    });
    useToastStore.getState().showToast(`Added to ${res.playlist.name}`, 'success');
    return res.playlist;
  },

  removeSongFromPlaylist: async (playlistId, songId) => {
    const res = await apiRequest<{ playlist: Playlist }>(
      `/api/playlists/${playlistId}/songs/${songId}`,
      { method: 'DELETE' }
    );
    set({
      userPlaylists: get().userPlaylists.map((p) => (p._id === playlistId ? res.playlist : p)),
    });
    useToastStore.getState().showToast('Removed from playlist', 'info');
    return res.playlist;
  },
}));
