-- Gym Management System
-- SQL Queries for PostgreSQL / pgAdmin 4
-- Run 01_Create_Tables.sql and 02_Insert_Data.sql before running these queries.
-- These queries use the exact table and column names from the project.

------------------------------------------------------------
-- 1. BASIC SELECT QUERIES
------------------------------------------------------------

-- Q1. Display all gym members.
SELECT *
FROM members;

-- Q2. Display all trainers and their specializations.
SELECT trainer_id, name, specialization
FROM trainers;

-- Q3. Display all available membership plans.
SELECT plan_id, plan_name, duration_months, price
FROM membership_plans
ORDER BY price;

-- Q4. Display all gym sessions ordered by date and start time.
SELECT session_id, session_name, session_date, start_time, end_time, capacity
FROM gym_sessions
ORDER BY session_date, start_time;


------------------------------------------------------------
-- 2. WHERE, ORDER BY, AND DISTINCT
------------------------------------------------------------

-- Q5. Find all female members.
SELECT member_id, name, phone, email
FROM members
WHERE gender = 'Female';

-- Q6. Find membership plans that cost more than 1000.
SELECT plan_name, duration_months, price
FROM membership_plans
WHERE price > 1000
ORDER BY price DESC;

-- Q7. Find active subscriptions.
SELECT subscription_id, member_id, plan_id, start_date, end_date, status
FROM subscriptions
WHERE status = 'Active';

-- Q8. Display the different payment methods used.
SELECT DISTINCT payment_method
FROM payments;

-- Q9. Find sessions with a capacity of 10 or more.
SELECT session_name, session_date, capacity
FROM gym_sessions
WHERE capacity >= 10
ORDER BY capacity DESC;

-- Q10. Find members whose names start with 'A'.
SELECT member_id, name, phone
FROM members
WHERE name LIKE 'A%';


------------------------------------------------------------
-- 3. JOIN QUERIES
------------------------------------------------------------

-- Q11. Display each subscription with the member name and plan name.
SELECT
    s.subscription_id,
    m.name AS member_name,
    mp.plan_name,
    s.start_date,
    s.end_date,
    s.status
FROM subscriptions s
JOIN members m
    ON s.member_id = m.member_id
JOIN membership_plans mp
    ON s.plan_id = mp.plan_id
ORDER BY s.subscription_id;

-- Q12. Display payments with the member name and subscription details.
SELECT
    p.payment_id,
    m.name AS member_name,
    p.amount,
    p.payment_date,
    p.payment_method,
    s.subscription_id
FROM payments p
JOIN subscriptions s
    ON p.subscription_id = s.subscription_id
JOIN members m
    ON s.member_id = m.member_id