/** Allowed K values of GET /api/admin/evaluation. */
export type EvaluationK = 5 | 10 | 20;

/** Response of GET /api/admin/evaluation. Ratios are between 0 and 1. */
export interface EvaluationResponse {
  modelVersionId: number;
  modelName: string;
  version: string;
  k: number;
  precisionAtK: number;
  recallAtK: number;
  ndcgAtK: number;
  sampleSize: number;
  excludedCandidates: number;
  /** ISO date-time when recruitment-ai computed the numbers. */
  computedAt: string;
}
