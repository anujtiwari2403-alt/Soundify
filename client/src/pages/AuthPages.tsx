import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Disc3, Sparkles } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useLibraryStore } from '../store/libraryStore';
import { useToastStore } from '../store/toastStore';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login, loading } = useAuthStore();
  const { fetchLibrary, fetchHistory } = useLibraryStore();
  const showToast = useToastStore((s) => s.showToast);
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const user = await login(email, password);
      await Promise.all([fetchLibrary(), fetchHistory()]);
      showToast(`Welcome back, ${user.name}!`, 'success');
      navigate('/');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const quickFill = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#1f1f1f] to-black flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#121212] border border-white/10 p-8 shadow-2xl">
        <Link to="/" className="flex items-center justify-center gap-2.5 mb-6">
          <div className="w-10 h-10 rounded-full bg-[#1DB954] flex items-center justify-center">
            <Disc3 className="w-6 h-6 text-black" />
          </div>
          <span className="text-2xl font-extrabold text-white">Soundify</span>
        </Link>

        <h1 className="text-2xl font-extrabold text-white text-center mb-6">
          Log in to Soundify
        </h1>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#B3B3B3] mb-1.5">
              Email address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="you@example.com"
              className="w-full px-3.5 py-3 rounded-md bg-[#181818] border border-white/15 text-white text-sm focus:outline-none focus:border-[#1DB954]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#B3B3B3] mb-1.5">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              placeholder="••••••••"
              className="w-full px-3.5 py-3 rounded-md bg-[#181818] border border-white/15 text-white text-sm focus:outline-none focus:border-[#1DB954]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-full bg-[#1DB954] hover:bg-[#1ED760] text-black font-extrabold text-sm transition disabled:opacity-50"
          >
            {loading ? 'Logging in...' : 'Log In'}
          </button>
        </form>

        {/* Demo Account Quick-Fill */}
        <div className="mt-6 pt-5 border-t border-white/10">
          <p className="text-xs font-semibold text-[#B3B3B3] flex items-center gap-1.5 mb-2.5">
            <Sparkles className="w-3.5 h-3.5 text-[#1DB954]" />
            Demo Accounts (Quick Fill)
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => quickFill('demo@soundify.app', 'Demo@123')}
              className="px-3 py-2 rounded-lg bg-[#181818] hover:bg-[#242424] border border-white/10 text-xs text-white font-medium text-left"
            >
              <span className="block font-bold text-[#1DB954]">Listener Demo</span>
              <span className="text-[#B3B3B3]">demo@soundify.app</span>
            </button>
            <button
              type="button"
              onClick={() => quickFill('admin@soundify.app', 'Admin@123')}
              className="px-3 py-2 rounded-lg bg-[#181818] hover:bg-[#242424] border border-white/10 text-xs text-white font-medium text-left"
            >
              <span className="block font-bold text-sky-400">Admin Studio</span>
              <span className="text-[#B3B3B3]">admin@soundify.app</span>
            </button>
          </div>
        </div>

        <p className="text-center text-sm text-[#B3B3B3] mt-6">
          Don't have an account?{' '}
          <Link to="/register" className="text-white font-semibold underline hover:text-[#1DB954]">
            Sign up for Soundify
          </Link>
        </p>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { register, loading } = useAuthStore();
  const { fetchLibrary } = useLibraryStore();
  const showToast = useToastStore((s) => s.showToast);
  const navigate = useNavigate();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const user = await register(name, email, password);
      await fetchLibrary();
      showToast(`Welcome to Soundify, ${user.name}!`, 'success');
      navigate('/');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#1f1f1f] to-black flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#121212] border border-white/10 p-8 shadow-2xl">
        <Link to="/" className="flex items-center justify-center gap-2.5 mb-6">
          <div className="w-10 h-10 rounded-full bg-[#1DB954] flex items-center justify-center">
            <Disc3 className="w-6 h-6 text-black" />
          </div>
          <span className="text-2xl font-extrabold text-white">Soundify</span>
        </Link>

        <h1 className="text-2xl font-extrabold text-white text-center mb-6">
          Sign up to start listening
        </h1>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#B3B3B3] mb-1.5">
              Display Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              placeholder="Alex Mercer"
              className="w-full px-3.5 py-3 rounded-md bg-[#181818] border border-white/15 text-white text-sm focus:outline-none focus:border-[#1DB954]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#B3B3B3] mb-1.5">
              Email address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="you@example.com"
              className="w-full px-3.5 py-3 rounded-md bg-[#181818] border border-white/15 text-white text-sm focus:outline-none focus:border-[#1DB954]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#B3B3B3] mb-1.5">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              placeholder="At least 6 characters"
              className="w-full px-3.5 py-3 rounded-md bg-[#181818] border border-white/15 text-white text-sm focus:outline-none focus:border-[#1DB954]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-full bg-[#1DB954] hover:bg-[#1ED760] text-black font-extrabold text-sm transition disabled:opacity-50"
          >
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-sm text-[#B3B3B3] mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-white font-semibold underline hover:text-[#1DB954]">
            Log in here
          </Link>
        </p>
      </div>
    </div>
  );
}
