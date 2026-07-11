/**
 * Coalesces frequent progress snapshots into throttled message edits, so a fast
 * stream of updates becomes at most one Telegram edit per interval (Telegram
 * rate-limits edits). Always converges on the latest text via a trailing flush.
 */
export class ProgressEditor {
  private queuedText = '';
  private sentText = '';
  private lastEditAt = 0;
  private timer: NodeJS.Timeout | undefined;

  constructor(
    private readonly edit: (text: string) => Promise<void>,
    private readonly minIntervalMs = 1200,
  ) {}

  push(text: string): void {
    if (text === this.queuedText) return;
    this.queuedText = text;
    const since = Date.now() - this.lastEditAt;
    if (since >= this.minIntervalMs) {
      void this.doEdit();
    } else if (!this.timer) {
      this.timer = setTimeout(() => {
        this.timer = undefined;
        void this.doEdit();
      }, this.minIntervalMs - since);
    }
  }

  async flush(): Promise<void> {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = undefined;
    }
    await this.doEdit();
  }

  private async doEdit(): Promise<void> {
    this.lastEditAt = Date.now();
    if (this.queuedText === this.sentText) return;
    this.sentText = this.queuedText;
    try {
      await this.edit(this.sentText);
    } catch {
      // ignore "message is not modified" and transient rate-limit errors
    }
  }
}
