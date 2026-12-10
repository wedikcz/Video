/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';

interface LazyImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  wrapperClassName?: string;
}

export const LazyImage: React.FC<LazyImageProps> = ({
  src,
  alt,
  className = '',
  wrapperClassName = 'w-full h-full',
  ...rest
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: '200px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [src]);

  return (
    <div ref={containerRef} className={`relative overflow-hidden ${wrapperClassName}`}>
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-zinc-900/70 animate-pulse"
        />
      )}
      {inView && (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(true)}
          className={`${className} transition-opacity duration-300 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
          {...rest}
        />
      )}
    </div>
  );
};

interface LazyVideoProps extends React.VideoHTMLAttributes<HTMLVideoElement> {
  src: string;
  poster?: string;
  priority?: boolean;
  videoRef?: React.RefObject<HTMLVideoElement | null>;
}

export const LazyVideo: React.FC<LazyVideoProps> = ({
  src,
  poster,
  priority = false,
  videoRef,
  className = '',
  children,
  ...rest
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const [shouldMountSrc, setShouldMountSrc] = useState(priority);

  useEffect(() => {
    if (priority) {
      setShouldMountSrc(true);
      return;
    }
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShouldMountSrc(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldMountSrc(true);
          observer.disconnect();
        }
      },
      { rootMargin: '240px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [priority, src]);

  return (
    <div ref={hostRef} className="w-full h-full flex items-center justify-center nexus-media-stage">
      <video
        ref={videoRef}
        src={shouldMountSrc ? src : undefined}
        poster={poster}
        preload={shouldMountSrc ? 'metadata' : 'none'}
        playsInline
        className={className}
        {...rest}
      >
        {shouldMountSrc ? children : null}
      </video>
    </div>
  );
};
