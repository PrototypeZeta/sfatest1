export const DEFAULT_GEMINI_MODEL = 'gemini-3.8-flash';

export function getGeminiModel(): string {
  return process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
}

/**
 * Use low-latency thinking settings compatible with both Gemini 3/4 (thinkingLevel)
 * and legacy Gemini 2.5 models (thinkingBudget).
 */
export function getFastThinkingConfig(model: string): Record<string, unknown> {
  if (model.includes('2.5')) {
    return { thinkingBudget: 0 };
  }
  return { thinkingLevel: 'low' };
}

interface GeminiPart {
  text?: string;
  thought?: boolean;
}

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: GeminiPart[];
    };
  }>;
}

export function extractGeminiText(data: unknown): string | null {
  const res = data as GeminiResponse | null;
  const parts = res?.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts) || parts.length === 0) return null;
  const answerPart = parts.find((p) => !p.thought && typeof p.text === 'string' && p.text.trim());
  const text = answerPart?.text ?? parts[0]?.text;
  return typeof text === 'string' && text.trim() ? text.trim() : null;
}
