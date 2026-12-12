export type MatchStatus = 'READY' | 'PENDING' | 'UNAVAILABLE';

/** Why a job matches a resume, as stored in `recommendation_items.reason` and `match_results`. */
export interface RecommendationReason {
  skillScore: number | null;
  semanticScore: number | null;
  matchedSkills: string[];
  missingRequiredSkills: string[];
  matchedCount: number;
  jobSkillCount: number;
}
