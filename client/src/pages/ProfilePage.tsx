import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Save, User as UserIcon } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useLibraryStore } from '../store/libraryStore';
import { useToastStore } from '../store/toastStore';
import { resolveMediaUrl } from '../services/api';

export function ProfilePage() {
  const { user, updateProfile } = useAuthStore();
  const { likedSongs, userPlaylists, followedArtists, savedAlbums } = useLibraryStore();
  const showToast = useToastStore((s) => s.showToast);

  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setBio(user.bio || '');
    }
  }, [user]);

  if (!user) {
    return (
      <div className="p-12 text-center">
        <UserIcon className="w-12 h-12 text-[#727272] mx-auto mb-3" />
        <p className="text-white font-bold mb-3">Sign in to view your profile</p>
        <Link
          to="/login"
          className="inline-block px-6 py-2.5 rounded-full bg-[#1DB954] text-black font-bold text-sm"
        >
          Log in
        </Link>
      </div>
    );
  }

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const form = new FormData();
      form.append('name', name.trim());
      form.append('bio', bio.trim());
      if (avatarFile) form.append('avatar', avatarFile);
      await updateProfile(form);
      setAvatarFile(null);
      showToast('Profile updated successfully', 'success');
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="px-4 sm:px-6 py-6 max-w-4xl space-y-8 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center gap-6 p-6 rounded-2xl bg-gradient-to-r from-[#1DB954]/20 via-[#181818] to-[#181818] border border-white/10">
        <img
          src={resolveMediaUrl(user.avatar || '/uploads/images/default-avatar.svg')}
          alt={user.name}
          className="w-28 h-28 rounded-full object-cover shadow-xl border-2 border-[#1DB954]/60 bg-[#282828]"
        />
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#1DB954]">
            {user.role === 'admin' ? 'Platform Admin' : 'Soundify Listener'}
          </span>
          <h1 className="text-3xl font-extrabold text-white mt-1">{user.name}</h1>
          <p className="text-sm text-[#B3B3B3] mt-1">{user.email}</p>
          <div className="flex flex-wrap gap-4 mt-3 text-xs text-white/80 font-medium">
            <span>{userPlaylists.length} Playlists</span>
            <span>•</span>
            <span>{likedSongs.length} Liked Songs</span>
            <span>•</span>
            <span>{followedArtists.length} Following</span>
            <span>•</span>
            <span>{savedAlbums.length} Saved Albums</span>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="p-6 rounded-xl bg-[#181818] border border-white/10 space-y-4 max-w-xl"
      >
        <h2 className="text-lg font-bold text-white">Edit Profile</h2>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#B3B3B3] mb-1.5">
            Display Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            minLength={2}
            className="w-full px-3.5 py-2.5 rounded-md bg-[#121212] border border-white/10 text-white text-sm focus:outline-none focus:border-[#1DB954]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#B3B3B3] mb-1.5">
            Bio
          </label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={3}
            maxLength={240}
            className="w-full px-3.5 py-2.5 rounded-md bg-[#121212] border border-white/10 text-white text-sm focus:outline-none focus:border-[#1DB954] resize-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#B3B3B3] mb-1.5">
            Profile Avatar
          </label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setAvatarFile(e.target.files?.[0] || null)}
            className="text-xs text-[#B3B3B3]"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#1DB954] hover:bg-[#1ED760] text-black font-bold text-sm transition disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
