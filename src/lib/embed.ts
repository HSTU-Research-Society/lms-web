export function extractYouTubeVideoId(raw: string): string | null {
  const input = raw.trim();
  if (!input) return null;

  try {
    const url = new URL(input);
    const host = url.hostname.replace(/^www\./, "");

    if (host === "youtu.be") {
      return url.pathname.slice(1).split("/")[0] || null;
    }

    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "youtube-nocookie.com"
    ) {
      if (url.pathname === "/watch") {
        return url.searchParams.get("v");
      }
      if (
        url.pathname.startsWith("/embed/") ||
        url.pathname.startsWith("/shorts/") ||
        url.pathname.startsWith("/live/")
      ) {
        return url.pathname.split("/")[2] || null;
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function normalizeVideoUrl(raw: string): string {
  const input = raw.trim();
  if (!input) return "";

  const videoId = extractYouTubeVideoId(input);
  if (videoId) {
    return `https://www.youtube-nocookie.com/embed/${videoId}`;
  }

  return input;
}

export function normalizeGoogleFormUrl(raw: string): { formUrl: string; formId: string } {
  const input = raw.trim();
  if (!input) return { formUrl: "", formId: "" };

  try {
    const url = new URL(input);
    const match = url.pathname.match(/\/forms\/d\/(?:e\/)?([^/]+)/);
    const formId = match ? match[1] : "";

    if (url.pathname.endsWith("/edit")) {
      url.pathname = url.pathname.replace(/\/edit$/, "/viewform");
    }
    url.searchParams.set("embedded", "true");
    return { formUrl: url.toString(), formId };
  } catch {
    return { formUrl: input, formId: "" };
  }
}
