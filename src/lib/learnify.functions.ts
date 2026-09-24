import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type UnderstandingLevel = "beginner" | "basic" | "intermediate" | "advanced";

const levelEnum = z.enum(["beginner", "basic", "intermediate", "advanced"]);

const levelGuidance: Record<UnderstandingLevel, string> = {
  beginner:
    "Use very simple everyday language, short sentences, tiny concrete examples and no jargon. Explain any term you must use.",
  basic:
    "Use simple language with slightly more detail, step-by-step examples and gentle reminders of the fundamentals.",
  intermediate:
    "Go deeper, use practical real-world examples, mention common pitfalls and compare approaches.",
  advanced:
    "Be precise and technical, include edge cases, performance/design considerations and challenging examples.",
};

function fail(error: unknown): never {
  const message =
    error instanceof Error ? error.message : "Something went wrong with the AI request.";
  throw new Error(message);
}

/* ------------------------------------------------------------------ */
/* Study material -> learning plan                                     */
/* ------------------------------------------------------------------ */

export const analyzeMaterial = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        topic: z.string().min(1).max(200),
        content: z.string().max(20000).default(""),
        level: levelEnum.default("beginner"),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { callAIJson } = await import("./ai.server");
    try {
      return await callAIJson<{
        summary: string;
        key_concepts: string[];
        plan: Array<{ step: string; detail: string }>;
      }>({
        system:
          "You are Learnify AI, a study coach that turns raw study material into a clear learning plan for a student.",
        prompt: `Topic: ${data.topic}
Student level: ${data.level}
Study material (may be empty, then use your own knowledge of the topic):
"""${data.content.slice(0, 12000)}"""

Return JSON: { "summary": string (3-5 sentences), "key_concepts": string[] (4-8 short concept names), "plan": [{ "step": string, "detail": string }] (4-6 ordered steps) }`,
      });
    } catch (error) {
      fail(error);
    }
  });

/* ------------------------------------------------------------------ */
/* Personalized explanation                                            */
/* ------------------------------------------------------------------ */

export const generateExplanation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        topic: z.string().min(1).max(200),
        level: levelEnum.default("beginner"),
        weakConcepts: z.array(z.string().max(120)).max(12).default([]),
        material: z.string().max(12000).default(""),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { callAIText } = await import("./ai.server");
    try {
      const text = await callAIText({
        system: `You are Learnify AI, a patient personal tutor. ${levelGuidance[data.level]}`,
        prompt: `Explain the topic "${data.topic}" for a ${data.level} student.
${
  data.weakConcepts.length
    ? `Focus mainly on these weak areas: ${data.weakConcepts.join(", ")}. Spend most of the explanation there.`
    : "Cover the core ideas the student needs first."
}
${data.material ? `Use this study material as context:\n"""${data.material.slice(0, 8000)}"""` : ""}

Write in markdown with short sections, small examples and a final "Quick recap" list of 3 bullets. Keep it under 600 words.`,
      });
      return { explanation: text };
    } catch (error) {
      fail(error);
    }
  });

/* ------------------------------------------------------------------ */
/* Quiz generation (adaptive aware)                                    */
/* ------------------------------------------------------------------ */

const questionSchema = z.object({
  prompt: z.string(),
  options: z.array(z.string()).min(2),
  correct_index: z.number().int().min(0),
  explanation: z.string().default(""),
  difficulty: z.string().default("easy"),
  concept: z.string().default(""),
});

export const generateQuiz = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        topic: z.string().min(1).max(200),
        count: z.number().int().min(3).max(15).default(5),
        difficulty: z.enum(["easy", "medium", "hard", "mixed", "adaptive"]).default("mixed"),
        level: levelEnum.default("beginner"),
        focusConcepts: z.array(z.string().max(120)).max(12).default([]),
        material: z.string().max(8000).default(""),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { callAIJson } = await import("./ai.server");

    const adaptiveNote =
      data.difficulty === "adaptive"
        ? `This is an ADAPTIVE quiz. The student's current level is ${data.level}. ${
            data.level === "beginner" || data.level === "basic"
              ? "Keep questions easier and rebuild the weak fundamentals, adding short hints in the explanations."
              : "Increase the challenge and include a couple of advanced application questions."
          }`
        : `Difficulty requested: ${data.difficulty}.`;

    try {
      const result = await callAIJson<{ questions: unknown[] }>({
        system:
          "You are Learnify AI, an exam setter that writes fair multiple-choice questions with exactly one correct option.",
        prompt: `Create ${data.count} multiple-choice questions on "${data.topic}".
${adaptiveNote}
${
  data.focusConcepts.length
    ? `At least half of the questions must target these weak concepts: ${data.focusConcepts.join(", ")}.`
    : ""
}
${data.material ? `Base them on this material:\n"""${data.material.slice(0, 6000)}"""` : ""}

Return JSON: { "questions": [ { "prompt": string, "options": string[] (exactly 4), "correct_index": number (0-3), "explanation": string (why the right answer is right, 1-3 sentences), "difficulty": "easy"|"medium"|"hard", "concept": string (short concept name this question tests) } ] }`,
      });

      const questions = z.array(questionSchema).parse(result.questions ?? []);
      return {
        questions: questions.map((q, i) => ({
          ...q,
          position: i,
          correct_index: Math.min(q.correct_index, q.options.length - 1),
        })),
      };
    } catch (error) {
      fail(error);
    }
  });

