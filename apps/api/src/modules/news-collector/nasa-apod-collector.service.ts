import { Injectable } from '@nestjs/common';
import type { INewsCollector, RawArticle } from '@facebook-automation/shared';

interface NasaApodResponseItem {
  title?: string;
  date?: string;
  explanation?: string;
  media_type?: string;
  hdurl?: string;
  url?: string;
  copyright?: string;
}

@Injectable()
export class NasaApodCollectorService implements INewsCollector {
  readonly sourceName = 'nasa_apod';

  async collect(): Promise<RawArticle[]> {
    const apiKey = process.env['NASA_API_KEY']?.trim() || 'DEMO_KEY';
    const url = new URL('https://api.nasa.gov/planetary/apod');

    url.searchParams.set('api_key', apiKey);
    url.searchParams.set('count', '5');
    url.searchParams.set('thumbs', 'true');

    const response = await fetch(url, {
      headers: {
        'user-agent': 'fb-automation-bot/1.0',
      },
    });

    if (!response.ok) {
      throw new Error(`NASA APOD request failed with HTTP ${response.status}`);
    }

    const payload = (await response.json()) as NasaApodResponseItem[] | NasaApodResponseItem;
    const entries = Array.isArray(payload) ? payload : [payload];

    return entries
      .map(buildArticle)
      .filter((entry): entry is RawArticle => entry !== null);
  }
}

const buildArticle = (entry: NasaApodResponseItem): RawArticle | null => {
  const date = String(entry.date ?? '').trim();
  const sourceTitle = String(entry.title ?? '').trim().slice(0, 500);

  if (date === '' || sourceTitle === '') {
    return null;
  }

  const compactDate = date.replace(/-/gu, '').slice(2);
  const sourceUrl =
    compactDate !== ''
      ? `https://apod.nasa.gov/apod/ap${compactDate}.html`
      : String(entry.hdurl ?? entry.url ?? '').trim();

  if (sourceUrl === '') {
    return null;
  }

  const explanation = String(entry.explanation ?? '').trim();
  const mediaType = String(entry.media_type ?? 'image').trim();
  const mediaUrl = String(entry.hdurl ?? entry.url ?? '').trim();
  const copyright = String(entry.copyright ?? '').trim();
  let rawContent = `Title: ${sourceTitle}\n\nDate: ${date}\n\nMedia type: ${mediaType}`;

  if (mediaUrl !== '') {
    rawContent += `\n\nMedia URL: ${mediaUrl}`;
  }

  if (copyright !== '') {
    rawContent += `\n\nCopyright: ${copyright}`;
  }

  if (explanation !== '') {
    rawContent += `\n\n${explanation.slice(0, 7500)}`;
  }

  const publishedAt = new Date(`${date}T00:00:00.000Z`);

  if (Number.isNaN(publishedAt.getTime())) {
    return null;
  }

  return {
    sourceUrl,
    sourceTitle,
    sourceName: 'nasa_apod',
    rawContent,
    publishedAt,
  };
};
