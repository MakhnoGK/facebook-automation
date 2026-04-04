import type { RawArticle } from '../types';

export interface INewsCollector {
  readonly sourceName: string;
  collect(): Promise<RawArticle[]>;
}
