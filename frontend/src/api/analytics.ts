import client from './client';
import type { E1RMTrendResponse, HardSetsWeeklyResponse, FatigueStatusResponse } from '../types';

export const analyticsApi = {
  getE1RMTrend: async (exerciseId: string, period: string = '90d'): Promise<E1RMTrendResponse> => {
    const { data } = await client.get<E1RMTrendResponse>('/analytics/e1rm-trend', {
      params: { exercise_id: exerciseId, period },
    });
    return data;
  },

  getHardSetsWeekly: async (): Promise<HardSetsWeeklyResponse> => {
    const { data } = await client.get<HardSetsWeeklyResponse>('/analytics/hard-sets-weekly');
    return data;
  },

  getFatigueStatus: async (): Promise<FatigueStatusResponse> => {
    const { data } = await client.get<FatigueStatusResponse>('/analytics/fatigue-status');
    return data;
  },
};