/* ------------------------------------------------------------------ */
/* Performance analysis                                                */
/* ------------------------------------------------------------------ */

export const analyzePerformance = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        topic: z.string().min(1).max(200),
        score: z.number().int().min(0),
        total: z.number().int().min(1),
        answers: z
          .array(
            z.object({
              question: z.string().max(600),
              concept: z.string().max(120).default(""),
              difficulty: z.string().max(30).default("easy"),
              chosen: z.string().max(400).default(""),
              correct: z.string().max(400).default(""),
              isCorrect: z.boolean(),
            }),
          )
          .max(30),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { callAIJson } = await import("./ai.server");
    try {
      const result = await callAIJson<{
        understanding_level: string;
        summary: string;
        strengths: string[];
        weak_concepts: string[];
        next_steps: string[];
      }>({
        system:
          "You are Learnify AI, a learning analyst. You classify a student's understanding and name their weak concepts precisely.",
        prompt: `Topic: ${data.topic}
Score: ${data.score}/${data.total}
Answers:
${data.answers
  .map(
    (a, i) =>
      `${i + 1}. [${a.difficulty}] concept: ${a.concept || "general"} | ${
        a.isCorrect ? "CORRECT" : `WRONG (chose "${a.chosen}", correct "${a.correct}")`
      } | Q: ${a.question}`,
  )
  .join("\n")}

Return JSON: { "understanding_level": "beginner"|"basic"|"intermediate"|"advanced", "summary": string (2-4 sentences addressed to the student, e.g. "You understand what a function is, but parameters are unclear."), "strengths": string[] (concepts the student handled well), "weak_concepts": string[] (2-5 precise concept names to fix next), "next_steps": string[] (2-4 short actions) }`,
      });

      const level = (["beginner", "basic", "intermediate", "advanced"] as const).includes(
        result.understanding_level as UnderstandingLevel,
      )
        ? (result.understanding_level as UnderstandingLevel)
        : "beginner";

      return {
        understanding_level: level,
        summary: result.summary ?? "",
        strengths: result.strengths ?? [],
        weak_concepts: result.weak_concepts ?? [],
        next_steps: result.next_steps ?? [],
      };
    } catch (error) {
      fail(error);
    }
  });

/* ------------------------------------------------------------------ */
/* Flashcards                                                          */
/* ------------------------------------------------------------------ */

export const generateFlashcards = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        topic: z.string().min(1).max(200),
        count: z.number().int().min(3).max(20).default(8),
        level: levelEnum.default("beginner"),
        concepts: z.array(z.string().max(120)).max(12).default([]),
        material: z.string().max(8000).default(""),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { callAIJson } = await import("./ai.server");
    try {
      const result = await callAIJson<{
        cards: Array<{ front: string; back: string; difficulty?: string; concept?: string }>;
      }>({
        system: `You are Learnify AI, creating study flashcards. ${levelGuidance[data.level]}`,
        prompt: `Create ${data.count} flashcards for "${data.topic}".
${data.concepts.length ? `Prioritise these weak concepts: ${data.concepts.join(", ")}.` : ""}
${data.material ? `Material:\n"""${data.material.slice(0, 6000)}"""` : ""}

Return JSON: { "cards": [ { "front": string (a question or prompt), "back": string (a clear answer, max 45 words), "difficulty": "easy"|"medium"|"hard", "concept": string } ] }`,
      });
      return { cards: result.cards ?? [] };
    } catch (error) {
      fail(error);
    }
  });

/* ------------------------------------------------------------------ */
/* Personalized video (script + render)                                */
/* ------------------------------------------------------------------ */

