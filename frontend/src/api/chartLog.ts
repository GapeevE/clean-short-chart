import useSWR from 'swr';

export interface ChartLog {
  id: number;
  date: string; // YYYY-MM-DD
  cost: number;
  cpa: number;
  roi_confirmed: number;
  conversion: number;
  createdAt: string;
  updatedAt: string;
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const fetcher = (url: string) =>
  fetch(url).then((res) => {
    if (!res.ok) throw new Error(`Request failed: ${res.status}`);
    return res.json();
  });

/** SWR hook that fetches and caches all chart-log entries. */
export function useChartLogs() {
  const { data, error, isLoading } = useSWR<ChartLog[]>(
    `${API_URL}/chart-log`,
    fetcher,
  );

  return {
    logs: data ?? [],
    isLoading,
    error: error as Error | undefined,
  };
}
