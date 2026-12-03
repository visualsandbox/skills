/**
 * The skill packs that work with the MCP tools alone, and so go into the
 * chat-client packages: the OpenAI plugin ZIP and the Claude directory folder.
 * The edit packs (crop, cut, speed, timeline, subtitles, download) run local
 * ffmpeg through the CLI, and `vsb` is the CLI guide, so none of them belongs
 * in a chat client.
 */
export const SHIPPED = [
  "vsb-setup",
  "vsb-product-photoshoot",
  "vsb-ugc-ad",
  "vsb-ad-variations",
  "vsb-animate-photo",
  "vsb-short-film",
  "vsb-talking-avatar",
  "vsb-clone-voice",
  "vsb-video-to-reels",
  "vsb-edit-video",
  "vsb-html-video",
  "vsb-social-post",
  "vsb-library-themes",
  "vsb-swap-motion",
  "vsb-feedback",
  "vsb-characters",
  "vsb-image",
  "vsb-image-prompting",
  "vsb-image-iteration",
  "vsb-nano-banana",
  "vsb-ugc-people",
  "vsb-video",
  "vsb-p-video",
  "vsb-p-video-prompting",
  "vsb-seedance",
  "vsb-seedance-prompting",
  "vsb-audio",
  "vsb-vector",
  "vsb-3d",
  "vsb-design",
];

// A link to a pack that is not shipped would open nothing, so it becomes
// plain text. Most of them point at `vsb`, the CLI guide.
const UNSHIPPED_LINK = /\[([^\]]+)\]\((?:\.\.\/)+([a-z0-9-]+)\/SKILL\.md[^)]*\)/g;

export function unlinkUnshipped(text: string): string {
  return text.replace(UNSHIPPED_LINK, (link, label, target) => (SHIPPED.includes(target) ? link : label));
}
