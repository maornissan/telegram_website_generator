import JSON5 from 'json5';

/**
 * Lenient parse: strict JSON first, then JSON5 as a repair pass. JSON5 tolerates
 * the syntax LLMs most often slip on — trailing commas, single-quoted strings,
 * and unquoted keys — which strict `JSON.parse` rejects (e.g. "Expected
 * double-quoted property name").
 */
function parseLenient<T>(text: string): T {
  try {
    return JSON.parse(text) as T;
  } catch {
    return JSON5.parse<T>(text);
  }
}

/**
 * Best-effort extraction of a JSON value from an LLM completion. Handles
 * ```json fences, leading prose, and trailing commentary by isolating the
 * outermost {...} or [...] block, and recovers from minor JSON syntax errors
 * via a JSON5 repair pass.
 */
export function extractJson<T = unknown>(raw: string): T {
  if (!raw) throw new Error('empty completion');

  let text = raw.trim();

  // Strip code fences.
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) text = fence[1].trim();

  // Direct parse (strict, then lenient).
  try {
    return parseLenient<T>(text);
  } catch {
    // fall through to bracket isolation
  }

  const firstObj = text.indexOf('{');
  const firstArr = text.indexOf('[');
  let start = -1;
  let open = '{';
  let close = '}';
  if (firstArr !== -1 && (firstObj === -1 || firstArr < firstObj)) {
    start = firstArr;
    open = '[';
    close = ']';
  } else if (firstObj !== -1) {
    start = firstObj;
  }
  if (start === -1) throw new Error('no JSON found in completion');

  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    // Track string state so braces inside string values don't skew the depth.
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) {
        return parseLenient<T>(text.slice(start, i + 1));
      }
    }
  }
  throw new Error('unbalanced JSON in completion');
}
