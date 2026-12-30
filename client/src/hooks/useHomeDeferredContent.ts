import { useEffect, useRef, useState } from 'react';

export function useHomeDeferredContent() {
  const [deferredContentReady, setDeferredContentReady] = useState(import.meta.env.MODE === 'test');
  const [showDeferredContent, setShowDeferredContent] = useState(false);
  const deferredContentRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (deferredContentReady || typeof window === 'undefined') return;

    const markReady = () => setDeferredContentReady(true);

    if (document.readyState === 'complete') {
      markReady();
      return;
    }

    window.addEventListener('load', markReady, { once: true });
    return () => window.removeEventListener('load', markReady);
  }, [deferredContentReady]);

  useEffect(() => {
    if (showDeferredContent || !deferredContentReady) return;

    if (import.meta.env.MODE === 'test') {
      setShowDeferredContent(true);
      return;
    }

    const target = deferredContentRef.current;
    if (!target) return;

    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      setShowDeferredContent(true);
      observer.disconnect();
    }, {
      rootMargin: '120px 0px',
    });

    observer.observe(target);

    return () => {
      observer.disconnect();
    };
  }, [deferredContentReady, showDeferredContent]);

  return { deferredContentRef, showDeferredContent };
}
