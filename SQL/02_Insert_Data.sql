-- Gym Management System - Sample Data
-- PostgreSQL / pgAdmin 4
-- IMPORTANT: Run this script only after creating the 7 tables.
-- It assumes all 7 tables are EMPTY and their identity IDs start at 1.
-- All names and records below are fictional sample data (not real customer records).

BEGIN;

-- 1) MEMBERS
INSERT INTO members (name, phone, email, date_of_birth, gender) VALUES
('Ahmed Mohamed', '01010000001', 'ahmed.m@example.com', '1998-04-12', 'Male'),
('Mariam Ali', '01010000002', 'mariam.a@example.com', '2001-09-23', 'Female'),
('Omar Hassan', '01010000003', 'omar.h@example.com', '1995-01-08', 'Male'),
('Nour Khaled', '01010000004', 'nour.k@example.com', '2000-06-17', 'Female'),
('Youssef Adel', '01010000005', 'youssef.a@example.com', '1997-11-02', 'Male'),
('Salma Tarek', '01010000006', 'salma.t@example.com', '2002-03-29', 'Female'),
('Karim Samir', '01010000007', 'karim.s@example.com', '1994-08-14', 'Male'),
('Farah Mostafa', '01010000008', 'farah.m@example.com', '1999-12-05', 'Female'),
('Ziad Ashraf', '01010000009', 'ziad.a@example.com', '2003-02-19', 'Male'),
('Jana Mahmoud', '01010000010', 'jana.m@example.com', '2001-07-30', 'Female'),
('Hana Ibrahim', '01010000011', 'hana.i@example.com', '1996-10-11', 'Female'),
('Amr Fathy', '01010000012', 'amr.f@example.com', '1993-05-26', 'Male');

-- 2) TRAINERS
INSERT INTO trainers (name, phone, email, specialization) VALUES
('Mostafa Nabil', '01120000001', 'mostafa.n@example.com', 'Strength Training'),
('Dina Sherif', '01120000002', 'dina.s@example.com', 'Yoga and Flexibility'),
('Hossam Ezz', '01120000003', 'hossam.e@example.com', 'Cardio Fitness'),
('Rana Wael', '01120000004', 'rana.w@example.com', 'CrossFit');

-- 3) MEMBERSHIP PLANS
INSERT INTO membership_plans (plan_name, duration_months, price) VALUES
('Basic Monthly', 1, 600.00),
('Standard Quarterly', 3, 1500.00),
('Premium Half-Year', 6, 2700.00),
('Annual Elite', 12, 4800.00);

-- 4) SUBSCRIPTIONS
-- member_id values refer to the member insertion order above.
-- plan_id values refer to the plan insertion order above.
INSERT INTO subscriptions (member_id, plan_id, start_date, end_date, status) VALUES
(1, 2, '2026-01-01', '2026-03-31', 'Expired'),
(2, 3, '2026-09-01', '2027-02-28', 'Active'),
(3, 1, '2026-11-01', '2026-11-30', 'Expired'),
(4, 4, '2026-06-01', '2027-05-31', 'Active'),
(5, 2, '2026-10-15', '2027-01-14', 'Active'),
(6, 1, '2026-12-01', '2026-12-31', 'Active'),
(7, 3, '2026-03-01', '2026-08-31', 'Expired'),
(8, 2, '2026-08-01', '2026-10-31', 'Expired'),
(9, 1, '2026-11-15', '2026-12-14', 'Active'),
(10, 4, '2026-04-01', '2027-03-31', 'Active'),
(11, 3, '2026-10-01', '2027-03-31', 'Active'),
(12, 2, '2026-07-01', '2026-09-30', 'Expired'),
(1, 1, '2026-12-01', '2026-12-31', 'Active'),
(3, 2, '2026-12-01', '2027-02-28', 'Active'),
(8, 1, '2026-12-01', '2026-12-31', 'Active');

