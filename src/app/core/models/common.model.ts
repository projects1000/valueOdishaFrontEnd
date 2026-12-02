export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  /** Zero-based page index (Spring Data convention). */
  number: number;
  size: number;
}

export interface PageQuery {
  page?: number;
  size?: number;
  /** Spring-style sort, e.g. `price,asc`. */
  sort?: string;
}

export interface Option<T extends string = string> {
  value: T;
  label: string;
}

export interface EntityRef {
  id: string;
  name: string;
}