export const generateVideoLesson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        topic: z.string().min(1).max(200),
        level: levelEnum.default("beginner"),
        weakConcepts: z.array(z.string().max(120)).max(8).default([]),
        reason: z.string().max(400).default(""),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { callAIJson } = await import("./ai.server");
    const { renderVideo } = await import("./video.server");

    let script: { title: string; script: string; practice_question: string };
    try {
      script = await callAIJson<{ title: string; script: string; practice_question: string }>({
        system: `You are Learnify AI, writing a narrated script for a short personalized educational video. ${levelGuidance[data.level]} The narration must sound natural when read aloud.`,
        prompt: `Write a 2-4 minute narration script for a ${data.level} student studying "${data.topic}".
It must explain ONLY these weak concepts: ${
          data.weakConcepts.length ? data.weakConcepts.join(", ") : data.topic
        }.
Structure: friendly opening, one concept at a time with a tiny concrete example, a visual description cue in square brackets where a diagram or code would appear, a short recap, and end by asking one practice question.

Return JSON: { "title": string (short video title), "script": string (the full narration, 320-600 words, plain text with paragraph breaks), "practice_question": string }`,
      });
    } catch (error) {
      fail(error);
    }

    const render = await renderVideo({ title: script.title, script: script.script });

    return {
      title: script.title,
      script: `${script.script}\n\nPractice question: ${script.practice_question}`,
      practiceQuestion: script.practice_question,
      reason:
        data.reason ||
        `Generated because your recent quiz showed weak understanding of ${
          data.weakConcepts.join(", ") || data.topic
        }.`,
      provider: render.provider,
      status: render.status,
      videoUrl: render.videoUrl,
      message: render.message,
    };
  });

/* ------------------------------------------------------------------ */
/* Rendered video: script -> scenes -> narration + images              */
/* ------------------------------------------------------------------ */

export type VideoScene = { heading: string; narration: string; image_prompt: string };

export const planVideoScenes = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ title: z.string().min(1).max(300), script: z.string().min(20).max(12000) }).parse(input),
  )
  .handler(async ({ data }) => {
    const { callAIJson } = await import("./ai.server");
    try {
      const result = await callAIJson<{ scenes: VideoScene[] }>({
        system:
          "You are a video editor turning a narration script into scenes for a simple educational slideshow video.",
        prompt: `Video title: ${data.title}
Script:
"""${data.script}"""

Split the script into 4 to 7 sequential scenes. Keep the narration faithful to the script (you may lightly tidy it and must remove any [bracketed visual cues] from narration). Each scene narration 30-110 words.
Return JSON: { "scenes": [{ "heading": string (max 6 words, on-screen title), "narration": string, "image_prompt": string (a concrete visual description for an illustration of this scene, no text in image) }] }`,
      });
      const scenes = (result.scenes ?? [])
        .filter((s) => s && typeof s.narration === "string" && s.narration.trim().length > 0)
        .slice(0, 8)
        .map((s) => ({
          heading: String(s.heading ?? "").slice(0, 80),
          narration: s.narration.trim().slice(0, 1200),
          image_prompt: String(s.image_prompt ?? s.heading ?? data.title).slice(0, 600),
        }));
      if (scenes.length === 0) throw new Error("Could not split the script into scenes. Please try again.");
      return { scenes };
    } catch (error) {
      fail(error);
    }
  });

export const generateSceneMedia = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({ narration: z.string().min(1).max(1500), imagePrompt: z.string().min(1).max(800) })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { generateNarration, generateSceneImage } = await import("./media.server");
    try {
      const [audio, image] = await Promise.all([
        generateNarration(data.narration),
        generateSceneImage(data.imagePrompt),
      ]);
      return { audioBase64: audio, audioMime: "audio/wav", imageBase64: image, imageMime: "image/jpeg" };
    } catch (error) {
      fail(error);
    }
  });

/* ------------------------------------------------------------------ */
/* Recommendations                                                     */
/* ------------------------------------------------------------------ */

export const generateRecommendations = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        level: levelEnum.default("beginner"),
        recentScores: z
          .array(z.object({ topic: z.string().max(200), percentage: z.number() }))
          .max(20)
          .default([]),
        weakConcepts: z.array(z.string().max(120)).max(20).default([]),
        strongTopics: z.array(z.string().max(200)).max(20).default([]),
        videosGenerated: z.number().int().min(0).default(0),
        difficultFlashcards: z.number().int().min(0).default(0),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { callAIJson } = await import("./ai.server");
    try {
      const result = await callAIJson<{
        recommendations: Array<{
          title: string;
          body: string;
          action_label?: string;
          action_route?: string;
          priority?: number;
        }>;
      }>({
        system:
          "You are Learnify AI, a study planner. You give short, concrete next actions a student can do today.",
        prompt: `Student level: ${data.level}
Recent quiz scores: ${
          data.recentScores.map((s) => `${s.topic} ${s.percentage}%`).join(", ") || "none yet"
        }
Weak concepts: ${data.weakConcepts.join(", ") || "none recorded"}
Strong topics: ${data.strongTopics.join(", ") || "none recorded"}
Personalized videos generated: ${data.videosGenerated}
Flashcards marked difficult: ${data.difficultFlashcards}

Return JSON: { "recommendations": [ { "title": string (max 70 chars, an action like "Revise Python parameters first"), "body": string (1-2 sentences why), "action_label": string (2-3 words), "action_route": one of "/study" | "/quiz" | "/flashcards" | "/videos" | "/progress", "priority": 1-5 (1 = do first) } ] } with 3-5 items ordered by priority.`,
      });
      return { recommendations: result.recommendations ?? [] };
    } catch (error) {
      fail(error);
    }
  });