-- 5) PAYMENTS
-- subscription_id values refer to the subscription insertion order above.
INSERT INTO payments (subscription_id, amount, payment_date, payment_method) VALUES
(1, 1500.00, '2026-01-01', 'Cash'),
(2, 2700.00, '2026-09-01', 'Card'),
(3, 600.00, '2026-11-01', 'Cash'),
(4, 4800.00, '2026-06-01', 'Card'),
(5, 1500.00, '2026-10-15', 'Wallet'),
(6, 600.00, '2026-12-01', 'Cash'),
(7, 2700.00, '2026-03-01', 'Card'),
(8, 1500.00, '2026-08-01', 'Cash'),
(9, 600.00, '2026-11-15', 'Wallet'),
(10, 4800.00, '2026-04-01', 'Card'),
(11, 2700.00, '2026-10-01', 'Card'),
(12, 1500.00, '2026-07-01', 'Cash'),
(13, 600.00, '2026-12-01', 'Wallet'),
(14, 1500.00, '2026-12-01', 'Card'),
(15, 600.00, '2026-12-01', 'Cash'),
(2, 500.00, '2026-10-01', 'Cash'),
(4, 1000.00, '2026-07-01', 'Cash'),
(10, 800.00, '2026-08-01', 'Wallet'),
(11, 500.00, '2026-11-01', 'Cash'),
(5, 300.00, '2026-11-01', 'Card');

-- 6) GYM SESSIONS
-- trainer_id values refer to the trainer insertion order above.
INSERT INTO gym_sessions (trainer_id, session_date, session_name, start_time, end_time, capacity) VALUES
(1, '2026-12-07', 'Strength Basics', '09:00', '10:00', 12),
(2, '2026-12-07', 'Morning Yoga', '10:30', '11:30', 15),
(3, '2026-12-07', 'Cardio Blast', '12:00', '13:00', 10),
(4, '2026-12-08', 'CrossFit Challenge', '09:00', '10:00', 8),
(1, '2026-12-08', 'Weight Training', '11:00', '12:00', 12),
(2, '2026-12-09', 'Stretch and Relax', '10:00', '11:00', 15),
(3, '2026-12-09', 'HIIT Cardio', '17:00', '18:00', 10),
(4, '2026-12-10', 'CrossFit Advanced', '18:00', '19:00', 8),
(1, '2026-12-11', 'Full Body Workout', '16:00', '17:00', 12),
(2, '2026-12-11', 'Evening Yoga', '19:00', '20:00', 15);

-- 7) SESSION BOOKINGS
-- session_id values refer to the session insertion order above.
INSERT INTO session_bookings (member_id, session_id, attendance_status, booking_date) VALUES
(1, 1, 'Attended', '2026-12-05'),
(2, 2, 'Attended', '2026-12-05'),
(3, 3, 'Booked', '2026-12-06'),
(4, 4, 'Booked', '2026-12-06'),
(5, 5, 'Attended', '2026-12-06'),
(6, 6, 'Booked', '2026-12-06'),
(7, 7, 'Booked', '2026-12-06'),
(8, 8, 'Booked', '2026-12-06'),
(9, 9, 'Booked', '2026-12-06'),
(10, 10, 'Booked', '2026-12-06'),
(1, 2, 'Attended', '2026-12-05'),
(2, 3, 'Booked', '2026-12-06'),
(3, 1, 'Attended', '2026-12-05'),
(4, 5, 'Booked', '2026-12-06'),
(5, 1, 'Attended', '2026-12-05'),
(6, 2, 'Booked', '2026-12-06'),
(7, 3, 'Booked', '2026-12-06'),
(8, 4, 'Booked', '2026-12-06'),
(9, 5, 'Booked', '2026-12-06'),
(10, 6, 'Booked', '2026-12-06'),
(11, 7, 'Booked', '2026-12-06'),
(12, 8, 'Booked', '2026-12-06'),
(11, 9, 'Booked', '2026-12-06'),
(12, 10, 'Booked', '2026-12-06'),
(1, 5, 'Attended', '2026-12-06');

COMMIT;

-- Quick verification after running:
-- SELECT 'members' AS table_name, COUNT(*) FROM members
-- UNION ALL SELECT 'trainers', COUNT(*) FROM trainers
-- UNION ALL SELECT 'membership_plans', COUNT(*) FROM membership_plans
-- UNION ALL SELECT 'subscriptions', COUNT(*) FROM subscriptions
-- UNION ALL SELECT 'payments', COUNT(*) FROM payments
-- UNION ALL SELECT 'gym_sessions', COUNT(*) FROM gym_sessions
-- UNION ALL SELECT 'session_bookings', COUNT(*) FROM session_bookings;
