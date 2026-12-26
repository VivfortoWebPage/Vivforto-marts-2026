import React, { useState } from 'react';
import { ExternalLink, Play, Youtube } from 'lucide-react';
import {
  getYouTubeEmbedUrl,
  getYouTubeMaxResThumbnailUrl,
  getYouTubeThumbnailUrl,
  getYouTubeWatchUrl,
  VideoItem,
} from '../types/video';

interface YouTubeVideoCardProps {
  video: VideoItem;
  priority?: boolean;
}

/**
 * Lite YouTube facade: renders a lightweight thumbnail immediately and mounts
 * the heavy YouTube iframe only when the visitor clicks play.
 */
export function YouTubeVideoCard({ video, priority = false }: YouTubeVideoCardProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [useFallbackThumb, setUseFallbackThumb] = useState(false);

  const thumbnailSrc = useFallbackThumb
    ? getYouTubeThumbnailUrl(video.youtubeId)
    : getYouTubeMaxResThumbnailUrl(video.youtubeId);

  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    // YouTube returns a 120x90 grey placeholder when maxresdefault does not exist
    if (!useFallbackThumb && e.currentTarget.naturalWidth <= 120) {
      setUseFallbackThumb(true);
    }
  };

  return (
    <div className="bg-white rounded-3xl p-6 shadow-xl border border-slate-100 flex flex-col justify-between">
      <div>
        <div className="relative rounded-2xl overflow-hidden shadow-md aspect-video bg-slate-900 mb-6">
          {isPlaying ? (
            <iframe
              className="absolute inset-0 w-full h-full"
              src={getYouTubeEmbedUrl(video.youtubeId, true)}
              title={video.title}
              frameBorder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          ) : (
            <button
              type="button"
              onClick={() => setIsPlaying(true)}
              aria-label={`Afspil video: ${video.title}`}
              className="group absolute inset-0 w-full h-full block text-left cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
            >
              <img
                src={thumbnailSrc}
                alt={video.title}
                loading={priority ? 'eager' : 'lazy'}
                decoding="async"
                fetchPriority={priority ? 'high' : 'auto'}
                referrerPolicy="no-referrer"
                onLoad={handleImageLoad}
                onError={() => {
                  if (!useFallbackThumb) {
                    setUseFallbackThumb(true);
                  }
                }}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/50 via-slate-950/15 to-transparent transition-opacity duration-200 group-hover:from-slate-950/60" />
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="w-16 h-12 sm:w-20 sm:h-14 rounded-2xl bg-red-600/95 group-hover:bg-red-600 group-hover:scale-105 text-white shadow-2xl flex items-center justify-center transition-all duration-200">
                  <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-current ml-0.5" />
                </span>
              </div>
              <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-md bg-slate-950/75 text-white text-xs font-medium backdrop-blur-xs">
                Klik for at afspille
              </span>
            </button>
          )}
        </div>

        <h2 className="text-2xl font-bold text-slate-900 mb-3">{video.title}</h2>
        <p className="text-slate-600 leading-relaxed mb-6 whitespace-pre-line">
          {video.description}
        </p>
      </div>

      <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
        <a
          href={getYouTubeWatchUrl(video.youtubeId)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-brand font-medium hover:underline text-sm"
        >
          <Youtube className="w-4 h-4 text-red-600" />
          Åbn i YouTube
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
}
