import { Injectable } from '@nestjs/common';

export type AwaitingInput = 'subject' | 'brandName' | 'brief' | 'country';

interface SessionState {
  awaiting?: AwaitingInput;
}

/** Tiny in-memory per-chat UI state (what free-text we're expecting next).
 *  All durable settings live in the database. */
@Injectable()
export class SessionStore {
  private readonly states = new Map<string, SessionState>();

  get(chatId: string): SessionState {
    return this.states.get(chatId) ?? {};
  }

  setAwaiting(chatId: string, awaiting: AwaitingInput): void {
    this.states.set(chatId, { awaiting });
  }

  clear(chatId: string): void {
    this.states.delete(chatId);
  }
}
