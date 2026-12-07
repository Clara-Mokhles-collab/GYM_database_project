import { Router } from 'express';
import { sql } from 'drizzle-orm';
import { pool } from '../db/index.ts';
import { requireAuth, type AuthRequest } from '../middleware/auth.ts';

const router = Router();

const PAYMENT_METHODS = ['Cash', 'Card', 'Bank Transfer', 'InstaPay'] as const;
const ATTENDANCE_STATUSES = ['Booked', 'Attended', 'Cancelled', 'No-Show'] as const;
const SUBSCRIPTION_STATUSES = ['Active', 'Expired'] as const;
const GENDERS = ['Male', 'Female'] as const;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^\d{2}:\d{2}(:\d{2})?$/;

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function addMonthsISO(startDate: string, months: number): string {
  const [y, m, d] = startDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCMonth(dt.getUTCMonth() + months);
  return dt.toISOString().slice(0, 10);
}

function parsePositiveInt(val: unknown): number | null {
  const num = Number(val);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

function parsePositiveMoney(val: unknown): number | null {
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.round(num * 100) / 100;
}

function handleDbError(res: any, error: any, fallbackMessage: string) {
  console.error(fallbackMessage, error);
  const code = error?.code || error?.cause?.code;
  if (code === '23505') {
    return res.status(409).json({
      error: 'A record with this unique email or identifier already exists.',
    });
  }
  if (code === '23503') {
    return res.status(409).json({
      error: 'Cannot complete operation because related records depend on this item.',
    });
  }
  if (code === '22P02') {
    return res.status(400).json({ error: 'Invalid input format provided.' });
  }
  return res.status(500).json({ error: fallbackMessage });
}

router.use(requireAuth);

// Health / current admin info
router.get('/me', (req: AuthRequest, res) => {
  res.json({
    uid: req.user?.uid,
    email: req.user?.email,
    name: req.user?.name || 'Operations Director',
    picture: req.user?.picture || null,
  });
});

// ============================================================================
// 1. DASHBOARD OVERVIEW
// ============================================================================
router.get('/dashboard', async (_req, res) => {
  try {
    const today = todayISO();

    const [
      kpiResult,
      revenueResult,
      subDistResult,
      planPopResult,
      sessionStatsResult,
      attendanceResult,
      expiringSoonResult,
      upcomingSessionsResult,
    ] = await Promise.all([
      pool.query(
        `
        SELECT
          (SELECT COUNT(*)::int FROM members) AS total_members,
          (SELECT COUNT(*)::int FROM subscriptions WHERE status = 'Active' AND end_date >= $1::date) AS active_subscriptions,
          (SELECT COUNT(*)::int FROM subscriptions WHERE status = 'Active' AND end_date < $1::date) AS overdue_active_subscriptions,
          (SELECT COUNT(*)::int FROM subscriptions WHERE status = 'Active') AS stored_active_subscriptions,
          (SELECT COALESCE(SUM(amount), 0)::numeric(12,2) FROM payments) AS total_revenue,
          (SELECT COUNT(*)::int FROM trainers) AS total_trainers,
          (SELECT COUNT(*)::int FROM gym_sessions) AS total_sessions,
          (SELECT COUNT(*)::int FROM session_bookings) AS total_bookings
        `,
        [today],
      ),
      pool.query(`
        SELECT
          TO_CHAR(payment_date, 'YYYY-MM') AS month,
          TO_CHAR(payment_date, 'Mon YYYY') AS label,
          COALESCE(SUM(amount), 0)::float AS revenue,
          COUNT(*)::int AS payment_count
        FROM payments
        GROUP BY TO_CHAR(payment_date, 'YYYY-MM'), TO_CHAR(payment_date, 'Mon YYYY')
        ORDER BY month ASC
      `),
      pool.query(
        `
        SELECT
          CASE
            WHEN status = 'Active' AND end_date >= $1::date THEN 'Active'
            WHEN status = 'Active' AND end_date < $1::date THEN 'Active (Past End Date)'
            ELSE 'Expired'
          END AS status_bucket,
          COUNT(*)::int AS count
        FROM subscriptions
        GROUP BY status_bucket
        ORDER BY count DESC
        `,
        [today],
      ),
      pool.query(`
        SELECT
          mp.plan_id,
          mp.plan_name,
          mp.price::float AS price,
          COUNT(s.subscription_id)::int AS subscription_count
        FROM membership_plans mp
        LEFT JOIN subscriptions s ON s.plan_id = mp.plan_id
        GROUP BY mp.plan_id, mp.plan_name, mp.price
        ORDER BY subscription_count DESC, mp.plan_id ASC
      `),
      pool.query(`
        SELECT
          gs.session_id,
          gs.session_name,
          gs.session_date::text AS session_date,
          gs.capacity,
          COUNT(sb.booking_id) FILTER (WHERE sb.attendance_status != 'Cancelled')::int AS booking_count
        FROM gym_sessions gs
        LEFT JOIN session_bookings sb ON sb.session_id = gs.session_id
        GROUP BY gs.session_id, gs.session_name, gs.session_date, gs.capacity
        ORDER BY gs.session_date ASC, gs.start_time ASC
      `),
      pool.query(`
        SELECT
          attendance_status,
          COUNT(*)::int AS count
        FROM session_bookings
        GROUP BY attendance_status
        ORDER BY count DESC
      `),
      pool.query(
        `
        SELECT
          s.subscription_id,
          m.name AS member_name,
          mp.plan_name,
          s.end_date::text AS end_date,
          s.status,
          (s.end_date - $1::date)::int AS days_remaining
        FROM subscriptions s
        JOIN members m ON m.member_id = s.member_id
        JOIN membership_plans mp ON mp.plan_id = s.plan_id
        WHERE s.end_date BETWEEN $1::date AND ($1::date + INTERVAL '14 days')
        ORDER BY s.end_date ASC
        LIMIT 6
        `,
        [today],
      ),
      pool.query(
        `
        SELECT
          gs.session_id,
          gs.session_name,
          gs.session_date::text AS session_date,
          TO_CHAR(gs.start_time, 'HH24:MI') AS start_time,
          TO_CHAR(gs.end_time, 'HH24:MI') AS end_time,
          gs.capacity,
          t.name AS trainer_name,
          COUNT(sb.booking_id) FILTER (WHERE sb.attendance_status != 'Cancelled')::int AS booked_count
        FROM gym_sessions gs
        JOIN trainers t ON t.trainer_id = gs.trainer_id
        LEFT JOIN session_bookings sb ON sb.session_id = gs.session_id
        WHERE gs.session_date >= $1::date
        GROUP BY gs.session_id, gs.session_name, gs.session_date, gs.start_time, gs.end_time, gs.capacity, t.name
        ORDER BY gs.session_date ASC, gs.start_time ASC
        LIMIT 5
        `,
        [today],
      ),
    ]);

    const kpi = kpiResult.rows[0];
    res.json({
      kpis: {
        totalMembers: Number(kpi.total_members),
        activeSubscriptions: Number(kpi.active_subscriptions),
        storedActiveSubscriptions: Number(kpi.stored_active_subscriptions),
        overdueActiveSubscriptions: Number(kpi.overdue_active_subscriptions),
        totalRevenue: Number(kpi.total_revenue),
        totalTrainers: Number(kpi.total_trainers),
        totalSessions: Number(kpi.total_sessions),
        totalBookings: Number(kpi.total_bookings),
      },
      charts: {
        revenueByMonth: revenueResult.rows,
        subscriptionDistribution: subDistResult.rows,
        planPopularity: planPopResult.rows,
        sessionBookingStats: sessionStatsResult.rows,
        attendanceOverview: attendanceResult.rows,
      },
      expiringSoon: expiringSoonResult.rows,
      upcomingSessions: upcomingSessionsResult.rows,
    });
  } catch (error) {
    handleDbError(res, error, 'Failed to load dashboard statistics.');
  }
});

// ============================================================================
// 2. MEMBERS MANAGEMENT
// ============================================================================
router.get('/members', async (req, res) => {
  try {
    const search = String(req.query.search || '').trim();
    const gender = String(req.query.gender || '').trim();

    const params: any[] = [];
    const conditions: string[] = [];

    if (search) {
      params.push(`%${search}%`);
      conditions.push(
        `(m.name ILIKE $${params.length} OR m.email ILIKE $${params.length} OR m.phone ILIKE $${params.length})`,
      );
    }
    if (gender && gender !== 'All') {
      params.push(gender);
      conditions.push(`m.gender = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await pool.query(
      `
      SELECT
        m.member_id,
        m.name,
        m.phone,
        m.email,
        m.date_of_birth::text AS date_of_birth,
        m.gender,
        COUNT(DISTINCT s.subscription_id)::int AS subscriptions_count,
        COUNT(DISTINCT sb.booking_id)::int AS bookings_count
      FROM members m
      LEFT JOIN subscriptions s ON s.member_id = m.member_id
      LEFT JOIN session_bookings sb ON sb.member_id = m.member_id
      ${whereClause}
      GROUP BY m.member_id, m.name, m.phone, m.email, m.date_of_birth, m.gender
      ORDER BY m.member_id DESC
      `,
      params,
    );

    res.json({ members: result.rows });
  } catch (error) {
    handleDbError(res, error, 'Failed to retrieve members.');
  }
});

router.post('/members', async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const phone = String(req.body.phone || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const date_of_birth = String(req.body.date_of_birth || '').trim();
    const gender = String(req.body.gender || '').trim();

    if (!name || !phone || !email || !date_of_birth || !gender) {
      return res.status(400).json({ error: 'All member fields are required.' });
    }
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }
    if (!DATE_REGEX.test(date_of_birth)) {
      return res.status(400).json({ error: 'Date of birth must be YYYY-MM-DD.' });
    }
    if (!GENDERS.includes(gender as any)) {
      return res.status(400).json({ error: 'Gender must be Male or Female.' });
    }

    const result = await pool.query(
      `
      INSERT INTO members (name, phone, email, date_of_birth, gender)
      VALUES ($1, $2, $3, $4::date, $5)
      RETURNING member_id, name, phone, email, date_of_birth::text AS date_of_birth, gender
      `,
      [name, phone, email, date_of_birth, gender],
    );

    res.status(201).json({ member: result.rows[0] });
  } catch (error) {
    handleDbError(res, error, 'Failed to create member.');
  }
});

router.put('/members/:id', async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid member ID.' });

    const name = String(req.body.name || '').trim();
    const phone = String(req.body.phone || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const date_of_birth = String(req.body.date_of_birth || '').trim();
    const gender = String(req.body.gender || '').trim();

    if (!name || !phone || !email || !date_of_birth || !gender) {
      return res.status(400).json({ error: 'All member fields are required.' });
    }
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }
    if (!DATE_REGEX.test(date_of_birth)) {
      return res.status(400).json({ error: 'Date of birth must be YYYY-MM-DD.' });
    }
    if (!GENDERS.includes(gender as any)) {
      return res.status(400).json({ error: 'Gender must be Male or Female.' });
    }

    const result = await pool.query(
      `
      UPDATE members
      SET name = $1, phone = $2, email = $3, date_of_birth = $4::date, gender = $5
      WHERE member_id = $6
      RETURNING member_id, name, phone, email, date_of_birth::text AS date_of_birth, gender
      `,
      [name, phone, email, date_of_birth, gender, id],
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Member not found.' });
    }
    res.json({ member: result.rows[0] });
  } catch (error) {
    handleDbError(res, error, 'Failed to update member.');
  }
});

router.delete('/members/:id', async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid member ID.' });

    const result = await pool.query('DELETE FROM members WHERE member_id = $1 RETURNING member_id', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Member not found.' });
    }
    res.json({ deletedId: id });
  } catch (error: any) {
    if (error?.code === '23503') {
      return res.status(409).json({
        error: 'Cannot delete this member because they have existing subscriptions or session bookings.',
      });
    }
    handleDbError(res, error, 'Failed to delete member.');
  }
});

// ============================================================================
// 3. TRAINERS MANAGEMENT
// ============================================================================
router.get('/trainers', async (req, res) => {
  try {
    const search = String(req.query.search || '').trim();
    const specialization = String(req.query.specialization || '').trim();

    const params: any[] = [];
    const conditions: string[] = [];

    if (search) {
      params.push(`%${search}%`);
      conditions.push(`t.name ILIKE $${params.length}`);
    }
    if (specialization && specialization !== 'All') {
      params.push(specialization);
      conditions.push(`t.specialization = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [trainersRes, specsRes] = await Promise.all([
      pool.query(
        `
        SELECT
          t.trainer_id,
          t.name,
          t.phone,
          t.email,
          t.specialization,
          COUNT(gs.session_id)::int AS assigned_sessions_count
        FROM trainers t
        LEFT JOIN gym_sessions gs ON gs.trainer_id = t.trainer_id
        ${whereClause}
        GROUP BY t.trainer_id, t.name, t.phone, t.email, t.specialization
        ORDER BY t.trainer_id DESC
        `,
        params,
      ),
      pool.query('SELECT DISTINCT specialization FROM trainers ORDER BY specialization ASC'),
    ]);

    res.json({
      trainers: trainersRes.rows,
      specializations: specsRes.rows.map((r) => r.specialization),
    });
  } catch (error) {
    handleDbError(res, error, 'Failed to retrieve trainers.');
  }
});

router.post('/trainers', async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const phone = String(req.body.phone || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const specialization = String(req.body.specialization || '').trim();

    if (!name || !phone || !email || !specialization) {
      return res.status(400).json({ error: 'All trainer fields are required.' });
    }
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }

    const result = await pool.query(
      `
      INSERT INTO trainers (name, phone, email, specialization)
      VALUES ($1, $2, $3, $4)
      RETURNING trainer_id, name, phone, email, specialization
      `,
      [name, phone, email, specialization],
    );

    res.status(201).json({ trainer: result.rows[0] });
  } catch (error) {
    handleDbError(res, error, 'Failed to add trainer.');
  }
});

router.put('/trainers/:id', async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid trainer ID.' });

    const name = String(req.body.name || '').trim();
    const phone = String(req.body.phone || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const specialization = String(req.body.specialization || '').trim();

    if (!name || !phone || !email || !specialization) {
      return res.status(400).json({ error: 'All trainer fields are required.' });
    }
    if (!EMAIL_REGEX.test(email)) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }

    const result = await pool.query(
      `
      UPDATE trainers
      SET name = $1, phone = $2, email = $3, specialization = $4
      WHERE trainer_id = $5
      RETURNING trainer_id, name, phone, email, specialization
      `,
      [name, phone, email, specialization, id],
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Trainer not found.' });
    }
    res.json({ trainer: result.rows[0] });
  } catch (error) {
    handleDbError(res, error, 'Failed to update trainer.');
  }
});

