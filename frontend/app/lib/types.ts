// data-model.md §3 — backend TodoResponse·TodoDateCount와 필드명·타입 일치
export interface TodoResponse {
  id: number;
  content: string;
  date: string; // 'YYYY-MM-DD'
  completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface TodoDateCount {
  date: string; // 'YYYY-MM-DD'
  count: number;
}
