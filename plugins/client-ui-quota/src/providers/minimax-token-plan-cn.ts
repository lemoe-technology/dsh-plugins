import type { BaseResponseBody } from '../request.ts';
import type { QuotaPlanResult, QuotaUsage } from '../types.ts';

import { request } from '../request.ts';

const BASE_URL = 'https://api.minimaxi.com';

const STATUS_EXHAUSTED = 2;
const STATUS_UNLIMITED = 3;

interface ModelRemainsRow {
  readonly model_name: 'general' | 'video';
  readonly current_interval_remaining_percent: number;
  readonly current_interval_status?: number;
  readonly end_time: number;
  readonly current_weekly_remaining_percent: number;
  readonly current_weekly_status?: number;
  readonly weekly_end_time: number;
}

export interface MinimaxTokenPlanCnUsageBody extends BaseResponseBody {
  readonly base_resp?: {
    readonly status_code?: number;
    readonly status_msg?: string;
  };
  readonly model_remains?: readonly ModelRemainsRow[];
}

const windowUsage = (
  id: QuotaUsage['id'],
  status: number | undefined,
  remainingPercent: number,
  resetsAt: number,
): QuotaUsage | undefined => {
  if (status === STATUS_UNLIMITED) {
    return undefined;
  }

  return {
    id,
    percent: status === STATUS_EXHAUSTED ? 100 : 100 - remainingPercent,
    used: undefined,
    total: undefined,
    resetsAt: new Date(resetsAt)
      .toISOString(),
  };
};

export async function minimaxTokenPlanCnUsage(key: string): Promise<QuotaPlanResult> {
  const body = await request<MinimaxTokenPlanCnUsageBody>(`${BASE_URL}/v1/token_plan/remains`, key);
  if (body === undefined || body.base_resp?.status_code !== 0) {
    return {
      id: 'minimax-token-plan-cn',
      error: body?.base_resp?.status_msg ?? 'request failed',
    };
  }

  const row = body.model_remains?.find((item) => item.model_name === 'general');
  if (row === undefined) {
    return {
      id: 'minimax-token-plan-cn',
      error: 'no data',
    };
  }

  const usages = [
    windowUsage('5-hour', row.current_interval_status, row.current_interval_remaining_percent, row.end_time),
    windowUsage('weekly', row.current_weekly_status, row.current_weekly_remaining_percent, row.weekly_end_time),
  ].filter((usage): usage is QuotaUsage => usage !== undefined);
  if (usages.length === 0) {
    return {
      id: 'minimax-token-plan-cn',
      error: 'not in plan',
    };
  }

  return {
    id: 'minimax-token-plan-cn',
    usages,
  };
}