router.delete('/trainers/:id', async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid trainer ID.' });

    const result = await pool.query('DELETE FROM trainers WHERE trainer_id = $1 RETURNING trainer_id', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Trainer not found.' });
    }
    res.json({ deletedId: id });
  } catch (error: any) {
    if (error?.code === '23503') {
      return res.status(409).json({
        error: 'Cannot delete this trainer while training sessions are assigned to them.',
      });
    }
    handleDbError(res, error, 'Failed to delete trainer.');
  }
});

// ============================================================================
// 4. MEMBERSHIP PLANS
// ============================================================================
router.get('/plans', async (_req, res) => {
  try {
    const today = todayISO();
    const result = await pool.query(
      `
      SELECT
        mp.plan_id,
        mp.plan_name,
        mp.duration_months,
        mp.price::float AS price,
        COUNT(s.subscription_id)::int AS subscription_count,
        COUNT(s.subscription_id) FILTER (WHERE s.status = 'Active' AND s.end_date >= $1::date)::int AS active_subscription_count
      FROM membership_plans mp
      LEFT JOIN subscriptions s ON s.plan_id = mp.plan_id
      GROUP BY mp.plan_id, mp.plan_name, mp.duration_months, mp.price
      ORDER BY mp.duration_months ASC, mp.price ASC
      `,
      [today],
    );

    res.json({ plans: result.rows });
  } catch (error) {
    handleDbError(res, error, 'Failed to retrieve membership plans.');
  }
});

