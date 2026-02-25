import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { url } = await request.json();

    if (!url || typeof url !== "string") {
      return NextResponse.json(
        { error: "URL is required" },
        { status: 400 }
      );
    }

    // Validate URL
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(url);
    } catch {
      return NextResponse.json(
        { error: "Invalid URL" },
        { status: 400 }
      );
    }

    // Only allow http/https
    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
      return NextResponse.json(
        { error: "Only HTTP/HTTPS URLs are supported" },
        { status: 400 }
      );
    }

    // Fetch the page with a timeout
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    let html: string;
    try {
      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (compatible; FoodQR/1.0; +https://foodqr.app)",
        },
      });
      html = await response.text();
    } catch {
      return NextResponse.json(
        { error: "Failed to fetch URL" },
        { status: 502 }
      );
    } finally {
      clearTimeout(timeout);
    }

    // Extract metadata from HTML
    const title = extractTag(html, "title") || extractMeta(html, "og:title") || parsedUrl.hostname;
    const description = extractMeta(html, "og:description") || extractMeta(html, "description");
    const ogImage = extractMeta(html, "og:image");
    const favicon = extractFavicon(html, parsedUrl);

    return NextResponse.json({
      title: title.trim().slice(0, 200),
      description: description?.trim().slice(0, 500),
      ogImage: ogImage ? resolveUrl(ogImage, parsedUrl) : undefined,
      favicon: favicon ? resolveUrl(favicon, parsedUrl) : undefined,
    });
  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

function extractTag(html: string, tag: string): string | undefined {
  const match = html.match(new RegExp(`<${tag}[^>]*>([^<]+)</${tag}>`, "i"));
  return match?.[1];
}

function extractMeta(html: string, name: string): string | undefined {
  // Try property="..." first (og: tags), then name="..."
  const patterns = [
    new RegExp(`<meta[^>]*property=["']${name}["'][^>]*content=["']([^"']+)["']`, "i"),
    new RegExp(`<meta[^>]*content=["']([^"']+)["'][^>]*property=["']${name}["']`, "i"),
    new RegExp(`<meta[^>]*name=["']${name}["'][^>]*content=["']([^"']+)["']`, "i"),
    new RegExp(`<meta[^>]*content=["']([^"']+)["'][^>]*name=["']${name}["']`, "i"),
  ];

  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match?.[1]) return match[1];
  }
  return undefined;
}

function extractFavicon(html: string, baseUrl: URL): string {
  // Look for <link rel="icon" ...> or <link rel="shortcut icon" ...>
  const match = html.match(
    /<link[^>]*rel=["'](?:shortcut )?icon["'][^>]*href=["']([^"']+)["']/i
  );
  if (match?.[1]) return match[1];

  // Fallback to /favicon.ico
  return `${baseUrl.origin}/favicon.ico`;
}

function resolveUrl(path: string, baseUrl: URL): string {
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  if (path.startsWith("//")) return `${baseUrl.protocol}${path}`;
  if (path.startsWith("/")) return `${baseUrl.origin}${path}`;
  return `${baseUrl.origin}/${path}`;
}
