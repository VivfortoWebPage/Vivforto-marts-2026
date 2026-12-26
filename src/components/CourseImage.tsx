import React, { useEffect, useState } from 'react';
import { BookOpen } from 'lucide-react';

interface CourseImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function CourseImage({ src, alt, className = '' }: CourseImageProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`bg-gradient-to-br from-slate-100 via-blue-50/70 to-slate-100 border border-slate-200 flex flex-col items-center justify-center p-6 text-center select-none ${className}`}
      >
        <BookOpen className="w-8 h-8 text-brand/60 mb-2" />
        <span className="text-sm font-medium text-slate-600 line-clamp-2 max-w-xs">
          {alt || 'Vivforto kursus'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
    />
  );
}
