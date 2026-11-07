import client from './client';
import type { Program, ProgramCreate, ProgramUpdate } from '../types';

export const programsApi = {
  getAll: async (): Promise<Program[]> => {
    const { data } = await client.get<Program[]>('/programs');
    return data;
  },

  getById: async (id: string): Promise<Program> => {
    const { data } = await client.get<Program>(`/programs/${id}`);
    return data;
  },

  create: async (program: ProgramCreate): Promise<Program> => {
    const { data } = await client.post<Program>('/programs', program);
    return data;
  },

  update: async (id: string, program: ProgramUpdate): Promise<Program> => {
    const { data } = await client.put<Program>(`/programs/${id}`, program);
    return data;
  },

  delete: async (id: string): Promise<void> => {
    await client.delete(`/programs/${id}`);
  },
};
