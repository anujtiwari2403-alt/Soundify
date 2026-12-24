import { FormEvent, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Music2 } from 'lucide-react';
import { useLibraryStore } from '../store/libraryStore';
import { useNavigate } from 'react-router-dom';
import { useToastStore } from '../store/toastStore';

interface CreatePlaylistModalProps {
  open: boolean;
  onClose: () => void;
}

export function CreatePlaylistModal({ open, onClose }: CreatePlaylistModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const createPlaylist = useLibraryStore((s) => s.createPlaylist);
  const showToast = useToastStore((s) => s.showToast);
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      const playlist = await createPlaylist({
        name: name.trim(),
        description: description.trim(),
        isPublic,
      });
      setName('');
      setDescription('');
      setIsPublic(true);
      onClose();
      navigate(`/playlist/${playlist._id}`);
    } catch (err) {
      showToast((err as Error).message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="w-full max-w-md rounded-xl bg-[#282828] border border-white/10 p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#1DB954]/20 flex items-center justify-center">
                  <Music2 className="w-5 h-5 text-[#1DB954]" />
                </div>
                <h2 className="text-xl font-bold text-white">Create Playlist</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-full text-[#B3B3B3] hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#B3B3B3] mb-1.5">
                  Playlist Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="My Late Night Mix"
                  required
                  maxLength={100}
                  className="w-full px-3.5 py-2.5 rounded-md bg-[#181818] border border-white/10 text-white placeholder-[#727272] focus:outline-none focus:border-[#1DB954]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#B3B3B3] mb-1.5">
                  Description (optional)
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Give your playlist a vibe..."
                  rows={3}
                  maxLength={400}
                  className="w-full px-3.5 py-2.5 rounded-md bg-[#181818] border border-white/10 text-white placeholder-[#727272] focus:outline-none focus:border-[#1DB954] resize-none"
                />
              </div>

              <label className="flex items-center justify-between p-3 rounded-lg bg-[#181818] border border-white/10 cursor-pointer">
                <div>
                  <p className="text-sm font-medium text-white">Public playlist</p>
                  <p className="text-xs text-[#B3B3B3]">Allow other listeners to discover it</p>
                </div>
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="w-4 h-4 accent-[#1DB954]"
                />
              </label>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-full text-sm font-semibold text-white hover:bg-white/10 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || !name.trim()}
                  className="px-6 py-2.5 rounded-full text-sm font-bold bg-[#1DB954] hover:bg-[#1ED760] text-black transition disabled:opacity-50"
                >
                  {submitting ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
