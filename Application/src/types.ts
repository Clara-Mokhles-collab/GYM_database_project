export type NavPage =
  | 'overview'
  | 'members'
  | 'trainers'
  | 'plans'
  | 'subscriptions'
  | 'payments'
  | 'sessions'
  | 'bookings'
  | 'reports'
  | 'settings';

export interface Member {
  member_id: number;
  name: string;
  phone: string;
  email: string;
  date_of_birth: string;
  gender: 'Male' | 'Female';
  subscriptions_count?: number;
  bookings_count?: number;
}

export interface Trainer {
  trainer_id: number;
  name: string;
  phone: string;
  email: string;
  specialization: string;
  assigned_sessions_count?: number;
}

export interface MembershipPlan {
  plan_id: number;
  plan_name: string;
  duration_months: number;
  price: number;
  subscription_count?: number;
  active_subscription_count?: number;
}

export interface Subscription {
  subscription_id: number;
  member_id: number;
  plan_id: number;
  member_name: string;
  member_email: string;
  plan_name: string;
  duration_months: number;
  plan_price: number;
  start_date: string;
  end_date: string;
  status: 'Active' | 'Expired';
  days_remaining: number;
  status_mismatch: boolean;
  date_evaluation: 'Active by Date' | 'Expiring Soon' | 'Expired by Date';
}

export interface Payment {
  payment_id: number;
  subscription_id: number;
  amount: number;
  payment_date: string;
  payment_method: string;
  member_id: number;
  member_name: string;
  plan_name: string;
  subscription_status: string;
  subscription_start_date: string;
  subscription_end_date: string;
}

export interface GymSession {
  session_id: number;
  trainer_id: number;
  trainer_name: string;
  trainer_specialization: string;
  session_date: string;
  session_name: string;
  start_time: string;
  end_time: string;
  capacity: number;
  booked_count: number;
  total_bookings_count: number;
  is_full: boolean;
}

export interface SessionBooking {
  booking_id: number;
  member_id: number;
  session_id: number;
  attendance_status: 'Booked' | 'Attended' | 'Cancelled' | 'No-Show';
  booking_date: string;
  member_name: string;
  member_phone: string;
  session_name: string;
  session_date: string;
  start_time: string;
  end_time: string;
  session_capacity: number;
  trainer_name: string;
  trainer_specialization: string;
}

export interface DashboardData {
  kpis: {
    totalMembers: number;
    activeSubscriptions: number;
    storedActiveSubscriptions: number;
    overdueActiveSubscriptions: number;
    totalRevenue: number;
    totalTrainers: number;
    totalSessions: number;
    totalBookings: number;
  };
  charts: {
    revenueByMonth: Array<{ month: string; label: string; revenue: number; payment_count: number }>;
    subscriptionDistribution: Array<{ status_bucket: string; count: number }>;
    planPopularity: Array<{ plan_id: number; plan_name: string; price: number; subscription_count: number }>;
    sessionBookingStats: Array<{
      session_id: number;
      session_name: string;
      session_date: string;
      capacity: number;
      booking_count: number;
    }>;
    attendanceOverview: Array<{ attendance_status: string; count: number }>;
  };
  expiringSoon: Array<{
    subscription_id: number;
    member_name: string;
    plan_name: string;
    end_date: string;
    status: string;
    days_remaining: number;
  }>;
  upcomingSessions: Array<{
    session_id: number;
    session_name: string;
    session_date: string;
    start_time: string;
    end_time: string;
    capacity: number;
    trainer_name: string;
    booked_count: number;
  }>;
}

export interface ReportsData {
  revenueByMonth: Array<{ month: string; label: string; revenue: number; transactions: number }>;
  popularPlans: Array<{
    plan_id: number;
    plan_name: string;
    duration_months: number;
    price: number;
    subscription_count: number;
    total_revenue: number;
  }>;
  mostPopularPlan: {
    plan_id: number;
    plan_name: string;
    subscription_count: number;
    total_revenue: number;
  } | null;
  topMembersBySubscriptions: Array<{
    member_id: number;
    name: string;
    email: string;
    subscription_count: number;
    latest_end_date: string;
  }>;
  topTrainersBySessions: Array<{
    trainer_id: number;
    name: string;
    specialization: string;
    session_count: number;
    total_attendees: number;
  }>;
  mostBookedSessions: Array<{
    session_id: number;
    session_name: string;
    session_date: string;
    capacity: number;
    trainer_name: string;
    booking_count: number;
  }>;
  attendance: {
    total_bookings: number;
    attended: number;
    booked: number;
    no_show: number;
    cancelled: number;
    attendanceRate: number;
  };
  membersWithoutBookings: Array<{
    member_id: number;
    name: string;
    phone: string;
    email: string;
    gender: string;
  }>;
  subscriptionCounts: {
    stored_active: number;
    stored_expired: number;
    truly_active: number;
    active_past_due: number;
  };
  averagePlanPrice: number;
}
