/**
 * Mock API Adapter — matches production `src/api.ts` signatures identically,
 * serving 100% in-memory synthetic data so UX/UI edits work offline with zero backend.
 */
import { mockApi } from './mock/mockData';

export const api = mockApi;
