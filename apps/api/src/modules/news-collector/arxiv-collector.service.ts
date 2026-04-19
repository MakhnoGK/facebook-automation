import { Injectable } from '@nestjs/common';
import type { INewsCollector, RawArticle } from '@facebook-automation/shared';

const ARXIV_QUERY_URL =
  'https://export.arxiv.org/api/query?search_query=cat:cs.AI%20OR%20cat:cs.LG%20OR%20cat:cs.CL%20OR%20cat:astro-ph.GA&sortBy=submittedDate&sortOrder=descending&max_results=20';

@Injectable()
export class ArxivCollectorService implements INewsCollector {
  readonly sourceName = 'arxiv';

  async collect(): Promise<RawArticle[]> {
    const response = await fetch(ARXIV_QUERY_URL, {
      headers: {
        'user-agent': 'fb-automation-bot/1.0',
      },
    });

    if (!response.ok) {
      throw new Error(`arXiv request failed with HTTP ${response.status}`);
    }

    const xml = await response.text();
    const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/gmu)];

    return entries
      .map((match) => match[1])
      .map(parseEntry)
      .filter((entry): entry is RawArticle => entry !== null);
  }
}

const parseEntry = (entryXml: string): RawArticle | null => {
  const sourceUrl = extractXmlValue(entryXml, 'id');
  const sourceTitle = extractXmlValue(entryXml, 'title')
    .replace(/\s+/gu, ' ')
    .trim()
    .slice(0, 500);
  const rawContent = extractXmlValue(entryXml, 'summary').trim().slice(0, 8000);
  const publishedAt = extractXmlValue(entryXml, 'published');

  if (sourceUrl === '' || sourceTitle === '' || publishedAt === '') {
    return null;
  }

  const publishedDate = new Date(publishedAt);

  if (Number.isNaN(publishedDate.getTime())) {
    return null;
  }

  return {
    sourceUrl,
    sourceTitle,
    sourceName: 'arxiv',
    rawContent,
    publishedAt: publishedDate,
  };
};

const extractXmlValue = (xml: string, tagName: string): string => {
  const match = xml.match(new RegExp(`<${tagName}>([\\s\\S]*?)</${tagName}>`, 'u'));

  if (match === null) {
    return '';
  }

  return decodeXmlEntities(match[1]);
};

const decodeXmlEntities = (value: string): string =>
  value
    .replace(/&lt;/gu, '<')
    .replace(/&gt;/gu, '>')
    .replace(/&quot;/gu, '"')
    .replace(/&apos;/gu, "'")
    .replace(/&amp;/gu, '&');
