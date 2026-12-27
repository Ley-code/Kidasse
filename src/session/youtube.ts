/** The 11-character video id from a YouTube link, or null. */
export function youtubeId(link: string): string | null {
  const match = link.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:\S*&)?v=|embed\/|live\/|shorts\/))([\w-]{11})(?![\w-])/,
  );
  return match?.[1] ?? null;
}