router.post('/plans', async (req, res) => {
  try {
    const plan_name = String(req.body.plan_name || '').trim();
    const duration_months = parsePositiveInt(req.body.duration_months);
    const price = parsePositiveMoney(req.body.price);

    if (!plan_name) {
      return res.status(400).json({ error: 'Plan name is required.' });
    }
    if (!duration_months) {
      return res.status(400).json({ error: 'Duration must be a positive whole number of months.' });
    }
    if (!price) {
      return res.status(400).json({ error: 'Price must be a positive amount in EGP.' });
    }

    const result = await pool.query(
      `
      INSERT INTO membership_plans (plan_name, duration_months, price)
      VALUES ($1, $2, $3)
      RETURNING plan_id, plan_name, duration_months, price::float AS price
      `,
      [plan_name, duration_months, price],
    );

    res.status(201).json({ plan: result.rows[0] });
  } catch (error) {
    handleDbError(res, error, 'Failed to create membership plan.');
  }
});

router.put('/plans/:id', async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid plan ID.' });

    const plan_name = String(req.body.plan_name || '').trim();
    const duration_months = parsePositiveInt(req.body.duration_months);
    const price = parsePositiveMoney(req.body.price);

    if (!plan_name || !duration_months || !price) {
      return res.status(400).json({
        error: 'Plan name, positive duration (months), and positive price (EGP) are required.',
      });
    }

    const result = await pool.query(
      `
      UPDATE membership_plans
      SET plan_name = $1, duration_months = $2, price = $3
      WHERE plan_id = $4
      RETURNING plan_id, plan_name, duration_months, price::float AS price
      `,
      [plan_name, duration_months, price, id],
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Membership plan not found.' });
    }
    res.json({ plan: result.rows[0] });
  } catch (error) {
    handleDbError(res, error, 'Failed to update membership plan.');
  }
});

router.delete('/plans/:id', async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid plan ID.' });

    const result = await pool.query(
      'DELETE FROM membership_plans WHERE plan_id = $1 RETURNING plan_id',
      [id],
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Membership plan not found.' });
    }
    res.json({ deletedId: id });
  } catch (error: any) {
    if (error?.code === '23503') {
      return res.status(409).json({
        error: 'Cannot delete this plan because member subscriptions are linked to it.',
      });
    }
    handleDbError(res, error, 'Failed to delete membership plan.');
  }
});

