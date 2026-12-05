import type { LoggerService } from '@nestjs/common';
import { Injectable } from '@nestjs/common';
import { requestContext } from './request-context.js';

type Level = 'log' | 'error' | 'warn' | 'debug' | 'verbose' | 'fatal';

/** JSON line logger used by Nest and the HTTP request middleware. */
@Injectable()
export class StructuredLogger implements LoggerService {
  log(message: unknown, ...params: unknown[]) {
    this.write('log', message, params);
  }
  error(message: unknown, ...params: unknown[]) {
    this.write('error', message, params);
  }
  warn(message: unknown, ...params: unknown[]) {
    this.write('warn', message, params);
  }
  debug(message: unknown, ...params: unknown[]) {
    this.write('debug', message, params);
  }
  verbose(message: unknown, ...params: unknown[]) {
    this.write('verbose', message, params);
  }
  fatal(message: unknown, ...params: unknown[]) {
    this.write('fatal', message, params);
  }

  private write(level: Level, message: unknown, params: unknown[]) {
    const context =
      typeof params.at(-1) === 'string' ? (params.at(-1) as string) : undefined;
    const requestId = requestContext.getStore()?.requestId;
    const record = {
      timestamp: new Date().toISOString(),
      level,
      message:
        message instanceof Error
          ? `${message.name}: ${message.message}`
          : message,
      ...(context ? { context } : {}),
      ...(requestId ? { requestId } : {}),
    };
    const output = `${JSON.stringify(record)}\n`;
    if (level === 'error' || level === 'fatal') process.stderr.write(output);
    else process.stdout.write(output);
  }
}
