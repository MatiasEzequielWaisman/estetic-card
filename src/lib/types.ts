export type Role = 'clienta' | 'admin';

export interface StudioSettings {
  id: number;
  name: string;
  logo_url: string | null;
  color_primary: string;
  color_accent: string;
  whatsapp: string | null;
  booking_url: string | null;
  visits_per_card: number;
  reward_name: string;
  reminder_days: number;
  reminder_benefit: string;
  reminder_template: string;
  timezone: string;
  terms_text: string | null;
  privacy_text: string | null;
}

export interface Profile {
  id: string;
  role: Role;
  full_name: string;
  email: string;
  phone: string | null;
  birthday: string | null;
  accepts_promos: boolean;
  terms_accepted_at: string | null;
  promos_consent_at: string | null;
  qr_token: string;
  referral_code: string;
  created_at: string;
}

export type CardStatus = 'activa' | 'completa' | 'canjeada';
export interface Card {
  id: string;
  profile_id: string;
  visits_required: number;
  visits_count: number;
  status: CardStatus;
  opened_at: string;
  completed_at: string | null;
  closed_at: string | null;
}

export type VisitKind = 'normal' | 'bonus' | 'premio';
export interface Visit {
  id: string;
  card_id: string;
  profile_id: string;
  kind: VisitKind;
  visited_on: string;
  same_day_override: boolean;
  note: string | null;
  created_by: string | null;
  created_at: string;
  voided_at: string | null;
  void_reason: string | null;
}

export interface Reward {
  id: string;
  profile_id: string;
  card_id: string;
  name: string;
  status: 'disponible' | 'canjeado' | 'anulado';
  earned_at: string;
  redeemed_at: string | null;
}

export interface ClientRow {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  birthday: string | null;
  accepts_promos: boolean;
  created_at: string;
  card_id: string | null;
  visits_count: number | null;
  visits_required: number | null;
  card_status: CardStatus | null;
  last_visit_on: string | null;
  total_visits: number;
  rewards_redeemed: number;
}

export interface AuditEntry {
  id: number;
  actor_name: string | null;
  action: string;
  profile_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
}
