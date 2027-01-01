export function buildLineShareUrl(url: string, text?: string): string {
  const message = text ? `${text} ${url}` : url;
  return `https://line.me/R/msg/text/?${encodeURIComponent(message)}`;
}