// ============================================================================
// 5. SUBSCRIPTIONS MANAGEMENT
// ============================================================================
router.get('/subscriptions', async (req, res) => {
  try {
    const today = todayISO();
    const search = String(req.query.search || '').trim();
    const statusFilter = String(req.query.status || '').trim();

    const params: any[] = [today];
    const conditions: string[] = [];

    if (search) {
      params.push(`%${search}%`);
      conditions.push(`(m.name ILIKE $${params.length} OR mp.plan_name ILIKE $${params.length})`);
    }
    if (statusFilter === 'Active' || statusFilter === 'Expired') {
      params.push(statusFilter);
      conditions.push(`s.status = $${params.length}`);
    } else if (statusFilter === 'Expiring Soon') {
      conditions.push(`s.status = 'Active' AND s.end_date BETWEEN $1::date AND ($1::date + INTERVAL '14 days')`);
    } else if (statusFilter === 'Mismatch') {
      conditions.push(
        `((s.status = 'Active' AND s.end_date < $1::date) OR (s.status = 'Expired' AND s.end_date >= $1::date))`,
      );
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await pool.query(
      `
      SELECT
        s.subscription_id,
        s.member_id,
        s.plan_id,
        m.name AS member_name,
        m.email AS member_email,
        mp.plan_name,
        mp.duration_months,
        mp.price::float AS plan_price,
        s.start_date::text AS start_date,
        s.end_date::text AS end_date,
        s.status,
        (s.end_date - $1::date)::int AS days_remaining,
        CASE
          WHEN s.status = 'Active' AND s.end_date < $1::date THEN true
          WHEN s.status = 'Expired' AND s.end_date >= $1::date THEN true
          ELSE false
        END AS status_mismatch,
        CASE
          WHEN s.end_date < $1::date THEN 'Expired by Date'
          WHEN s.end_date BETWEEN $1::date AND ($1::date + INTERVAL '14 days') THEN 'Expiring Soon'
          ELSE 'Active by Date'
        END AS date_evaluation
      FROM subscriptions s
      JOIN members m ON m.member_id = s.member_id
      JOIN membership_plans mp ON mp.plan_id = s.plan_id
      ${whereClause}
      ORDER BY s.subscription_id DESC
      `,
      params,
    );

    res.json({ subscriptions: result.rows });
  } catch (error) {
    handleDbError(res, error, 'Failed to retrieve subscriptions.');
  }
});

router.post('/subscriptions', async (req, res) => {
  const client = await pool.connect();
  try {
    const member_id = parsePositiveInt(req.body.member_id);
    const plan_id = parsePositiveInt(req.body.plan_id);
    const start_date = String(req.body.start_date || '').trim();
    const status = String(req.body.status || 'Active').trim();

    if (!member_id || !plan_id || !start_date) {
      return res.status(400).json({ error: 'Member, plan, and start date are required.' });
    }
    if (!DATE_REGEX.test(start_date)) {
      return res.status(400).json({ error: 'Start date must be YYYY-MM-DD.' });
    }
    if (!SUBSCRIPTION_STATUSES.includes(status as any)) {
      return res.status(400).json({ error: 'Status must be Active or Expired.' });
    }

    await client.query('BEGIN');

    const memberRes = await client.query('SELECT member_id FROM members WHERE member_id = $1', [member_id]);
    if (memberRes.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Selected member was not found.' });
    }

    const planRes = await client.query(
      'SELECT plan_id, duration_months FROM membership_plans WHERE plan_id = $1',
      [plan_id],
    );
    if (planRes.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Selected membership plan was not found.' });
    }

    const durationMonths = Number(planRes.rows[0].duration_months);
    const computedEndDate = addMonthsISO(start_date, durationMonths);

    const insertRes = await client.query(
      `
      INSERT INTO subscriptions (member_id, plan_id, start_date, end_date, status)
      VALUES ($1, $2, $3::date, $4::date, $5)
      RETURNING subscription_id, member_id, plan_id, start_date::text AS start_date, end_date::text AS end_date, status
      `,
      [member_id, plan_id, start_date, computedEndDate, status],
    );

    await client.query('COMMIT');
    res.status(201).json({ subscription: insertRes.rows[0] });
  } catch (error) {
    await client.query('ROLLBACK');
    handleDbError(res, error, 'Failed to create subscription.');
  } finally {
    client.release();
  }
});

router.put('/subscriptions/:id', async (req, res) => {
  const client = await pool.connect();
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid subscription ID.' });

    const member_id = parsePositiveInt(req.body.member_id);
    const plan_id = parsePositiveInt(req.body.plan_id);
    const start_date = String(req.body.start_date || '').trim();
    const end_date = String(req.body.end_date || '').trim();
    const status = String(req.body.status || '').trim();

    if (!member_id || !plan_id || !start_date || !end_date || !status) {
      return res.status(400).json({ error: 'All subscription fields are required.' });
    }
    if (!DATE_REGEX.test(start_date) || !DATE_REGEX.test(end_date)) {
      return res.status(400).json({ error: 'Dates must be YYYY-MM-DD.' });
    }
    if (end_date < start_date) {
      return res.status(400).json({ error: 'End date cannot be earlier than start date.' });
    }
    if (!SUBSCRIPTION_STATUSES.includes(status as any)) {
      return res.status(400).json({ error: 'Status must be Active or Expired.' });
    }

    await client.query('BEGIN');
    const result = await client.query(
      `
      UPDATE subscriptions
      SET member_id = $1, plan_id = $2, start_date = $3::date, end_date = $4::date, status = $5
      WHERE subscription_id = $6
      RETURNING subscription_id, member_id, plan_id, start_date::text AS start_date, end_date::text AS end_date, status
      `,
      [member_id, plan_id, start_date, end_date, status, id],
    );

    if (result.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Subscription not found.' });
    }

    await client.query('COMMIT');
    res.json({ subscription: result.rows[0] });
  } catch (error) {
    await client.query('ROLLBACK');
    handleDbError(res, error, 'Failed to update subscription.');
  } finally {
    client.release();
  }
});

