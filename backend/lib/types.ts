export type ComplaintCategory = 'Road' | 'Sanitation' | 'Water' | 'Electricity' | 'Other';
export type ComplaintSeverity = 'Low' | 'Medium' | 'High';
export type ComplaintStatus = 'Reported' | 'In Progress' | 'Resolved';

export interface Complaint {
  id: string;
  ticket_id: string;
  title: string;
  description: string;
  category: ComplaintCategory;
  severity: ComplaintSeverity;
  lat: number;
  lng: number;
  image_url: string;
  resolution_image_url?: string | null;
  status: ComplaintStatus;
  upvotes: number;
  created_at: string;
  updated_at: string;
}

export interface NewComplaint {
  title: string;
  description: string;
  category: ComplaintCategory | string;
  severity: ComplaintSeverity | string;
  lat: number;
  lng: number;
  image_url: string;
}

export interface ComplaintLocation {
  id: string;
  category: string;
  lat: number;
  lng: number;
}
