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

// The backend's `numericTransformer` (see chart-log.entity.ts) already
// surfaces the `numeric` columns as JS numbers, so the fields below match the
// `ChartLog` type as-is. We still coerce defensively in case that backend
// behavior ever changes (raw `pg` returns `numeric` as strings).
const NUMERIC_FIELDS = ['cost', 'cpa', 'roi_confirmed', 'conversion'] as const;

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

function normalize(raw: any): ChartLog {
  const log = { ...raw } as ChartLog;
  for (const field of NUMERIC_FIELDS) {
    log[field] = Number(raw[field]);
  }
  return log;
}

const fetcher = (url: string): Promise<ChartLog[]> =>
  fetch(url).then((res) => {
    if (!res.ok) throw new Error(`Request failed: ${res.status}`);
    return res.json().then((rows: any[]) => rows.map(normalize));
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
