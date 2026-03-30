import type { SearchParams, SearchResult } from "@/types";

export interface PaginationParams {
  limit: number;
  cursor?: string;
}

export interface MediaProvider {
  search(params: SearchParams): Promise<SearchResult>;
  /** For handle-based sources like Instagram */
  getProfileMedia?(handle: string, params: PaginationParams): Promise<SearchResult>;
}