// ============================================================================
// 6. PAYMENTS MANAGEMENT
// ============================================================================
router.get('/payments', async (req, res) => {
  try {
    const method = String(req.query.method || '').trim();
    const from = String(req.query.from || '').trim();
    const to = String(req.query.to || '').trim();
    const search = String(req.query.search || '').trim();

    const params: any[] = [];
    const conditions: string[] = [];

    if (method && method !== 'All') {
      params.push(method);
      conditions.push(`p.payment_method = $${params.length}`);
    }
    if (from && DATE_REGEX.test(from)) {
      params.push(from);
      conditions.push(`p.payment_date >= $${params.length}::date`);
    }
    if (to && DATE_REGEX.test(to)) {
      params.push(to);
      conditions.push(`p.payment_date <= $${params.length}::date`);
    }
    if (search) {
      params.push(`%${search}%`);
      conditions.push(
        `(m.name ILIKE $${params.length} OR mp.plan_name ILIKE $${params.length} OR p.payment_id::text = $${params.length})`,
      );
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [paymentsRes, totalsRes, methodsRes] = await Promise.all([
      pool.query(
        `
        SELECT
          p.payment_id,
          p.subscription_id,
          p.amount::float AS amount,
          p.payment_date::text AS payment_date,
          p.payment_method,
          m.member_id,
          m.name AS member_name,
          mp.plan_name,
          s.status AS subscription_status,
          s.start_date::text AS subscription_start_date,
          s.end_date::text AS subscription_end_date
        FROM payments p
        JOIN subscriptions s ON s.subscription_id = p.subscription_id
        JOIN members m ON m.member_id = s.member_id
        JOIN membership_plans mp ON mp.plan_id = s.plan_id
        ${whereClause}
        ORDER BY p.payment_date DESC, p.payment_id DESC
        `,
        params,
      ),
      pool.query(
        `
        SELECT
          COALESCE(SUM(p.amount), 0)::float AS filtered_total,
          COUNT(*)::int AS filtered_count,
          (SELECT COALESCE(SUM(amount), 0)::float FROM payments) AS overall_total
        FROM payments p
        JOIN subscriptions s ON s.subscription_id = p.subscription_id
        JOIN members m ON m.member_id = s.member_id
        JOIN membership_plans mp ON mp.plan_id = s.plan_id
        ${whereClause}
        `,
        params,
      ),
      pool.query('SELECT DISTINCT payment_method FROM payments ORDER BY payment_method ASC'),
    ]);

    const dbMethods = methodsRes.rows.map((r) => r.payment_method);
    const supportedMethods = Array.from(new Set([...PAYMENT_METHODS, ...dbMethods]));

    res.json({
      payments: paymentsRes.rows,
      totals: totalsRes.rows[0],
      supportedMethods,
    });
  } catch (error) {
    handleDbError(res, error, 'Failed to retrieve payment records.');
  }
});

router.post('/payments', async (req, res) => {
  const client = await pool.connect();
  try {
    const subscription_id = parsePositiveInt(req.body.subscription_id);
    const amount = parsePositiveMoney(req.body.amount);
    const payment_date = String(req.body.payment_date || '').trim();
    const payment_method = String(req.body.payment_method || '').trim();

    if (!subscription_id || !amount || !payment_date || !payment_method) {
      return res.status(400).json({
        error: 'Subscription, positive amount (EGP), payment date, and payment method are required.',
      });
    }
    if (!DATE_REGEX.test(payment_date)) {
      return res.status(400).json({ error: 'Payment date must be YYYY-MM-DD.' });
    }
    if (!PAYMENT_METHODS.includes(payment_method as any)) {
      return res.status(400).json({
        error: `Payment method must be one of: ${PAYMENT_METHODS.join(', ')}.`,
      });
    }

    await client.query('BEGIN');
    const subCheck = await client.query(
      'SELECT subscription_id FROM subscriptions WHERE subscription_id = $1',
      [subscription_id],
    );
    if (subCheck.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Referenced subscription was not found.' });
    }

    const result = await client.query(
      `
      INSERT INTO payments (subscription_id, amount, payment_date, payment_method)
      VALUES ($1, $2, $3::date, $4)
      RETURNING payment_id, subscription_id, amount::float AS amount, payment_date::text AS payment_date, payment_method
      `,
      [subscription_id, amount, payment_date, payment_method],
    );

    await client.query('COMMIT');
    res.status(201).json({ payment: result.rows[0] });
  } catch (error) {
    await client.query('ROLLBACK');
    handleDbError(res, error, 'Failed to record payment.');
  } finally {
    client.release();
  }
});

// ============================================================================
// 7. TRAINING SESSIONS
// ============================================================================
router.get('/sessions', async (req, res) => {
  try {
    const search = String(req.query.search || '').trim();
    const trainerId = parsePositiveInt(req.query.trainer_id);
    const date = String(req.query.date || '').trim();

    const params: any[] = [];
    const conditions: string[] = [];

    if (search) {
      params.push(`%${search}%`);
      conditions.push(`(gs.session_name ILIKE $${params.length} OR t.name ILIKE $${params.length})`);
    }
    if (trainerId) {
      params.push(trainerId);
      conditions.push(`gs.trainer_id = $${params.length}`);
    }
    if (date && DATE_REGEX.test(date)) {
      params.push(date);
      conditions.push(`gs.session_date = $${params.length}::date`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await pool.query(
      `
      SELECT
        gs.session_id,
        gs.trainer_id,
        t.name AS trainer_name,
        t.specialization AS trainer_specialization,
        gs.session_date::text AS session_date,
        gs.session_name,
        TO_CHAR(gs.start_time, 'HH24:MI') AS start_time,
        TO_CHAR(gs.end_time, 'HH24:MI') AS end_time,
        gs.capacity,
        COUNT(sb.booking_id) FILTER (WHERE sb.attendance_status != 'Cancelled')::int AS booked_count,
        COUNT(sb.booking_id)::int AS total_bookings_count,
        (COUNT(sb.booking_id) FILTER (WHERE sb.attendance_status != 'Cancelled') >= gs.capacity) AS is_full
      FROM gym_sessions gs
      JOIN trainers t ON t.trainer_id = gs.trainer_id
      LEFT JOIN session_bookings sb ON sb.session_id = gs.session_id
      ${whereClause}
      GROUP BY gs.session_id, gs.trainer_id, t.name, t.specialization, gs.session_date, gs.session_name, gs.start_time, gs.end_time, gs.capacity
      ORDER BY gs.session_date DESC, gs.start_time ASC
      `,
      params,
    );

    res.json({ sessions: result.rows });
  } catch (error) {
    handleDbError(res, error, 'Failed to retrieve training sessions.');
  }
});

router.post('/sessions', async (req, res) => {
  try {
    const trainer_id = parsePositiveInt(req.body.trainer_id);
    const session_date = String(req.body.session_date || '').trim();
    const session_name = String(req.body.session_name || '').trim();
    const start_time = String(req.body.start_time || '').trim();
    const end_time = String(req.body.end_time || '').trim();
    const capacity = parsePositiveInt(req.body.capacity);

    if (!trainer_id || !session_date || !session_name || !start_time || !end_time || !capacity) {
      return res.status(400).json({ error: 'All session fields and positive capacity are required.' });
    }
    if (!DATE_REGEX.test(session_date)) {
      return res.status(400).json({ error: 'Session date must be YYYY-MM-DD.' });
    }
    if (!TIME_REGEX.test(start_time) || !TIME_REGEX.test(end_time)) {
      return res.status(400).json({ error: 'Start and end times must be HH:MM.' });
    }
    if (end_time <= start_time) {
      return res.status(400).json({ error: 'End time must be later than start time.' });
    }

    const trainerCheck = await pool.query('SELECT trainer_id FROM trainers WHERE trainer_id = $1', [trainer_id]);
    if (trainerCheck.rowCount === 0) {
      return res.status(404).json({ error: 'Selected trainer was not found.' });
    }

    const result = await pool.query(
      `
      INSERT INTO gym_sessions (trainer_id, session_date, session_name, start_time, end_time, capacity)
      VALUES ($1, $2::date, $3, $4::time, $5::time, $6)
      RETURNING session_id, trainer_id, session_date::text AS session_date, session_name, TO_CHAR(start_time, 'HH24:MI') AS start_time, TO_CHAR(end_time, 'HH24:MI') AS end_time, capacity
      `,
      [trainer_id, session_date, session_name, start_time, end_time, capacity],
    );

    res.status(201).json({ session: result.rows[0] });
  } catch (error) {
    handleDbError(res, error, 'Failed to create training session.');
  }
});

router.put('/sessions/:id', async (req, res) => {
  const client = await pool.connect();
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid session ID.' });

    const trainer_id = parsePositiveInt(req.body.trainer_id);
    const session_date = String(req.body.session_date || '').trim();
    const session_name = String(req.body.session_name || '').trim();
    const start_time = String(req.body.start_time || '').trim();
    const end_time = String(req.body.end_time || '').trim();
    const capacity = parsePositiveInt(req.body.capacity);

    if (!trainer_id || !session_date || !session_name || !start_time || !end_time || !capacity) {
      return res.status(400).json({ error: 'All session fields and positive capacity are required.' });
    }
    if (!DATE_REGEX.test(session_date)) {
      return res.status(400).json({ error: 'Session date must be YYYY-MM-DD.' });
    }
    if (!TIME_REGEX.test(start_time) || !TIME_REGEX.test(end_time)) {
      return res.status(400).json({ error: 'Start and end times must be HH:MM.' });
    }
    if (end_time <= start_time) {
      return res.status(400).json({ error: 'End time must be later than start time.' });
    }

    await client.query('BEGIN');
    const activeBookingsRes = await client.query(
      `SELECT COUNT(*)::int AS active_count FROM session_bookings WHERE session_id = $1 AND attendance_status != 'Cancelled'`,
      [id],
    );
    const activeCount = Number(activeBookingsRes.rows[0]?.active_count || 0);
    if (capacity < activeCount) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        error: `Capacity cannot be lower than current active bookings (${activeCount}).`,
      });
    }

    const result = await client.query(
      `
      UPDATE gym_sessions
      SET trainer_id = $1, session_date = $2::date, session_name = $3, start_time = $4::time, end_time = $5::time, capacity = $6
      WHERE session_id = $7
      RETURNING session_id, trainer_id, session_date::text AS session_date, session_name, TO_CHAR(start_time, 'HH24:MI') AS start_time, TO_CHAR(end_time, 'HH24:MI') AS end_time, capacity
      `,
      [trainer_id, session_date, session_name, start_time, end_time, capacity, id],
    );

    if (result.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Training session not found.' });
    }

    await client.query('COMMIT');
    res.json({ session: result.rows[0] });
  } catch (error) {
    await client.query('ROLLBACK');
    handleDbError(res, error, 'Failed to update training session.');
  } finally {
    client.release();
  }
});

