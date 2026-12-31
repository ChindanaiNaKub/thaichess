import { useTranslation } from '../lib/i18n';

interface ShareLinkButtonProps {
  url: string;
  title?: string;
  text?: string;
  compact?: boolean;
  className?: string;
}

function buildLineShareUrl(url: string, text?: string): string {
  const message = text ? `${text} ${url}` : url;
  return `https://line.me/R/msg/text/?${encodeURIComponent(message)}`;
}

export default function ShareLinkButton({ url, title, text, compact = false, className = '' }: ShareLinkButtonProps) {
  const { t } = useTranslation();

  const handleShare = async () => {
    const absoluteUrl = new URL(url, window.location.origin).toString();

    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ url: absoluteUrl, title, text });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }

    window.open(buildLineShareUrl(absoluteUrl, text), '_blank', 'noopener,noreferrer,width=600,height=600');
  };

  return (
    <button
      type="button"
      onClick={() => void handleShare()}
      className={`ui-btn-secondary shrink-0 ${compact ? 'rounded px-2 py-1 text-micro' : 'px-4 py-2 text-sm font-semibold'} ${className}`.trim()}
    >
      {t('common.share_link')}
    </button>
  );
}
