export type StockStatus = 'in-stock' | 'low-stock' | 'removed' | 'reserved';

export interface StockItem {
  id: string;
  stock_number: string;
  name: string;
  description?: string;
  category?: string;
  location?: string | null;
  rack_number?: string;
  quantity: number;
  /** Total of this stock number across every location, when the query supplies it. */
  location_total?: number;
  status: StockStatus;
  date_added: string;
  date_removed?: string | null;
  released_to?: string | null;
  received_by?: string | null;
  stored_by?: string | null;
  notes?: string | null;
  /** Set when the item is put away. null means it is on the active list. */
  archived_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface StockItemInput {
  stock_number: string;
  name: string;
  description?: string;
  category?: string;
  location?: string | null;
  rack_number?: string;
  quantity: number;
  status: StockStatus;
  date_added: string;
  date_removed?: string | null;
  released_to?: string | null;
  received_by?: string | null;
  stored_by?: string | null;
  notes?: string | null;
}

export interface StockFilters {
  search: string;
  status: string;
  category: string;
  location: string;
  rack_number: string;
  date_added_from: string;
  date_added_to: string;
  date_removed_from: string;
  date_removed_to: string;
  stored_by: string;
  released_to: string;
  received_by: string;
  /** true shows ONLY the archive; false (the default) hides it entirely. */
  archived: boolean;
}

export interface BulkActionPayload {
  ids: string[];
  action: 'delete' | 'update_status' | 'archive' | 'restore';
  data?: {
    status?: StockStatus;
  };
}

export interface ImportRow {
  [key: string]: string;
}

export interface ColumnMapping {
  csvColumn: string;
  dbField: keyof StockItemInput | '';
}
