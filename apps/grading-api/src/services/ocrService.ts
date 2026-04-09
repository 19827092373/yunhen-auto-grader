export interface OcrResult {
  rawText: string;
  segments: string[];
  provider: "debug" | "svg" | "empty" | "llm_visual";
}

function decodeSvgDataUrl(imageBase64: string): string | null {
  if (!imageBase64.startsWith("data:image/svg+xml")) {
    return null;
  }

  const [, payload = ""] = imageBase64.split(",", 2);
  if (!payload) {
    return null;
  }

  if (imageBase64.includes(";base64,")) {
    return Buffer.from(payload, "base64").toString("utf8");
  }

  return decodeURIComponent(payload);
}

function stripTags(text: string): string {
  return text.replace(/<[^>]+>/g, "").trim();
}

function extractSvgTextSegments(svgSource: string): string[] {
  const segments = Array.from(svgSource.matchAll(/<text\b[^>]*>(.*?)<\/text>/gms)).map((match) =>
    stripTags(match[1] ?? ""),
  );

  return segments.filter(Boolean);
}

export async function recognizeTextFromImage(
  imageBase64: string,
  options?: {
    debugAnswerText?: string;
  },
): Promise<OcrResult> {
  if (options?.debugAnswerText) {
    return {
      rawText: options.debugAnswerText,
      segments: [options.debugAnswerText],
      provider: "debug",
    };
  }

  const svgSource = decodeSvgDataUrl(imageBase64);
  if (svgSource) {
    const segments = extractSvgTextSegments(svgSource);
    return {
      rawText: segments.join("\n"),
      segments,
      provider: "svg",
    };
  }

  return {
    rawText: "",
    segments: [],
    provider: "empty",
  };
}
