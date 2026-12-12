export interface AiSettings {
  configured: boolean;
  updatedAt: string | null;
  generationEnabled: boolean;
}
export type AiSourceRef = { type: 'task' } | { type: 'entry'; entryId: string };
export interface AiFact {
  text: string;
  sourceRefs: AiSourceRef[];
}
export interface AiSummary {
  schemaVersion: 1;
  summaryId: string;
  generatedAt: string;
  model: string;
  promptVersion: string;
  selectorVersion: string;
  facts: AiFact[];
  openItems: AiFact[];
  nextStep: AiFact | null;
  limitations: string[];
  coverage: {
    selectedCount: number;
    totalCount: number;
    fromDate: string;
    toDate: string;
    truncated: boolean;
  };
}
export interface AiReadResponse {
  result: AiSummary | null;
  freshness: 'none' | 'current' | 'stale' | 'unknown';
  checkedAt: string | null;
  generating: boolean;
}
