export const PRIMARY_GEMINI_MODEL = 'gemini-2.5-flash-lite';
export const FALLBACK_GEMINI_MODEL = 'gemini-3-flash-preview';

/**
 * Strips optional markdown code fences from a Gemini JSON response and parses it safely.
 */
export function parseGeminiJson(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    throw new Error('Empty response from Gemini model.');
  }
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

/**
 * Sanitizes and bounds untrusted user text before embedding into LLM prompts.
 */
export function sanitizePromptField(value, maxLength = 500) {
  return String(value ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/**
 * Calls the Gemini generateContent endpoint using `gemini-2.5-flash-lite`
 * and automatically falls back to `gemini-3-flash-preview` if HTTP 404 is returned.
 */
export async function callGeminiGenerateContent({ apiKey, body, onFallback }) {
  const models = [PRIMARY_GEMINI_MODEL, FALLBACK_GEMINI_MODEL];

  for (let i = 0; i < models.length; i += 1) {
    const model = models[i];
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }
    );

    if (response.status === 404 && i === 0) {
      if (typeof onFallback === 'function') {
        onFallback(PRIMARY_GEMINI_MODEL, FALLBACK_GEMINI_MODEL);
      }
      continue;
    }

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      throw new Error(
        `Gemini API HTTP ${response.status} (${model})${errText ? ` — ${errText.slice(0, 120)}` : ''}`
      );
    }

    const data = await response.json();
    return { data, modelUsed: model };
  }

  throw new Error('All configured Gemini models returned HTTP 404.');
}
