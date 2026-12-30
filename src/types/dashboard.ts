import type { Tier } from "@/lib/scoring";

export interface DashboardAppointment {
  id: string;
  customerId: string;
  startsAt: Date;
  endsAt: Date;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerTier: Tier | null;
  customerScore: number | null;
  voidedLast90Days: number;
  confirmationStatus: "none" | "pending" | "confirmed" | "expired";
  bookingUrl: string | null;
  smsOptIn: boolean;
  serviceName: string | null;
}

export interface DashboardMonthlyStats {
  /** Minor units per payment currency; a sum never crosses currencies (UC-8 BR-16, D5). */
  depositsRetained: Record<string, number>;
  refundsIssued: Record<string, number>;
  /** The shop policy's currency, shown for a month with no money (decision D5). */
  currency: string;
}

export interface DashboardTierDistribution {
  top: number;
  neutral: number;
  risk: number;
}

export interface DashboardFilters {
  tier?: Tier | "all";
  timeRange?: number;
}

export interface DashboardSort {
  field: "time" | "score" | "tier";
  direction: "asc" | "desc";
}

export interface DashboardData {
  highRiskAppointments: DashboardAppointment[];
  totalUpcoming: number;
  depositsAtRisk: Record<string, number>;
  highRiskCustomerCount: number;
  monthlyStats: DashboardMonthlyStats;
  tierDistribution: DashboardTierDistribution;
  allAppointments: DashboardAppointment[];
}

export interface DashboardLogItem {
  id: string;
  kind:
    | "appointment_created"
    | "appointment_cancelled"
    | "outcome_resolved"
    | "message_sent"
    | "message_failed";
  occurredAt: Date;
  appointmentId: string | null;
  customerName: string | null;
  eventLabel: string;
  channel: "sms" | "email" | null;
  href: string | null;
}
