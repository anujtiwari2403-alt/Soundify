import { motion } from 'framer-motion';
import { Play, Pause } from 'lucide-react';
import { Link } from 'react-router-dom';
import { resolveMediaUrl } from '../services/api';

interface MediaCardProps {
  title: string;
  subtitle: string;
  image: string;
  to: string;
  rounded?: boolean;
  isPlaying?: boolean;
  onPlay?: () => void;
}

export function MediaCard({
  title,
  subtitle,
  image,
  to,
  rounded = false,
  isPlaying = false,
  onPlay,
}: MediaCardProps) {
  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.18 }}
      className="group relative bg-[#181818] hover:bg-[#282828] transition-colors duration-200 rounded-lg p-3.5 cursor-pointer"
    >
      <Link to={to} className="block">
        <div className="relative mb-3.5">
          <img
            src={resolveMediaUrl(image)}
            alt={title}
            loading="lazy"
            className={`w-full aspect-square object-cover shadow-xl bg-[#242424] ${
              rounded ? 'rounded-full' : 'rounded-md'
            }`}
          />
          {onPlay && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onPlay();
              }}
              aria-label={`Play ${title}`}
              className={`absolute bottom-2 right-2 w-12 h-12 rounded-full bg-[#1DB954] hover:bg-[#1ED760] hover:scale-105 text-black flex items-center justify-center shadow-2xl transition-all duration-200 ${
                isPlaying
                  ? 'opacity-100 translate-y-0'
                  : 'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0'
              }`}
            >
              {isPlaying ? (
                <Pause className="w-5 h-5 fill-black" />
              ) : (
                <Play className="w-5 h-5 fill-black ml-0.5" />
              )}
            </button>
          )}
        </div>
        <h3 className="font-semibold text-[15px] text-white truncate mb-1">
          {title}
        </h3>
        <p className="text-xs text-[#B3B3B3] line-clamp-2 leading-relaxed">
          {subtitle}
        </p>
      </Link>
    </motion.div>
  );
}
