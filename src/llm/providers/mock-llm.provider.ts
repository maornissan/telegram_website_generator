import type { LlmMessage, LlmProvider } from '../llm.types';

/**
 * Offline provider. It never invents structured data — agents always pass a
 * deterministic fallback to `LlmService.json()`, and `LlmService` short-circuits
 * to that fallback whenever the active provider is not "real". `complete()` here
 * just echoes a short acknowledgement for any free-text use.
 */
export class MockLlmProvider implements LlmProvider {
  readonly name = 'mock';
  readonly isReal = false;

  complete(messages: LlmMessage[]): Promise<string> {
    const last = [...messages].reverse().find((m) => m.role === 'user');
    return Promise.resolve(
      `MOCK_LLM_RESPONSE: ${(last?.content ?? '').slice(0, 80)}`,
    );
  }
}
