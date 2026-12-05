import { Injectable } from '@nestjs/common';

type HttpMetric = { method: string; status: number; count: number; totalMs: number; maxMs: number };

/** Per-process aggregates only; no paths, identities, or request data are retained. */
@Injectable()
export class RequestMetrics {
  private readonly http = new Map<string, HttpMetric>();
  private readonly counters = new Map<string, number>();

  recordHttp(method: string, status: number, durationMs: number) {
    const key = `${method}:${status}`;
    const item = this.http.get(key) ?? { method, status, count: 0, totalMs: 0, maxMs: 0 };
    item.count++;
    item.totalMs += durationMs;
    item.maxMs = Math.max(item.maxMs, durationMs);
    this.http.set(key, item);
  }

  increment(name: string) {
    this.counters.set(name, (this.counters.get(name) ?? 0) + 1);
  }

  snapshot() {
    return {
      uptimeSeconds: Math.floor(process.uptime()),
      requests: [...this.http.values()],
      counters: Object.fromEntries(this.counters),
    };
  }
}
