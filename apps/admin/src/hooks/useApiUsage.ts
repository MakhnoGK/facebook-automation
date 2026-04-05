import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

interface DailyTotalResponse {
  provider: 'anthropic' | 'openai';
  totalCost: number;
  date: string;
}

export interface DailyApiCosts {
  anthropic: number;
  openai: number;
  total: number;
  date: string;
}

export function useDailyApiCostsQuery() {
  return useQuery({
    queryKey: ['usage', 'daily-total'],
    queryFn: async () => {
      const [anthropicResponse, openAiResponse] = await Promise.all([
        api.get<DailyTotalResponse>('/api/usage/daily-total', {
          params: { provider: 'anthropic' },
        }),
        api.get<DailyTotalResponse>('/api/usage/daily-total', {
          params: { provider: 'openai' },
        }),
      ]);

      return {
        anthropic: anthropicResponse.data.totalCost,
        openai: openAiResponse.data.totalCost,
        total: anthropicResponse.data.totalCost + openAiResponse.data.totalCost,
        date: anthropicResponse.data.date,
      } satisfies DailyApiCosts;
    },
    refetchInterval: 30_000,
  });
}
