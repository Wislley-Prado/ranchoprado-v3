import { useState } from 'react';
import { Play } from 'lucide-react';
import { extractYouTubeId } from '@/hooks/useVideoSettings';

interface YouTubePlayerProps {
  videoUrl: string;
  title?: string;
  className?: string;
  hideCaption?: boolean;
}

export const YouTubePlayer = ({
  videoUrl,
  title = 'Vídeo',
  className = '',
  hideCaption = false,
}: YouTubePlayerProps) => {
  const [isPlaying, setIsPlaying] = useState(false);

  const isShorts = videoUrl.includes('/shorts/');
  const videoId = extractYouTubeId(videoUrl);

  if (!videoId) {
    return (
      <div className={`rounded-xl bg-muted flex items-center justify-center p-8 ${className}`}>
        <p className="text-muted-foreground">Vídeo inválido</p>
      </div>
    );
  }

  const thumbnailUrl = `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
  const embedUrl = `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1`;

  return (
    <div className={`relative w-full ${className}`}>
      <div
        className={
          isShorts
            ? 'relative overflow-hidden rounded-xl bg-slate-950 py-5 px-4 flex items-center justify-center'
            : ''
        }
      >
        {isShorts && !isPlaying && (
          <img
            src={thumbnailUrl}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-35 pointer-events-none select-none"
            onError={(e) => {
              e.currentTarget.src = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
            }}
          />
        )}

        <div
          className={`relative z-10 overflow-hidden rounded-xl shadow-2xl bg-black ${
            isShorts
              ? 'aspect-[9/16] w-full max-w-[320px] mx-auto ring-1 ring-white/15'
              : 'aspect-video w-full'
          }`}
        >
          {!isPlaying ? (
            <>
              <img
                src={thumbnailUrl}
                alt={title}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.src = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
                }}
              />

              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/20 to-black/20" />

              <button
                type="button"
                onClick={() => setIsPlaying(true)}
                className="absolute inset-0 flex flex-col items-center justify-center gap-3 group cursor-pointer"
                aria-label={`Reproduzir ${title}`}
              >
                <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-white/95 backdrop-blur-md flex items-center justify-center transform transition-all duration-300 group-hover:scale-110 group-hover:bg-white shadow-2xl ring-4 ring-white/25">
                  <Play className="w-7 h-7 md:w-8 md:h-8 text-slate-900 fill-slate-900 ml-1" />
                </div>
                <span className="text-xs font-semibold tracking-wide uppercase text-white bg-black/55 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/15">
                  Assistir vídeo
                </span>
              </button>

              {isShorts && (
                <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-md text-white px-2.5 py-1 rounded-full text-[11px] font-medium border border-white/15">
                  Vídeo vertical
                </div>
              )}
            </>
          ) : (
            <iframe
              src={embedUrl}
              title={title}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          )}
        </div>
      </div>

      {title && !isPlaying && !hideCaption && (
        <div className="mt-3">
          <h3 className="text-sm font-medium text-foreground">{title}</h3>
        </div>
      )}
    </div>
  );
};

// Componente simplificado para preview no admin
export const YouTubePreview = ({ videoUrl, className = '' }: { videoUrl: string; className?: string }) => {
  const isShorts = videoUrl.includes('/shorts/');
  const videoId = extractYouTubeId(videoUrl);

  if (!videoId) {
    return (
      <div className={`rounded-lg bg-muted flex items-center justify-center p-4 ${className}`}>
        <p className="text-sm text-muted-foreground">Preview não disponível</p>
      </div>
    );
  }

  const thumbnailUrl = `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`;

  return (
    <div className={`relative ${className}`}>
      <div
        className={`relative overflow-hidden rounded-lg border ${
          isShorts ? 'aspect-[9/16] max-w-[200px]' : 'aspect-video'
        }`}
      >
        <img src={thumbnailUrl} alt="Preview do vídeo" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
          <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center shadow">
            <Play className="w-5 h-5 text-slate-900 fill-slate-900 ml-0.5" />
          </div>
        </div>
        {isShorts && (
          <div className="absolute top-2 left-2 bg-black/65 text-white px-2 py-0.5 rounded text-xs font-medium">
            Shorts
          </div>
        )}
      </div>
    </div>
  );
};
