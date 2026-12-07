import type { BaseResponseBody } from '../request.ts';
import type { QuotaBalanceResult } from '../types.ts';

import { request } from '../request.ts';

const BASE_URL = 'https://api.minimaxi.com';

export interface MinimaxCnBalanceBody extends BaseResponseBody {
  readonly available_amount?: string;
  readonly base_resp?: {
    readonly status_code?: number;
    readonly status_msg?: string;
  };
}

export async function minimaxCnBalance(key: string): Promise<QuotaBalanceResult> {
  const body = await request<MinimaxCnBalanceBody>(`${BASE_URL}/account/query_balance`, key);
  if (body === undefined || body.base_resp?.status_code !== 0) {
    return {
      id: 'minimax-cn',
      error: body?.base_resp?.status_msg ?? 'request failed',
    };
  }

  const amount = Number(body.available_amount);
  if (body.available_amount === undefined || Number.isNaN(amount)) {
    return {
      id: 'minimax-cn',
      error: 'no data',
    };
  }

  return {
    id: 'minimax-cn',
    balance: {
      amount,
      currency: 'CNY',
    },
  };
}
