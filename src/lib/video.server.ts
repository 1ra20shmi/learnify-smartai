/**
 * Video provider service.
 *
 * Swappable video backend. If a provider key is configured the script is sent
 * for rendering; otherwise the app degrades gracefully to a script-only lesson
 * and never throws.
 */

export type VideoRenderResult = {
  provider: string;
  status: "ready" | "processing" | "script_only" | "failed";
  videoUrl: string | null;
  message: string | null;
};

export async function renderVideo(params: {
  title: string;
  script: string;
}): Promise<VideoRenderResult> {
  const heygenKey = process.env["HEYGEN_API_KEY"];

  if (!heygenKey) {
    return {
      provider: "script-only",
      status: "script_only",
      videoUrl: null,
      message:
        "Video generation is not configured. Your personalized lesson script is shown below instead.",
    };
  }

  try {
    const res = await fetch("https://api.heygen.com/v2/video/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Api-Key": heygenKey,
      },
      body: JSON.stringify({
        title: params.title,
        caption: true,
        dimension: { width: 1280, height: 720 },
        video_inputs: [
          {
            character: {
              type: "avatar",
              avatar_id: process.env["HEYGEN_AVATAR_ID"] ?? "Daisy-inskirt-20220818",
              avatar_style: "normal",
            },
            voice: {
              type: "text",
              input_text: params.script.slice(0, 4500),
              voice_id: process.env["HEYGEN_VOICE_ID"] ?? "1bd001e7e50f421d891986aad5158bc8",
            },
          },
        ],
      }),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return {
        provider: "heygen",
        status: "failed",
        videoUrl: null,
        message: `Video rendering failed (${res.status}). Your lesson script is shown below. ${text.slice(0, 160)}`,
      };
    }

    const json = (await res.json()) as { data?: { video_id?: string; video_url?: string } };
    const videoId = json.data?.video_id ?? null;

    return {
      provider: "heygen",
      status: json.data?.video_url ? "ready" : "processing",
      videoUrl: json.data?.video_url ?? null,
      message: json.data?.video_url
        ? null
        : `Your video is rendering${videoId ? ` (job ${videoId})` : ""}. The lesson script is ready to read now.`,
    };
  } catch (error) {
    return {
      provider: "heygen",
      status: "failed",
      videoUrl: null,
      message: `Video service unavailable: ${
        error instanceof Error ? error.message : "unknown error"
      }. Your lesson script is shown below.`,
    };
  }
}