router.delete('/sessions/:id', async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid session ID.' });

    const result = await pool.query(
      'DELETE FROM gym_sessions WHERE session_id = $1 RETURNING session_id',
      [id],
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Training session not found.' });
    }
    res.json({ deletedId: id });
  } catch (error: any) {
    if (error?.code === '23503') {
      return res.status(409).json({
        error: 'Cannot delete this session because members have bookings linked to it.',
      });
    }
    handleDbError(res, error, 'Failed to delete training session.');
  }
});

// ============================================================================
// 8. SESSION BOOKINGS & ATTENDANCE
// ============================================================================
router.get('/bookings', async (req, res) => {
  try {
    const search = String(req.query.search || '').trim();
    const sessionDate = String(req.query.session_date || '').trim();
    const attendanceStatus = String(req.query.attendance_status || '').trim();

    const params: any[] = [];
    const conditions: string[] = [];

    if (search) {
      params.push(`%${search}%`);
      conditions.push(
        `(m.name ILIKE $${params.length} OR gs.session_name ILIKE $${params.length} OR t.name ILIKE $${params.length})`,
      );
    }
    if (sessionDate && DATE_REGEX.test(sessionDate)) {
      params.push(sessionDate);
      conditions.push(`gs.session_date = $${params.length}::date`);
    }
    if (attendanceStatus && attendanceStatus !== 'All') {
      params.push(attendanceStatus);
      conditions.push(`sb.attendance_status = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [bookingsRes, statsRes] = await Promise.all([
      pool.query(
        `
        SELECT
          sb.booking_id,
          sb.member_id,
          sb.session_id,
          sb.attendance_status,
          sb.booking_date::text AS booking_date,
          m.name AS member_name,
          m.phone AS member_phone,
          gs.session_name,
          gs.session_date::text AS session_date,
          TO_CHAR(gs.start_time, 'HH24:MI') AS start_time,
          TO_CHAR(gs.end_time, 'HH24:MI') AS end_time,
          gs.capacity AS session_capacity,
          t.name AS trainer_name,
          t.specialization AS trainer_specialization
        FROM session_bookings sb
        JOIN members m ON m.member_id = sb.member_id
        JOIN gym_sessions gs ON gs.session_id = sb.session_id
        JOIN trainers t ON t.trainer_id = gs.trainer_id
        ${whereClause}
        ORDER BY gs.session_date DESC, sb.booking_id DESC
        `,
        params,
      ),
      pool.query(`
        SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE attendance_status = 'Booked')::int AS booked,
          COUNT(*) FILTER (WHERE attendance_status = 'Attended')::int AS attended,
          COUNT(*) FILTER (WHERE attendance_status = 'Cancelled')::int AS cancelled,
          COUNT(*) FILTER (WHERE attendance_status = 'No-Show')::int AS no_show
        FROM session_bookings
      `),
    ]);

    res.json({
      bookings: bookingsRes.rows,
      stats: statsRes.rows[0],
      supportedStatuses: ATTENDANCE_STATUSES,
    });
  } catch (error) {
    handleDbError(res, error, 'Failed to retrieve session bookings.');
  }
});

router.post('/bookings', async (req, res) => {
  const client = await pool.connect();
  try {
    const member_id = parsePositiveInt(req.body.member_id);
    const session_id = parsePositiveInt(req.body.session_id);
    const attendance_status = String(req.body.attendance_status || 'Booked').trim();
    const booking_date = String(req.body.booking_date || todayISO()).trim();

    if (!member_id || !session_id) {
      return res.status(400).json({ error: 'Member and training session are required.' });
    }
    if (!ATTENDANCE_STATUSES.includes(attendance_status as any)) {
      return res.status(400).json({ error: 'Invalid attendance status.' });
    }
    if (!DATE_REGEX.test(booking_date)) {
      return res.status(400).json({ error: 'Booking date must be YYYY-MM-DD.' });
    }

    await client.query('BEGIN');

    const memberRes = await client.query('SELECT member_id FROM members WHERE member_id = $1', [member_id]);
    if (memberRes.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Selected member was not found.' });
    }

    // Lock session row to prevent concurrent overbooking
    const sessionRes = await client.query(
      'SELECT session_id, capacity FROM gym_sessions WHERE session_id = $1 FOR UPDATE',
      [session_id],
    );
    if (sessionRes.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Selected training session was not found.' });
    }
    const capacity = Number(sessionRes.rows[0].capacity);

    if (attendance_status !== 'Cancelled') {
      const dupCheck = await client.query(
        `
        SELECT booking_id FROM session_bookings
        WHERE member_id = $1 AND session_id = $2 AND attendance_status != 'Cancelled'
        `,
        [member_id, session_id],
      );
      if ((dupCheck.rowCount || 0) > 0) {
        await client.query('ROLLBACK');
        return res.status(409).json({
          error: 'This member already has an active booking for the selected session.',
        });
      }

      const countRes = await client.query(
        `SELECT COUNT(*)::int AS active_count FROM session_bookings WHERE session_id = $1 AND attendance_status != 'Cancelled'`,
        [session_id],
      );
      const currentBooked = Number(countRes.rows[0]?.active_count || 0);
      if (currentBooked >= capacity) {
        await client.query('ROLLBACK');
        return res.status(409).json({
          error: `Session capacity (${capacity}) has been reached. Cannot exceed session capacity.`,
        });
      }
    }

    const insertRes = await client.query(
      `
      INSERT INTO session_bookings (member_id, session_id, attendance_status, booking_date)
      VALUES ($1, $2, $3, $4::date)
      RETURNING booking_id, member_id, session_id, attendance_status, booking_date::text AS booking_date
      `,
      [member_id, session_id, attendance_status, booking_date],
    );

    await client.query('COMMIT');
    res.status(201).json({ booking: insertRes.rows[0] });
  } catch (error) {
    await client.query('ROLLBACK');
    handleDbError(res, error, 'Failed to create booking.');
  } finally {
    client.release();
  }
});

router.put('/bookings/:id', async (req, res) => {
  const client = await pool.connect();
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid booking ID.' });

    const attendance_status = String(req.body.attendance_status || '').trim();
    if (!ATTENDANCE_STATUSES.includes(attendance_status as any)) {
      return res.status(400).json({ error: 'Invalid attendance status.' });
    }

    await client.query('BEGIN');

    const existingRes = await client.query(
      'SELECT booking_id, session_id, attendance_status FROM session_bookings WHERE booking_id = $1 FOR UPDATE',
      [id],
    );
    if (existingRes.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Booking not found.' });
    }

    const existing = existingRes.rows[0];
    if (existing.attendance_status === 'Cancelled' && attendance_status !== 'Cancelled') {
      const sessionRes = await client.query(
        'SELECT capacity FROM gym_sessions WHERE session_id = $1 FOR UPDATE',
        [existing.session_id],
      );
      const capacity = Number(sessionRes.rows[0].capacity);
      const countRes = await client.query(
        `SELECT COUNT(*)::int AS active_count FROM session_bookings WHERE session_id = $1 AND attendance_status != 'Cancelled'`,
        [existing.session_id],
      );
      const activeCount = Number(countRes.rows[0]?.active_count || 0);
      if (activeCount >= capacity) {
        await client.query('ROLLBACK');
        return res.status(409).json({
          error: `Cannot reinstate booking because session capacity (${capacity}) is full.`,
        });
      }
    }

    const updated = await client.query(
      `
      UPDATE session_bookings
      SET attendance_status = $1
      WHERE booking_id = $2
      RETURNING booking_id, member_id, session_id, attendance_status, booking_date::text AS booking_date
      `,
      [attendance_status, id],
    );

    await client.query('COMMIT');
    res.json({ booking: updated.rows[0] });
  } catch (error) {
    await client.query('ROLLBACK');
    handleDbError(res, error, 'Failed to update booking attendance.');
  } finally {
    client.release();
  }
});

router.delete('/bookings/:id', async (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ error: 'Invalid booking ID.' });

    const result = await pool.query(
      'DELETE FROM session_bookings WHERE booking_id = $1 RETURNING booking_id',
      [id],
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Booking not found.' });
    }
    res.json({ deletedId: id });
  } catch (error) {
    handleDbError(res, error, 'Failed to delete booking.');
  }
});

// ============================================================================
// 9. REPORTS & BUSINESS INSIGHTS
// ============================================================================
router.get('/reports', async (req, res) => {
  try {
    const today = todayISO();
    const from = String(req.query.from || '').trim();
    const to = String(req.query.to || '').trim();

    const payParams: any[] = [];
    const payConds: string[] = [];
    if (from && DATE_REGEX.test(from)) {
      payParams.push(from);
      payConds.push(`p.payment_date >= $${payParams.length}::date`);
    }
    if (to && DATE_REGEX.test(to)) {
      payParams.push(to);
      payConds.push(`p.payment_date <= $${payParams.length}::date`);
    }
    const payWhere = payConds.length > 0 ? `WHERE ${payConds.join(' AND ')}` : '';

    const bookParams: any[] = [];
    const bookConds: string[] = [];
    if (from && DATE_REGEX.test(from)) {
      bookParams.push(from);
      bookConds.push(`gs.session_date >= $${bookParams.length}::date`);
    }
    if (to && DATE_REGEX.test(to)) {
      bookParams.push(to);
      bookConds.push(`gs.session_date <= $${bookParams.length}::date`);
    }
    const bookWhere = bookConds.length > 0 ? `WHERE ${bookConds.join(' AND ')}` : '';

    const [
      revenueByMonthRes,
      popularPlansRes,
      topMembersRes,
      topTrainersRes,
      mostBookedSessionsRes,
      attendanceRes,
      membersWithoutBookingsRes,
      subscriptionCountsRes,
      avgPlanPriceRes,
    ] = await Promise.all([
      pool.query(
        `
        SELECT
          TO_CHAR(p.payment_date, 'YYYY-MM') AS month,
          TO_CHAR(p.payment_date, 'Mon YYYY') AS label,
          COALESCE(SUM(p.amount), 0)::float AS revenue,
          COUNT(*)::int AS transactions
        FROM payments p
        ${payWhere}
        GROUP BY TO_CHAR(p.payment_date, 'YYYY-MM'), TO_CHAR(p.payment_date, 'Mon YYYY')
        ORDER BY month ASC
        `,
        payParams,
      ),
      pool.query(`
        SELECT
          mp.plan_id,
          mp.plan_name,
          mp.duration_months,
          mp.price::float AS price,
          COUNT(DISTINCT s.subscription_id)::int AS subscription_count,
          COALESCE(SUM(p.amount), 0)::float AS total_revenue
        FROM membership_plans mp
        LEFT JOIN subscriptions s ON s.plan_id = mp.plan_id
        LEFT JOIN payments p ON p.subscription_id = s.subscription_id
        GROUP BY mp.plan_id, mp.plan_name, mp.duration_months, mp.price
        ORDER BY subscription_count DESC, total_revenue DESC
      `),
      pool.query(`
        SELECT
          m.member_id,
          m.name,
          m.email,
          COUNT(s.subscription_id)::int AS subscription_count,
          MAX(s.end_date)::text AS latest_end_date
        FROM members m
        JOIN subscriptions s ON s.member_id = m.member_id
        GROUP BY m.member_id, m.name, m.email
        HAVING COUNT(s.subscription_id) >= 1
        ORDER BY subscription_count DESC, m.name ASC
        LIMIT 8
      `),
      pool.query(`
        SELECT
          t.trainer_id,
          t.name,
          t.specialization,
          COUNT(DISTINCT gs.session_id)::int AS session_count,
          COUNT(sb.booking_id) FILTER (WHERE sb.attendance_status != 'Cancelled')::int AS total_attendees
        FROM trainers t
        LEFT JOIN gym_sessions gs ON gs.trainer_id = t.trainer_id
        LEFT JOIN session_bookings sb ON sb.session_id = gs.session_id
        GROUP BY t.trainer_id, t.name, t.specialization
        ORDER BY session_count DESC, total_attendees DESC
      `),
      pool.query(
        `
        SELECT
          gs.session_id,
          gs.session_name,
          gs.session_date::text AS session_date,
          gs.capacity,
          t.name AS trainer_name,
          COUNT(sb.booking_id) FILTER (WHERE sb.attendance_status != 'Cancelled')::int AS booking_count
        FROM gym_sessions gs
        JOIN trainers t ON t.trainer_id = gs.trainer_id
        LEFT JOIN session_bookings sb ON sb.session_id = gs.session_id
        ${bookWhere}
        GROUP BY gs.session_id, gs.session_name, gs.session_date, gs.capacity, t.name
        ORDER BY booking_count DESC, gs.session_date DESC
        LIMIT 8
        `,
        bookParams,
      ),
      pool.query(
        `
        SELECT
          COUNT(*)::int AS total_bookings,
          COUNT(*) FILTER (WHERE sb.attendance_status = 'Attended')::int AS attended,
          COUNT(*) FILTER (WHERE sb.attendance_status = 'Booked')::int AS booked,
          COUNT(*) FILTER (WHERE sb.attendance_status = 'No-Show')::int AS no_show,
          COUNT(*) FILTER (WHERE sb.attendance_status = 'Cancelled')::int AS cancelled
        FROM session_bookings sb
        JOIN gym_sessions gs ON gs.session_id = sb.session_id
        ${bookWhere}
        `,
        bookParams,
      ),
      pool.query(`
        SELECT
          m.member_id,
          m.name,
          m.phone,
          m.email,
          m.gender
        FROM members m
        LEFT JOIN session_bookings sb ON sb.member_id = m.member_id
        WHERE sb.booking_id IS NULL
        ORDER BY m.name ASC
      `),
      pool.query(
        `
        SELECT
          COUNT(*) FILTER (WHERE status = 'Active')::int AS stored_active,
          COUNT(*) FILTER (WHERE status = 'Expired')::int AS stored_expired,
          COUNT(*) FILTER (WHERE status = 'Active' AND end_date >= $1::date)::int AS truly_active,
          COUNT(*) FILTER (WHERE status = 'Active' AND end_date < $1::date)::int AS active_past_due
        FROM subscriptions
        `,
        [today],
      ),
      pool.query(`
        SELECT COALESCE(ROUND(AVG(price), 2), 0)::float AS average_price
        FROM membership_plans
      `),
    ]);

    const att = attendanceRes.rows[0];
    const completedTotal = Number(att.attended) + Number(att.no_show);
    const totalNonCancelled = Number(att.attended) + Number(att.booked) + Number(att.no_show);
    const attendanceRate =
      completedTotal > 0
        ? Math.round((Number(att.attended) / completedTotal) * 1000) / 10
        : totalNonCancelled > 0
          ? Math.round((Number(att.attended) / totalNonCancelled) * 1000) / 10
          : 0;

    res.json({
      revenueByMonth: revenueByMonthRes.rows,
      popularPlans: popularPlansRes.rows,
      mostPopularPlan: popularPlansRes.rows[0] || null,
      topMembersBySubscriptions: topMembersRes.rows,
      topTrainersBySessions: topTrainersRes.rows,
      mostBookedSessions: mostBookedSessionsRes.rows,
      attendance: {
        ...att,
        attendanceRate,
      },
      membersWithoutBookings: membersWithoutBookingsRes.rows,
      subscriptionCounts: subscriptionCountsRes.rows[0],
      averagePlanPrice: Number(avgPlanPriceRes.rows[0]?.average_price || 0),
    });
  } catch (error) {
    handleDbError(res, error, 'Failed to generate analytical reports.');
  }
});

// Keep sql import referenced cleanly if needed for health checks
router.get('/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', timestamp: sql`NOW()` });
  } catch (error) {
    res.status(503).json({ status: 'error' });
  }
});

export default router;
