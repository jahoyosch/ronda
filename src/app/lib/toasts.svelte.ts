export interface Toast {
  id: number;
  text: string;
  action?: { label: string; run: () => void };
  tone?: 'info' | 'error';
}

class Toasts {
  items = $state<Toast[]>([]);
  private n = 0;

  show(text: string, opts: Omit<Toast, 'id' | 'text'> & { ms?: number } = {}) {
    const id = ++this.n;
    this.items = [...this.items.slice(-2), { id, text, action: opts.action, tone: opts.tone }];
    setTimeout(() => this.dismiss(id), opts.ms ?? (opts.action ? 8000 : 4000));
    return id;
  }

  dismiss(id: number) {
    this.items = this.items.filter((t) => t.id !== id);
  }
}

export const toasts = new Toasts();
