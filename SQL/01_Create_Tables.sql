-- 1. MEMBER TABLE
CREATE TABLE members (
    member_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    email VARCHAR(255),
    date_of_birth DATE,
    gender VARCHAR(20)
);


-- 2. TRAINER TABLE
CREATE TABLE trainers (
    trainer_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    email VARCHAR(255),
    specialization VARCHAR(100)
);


-- 3. MEMBERSHIP PLAN TABLE
CREATE TABLE membership_plans (
    plan_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    plan_name VARCHAR(100) NOT NULL,
    duration_months INT NOT NULL CHECK (duration_months > 0),
    price NUMERIC(10,2) NOT NULL CHECK (price >= 0)
);


-- 4. SUBSCRIPTION TABLE
CREATE TABLE subscriptions (
    subscription_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    member_id INT NOT NULL,
    plan_id INT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status VARCHAR(30) NOT NULL,

    CONSTRAINT fk_subscription_member
        FOREIGN KEY (member_id)
        REFERENCES members(member_id),

    CONSTRAINT fk_subscription_plan
        FOREIGN KEY (plan_id)
        REFERENCES membership_plans(plan_id),

    CONSTRAINT chk_subscription_dates
        CHECK (end_date >= start_date)
);


-- 5. PAYMENT TABLE
CREATE TABLE payments (
    payment_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    subscription_id INT NOT NULL,
    amount NUMERIC(10,2) NOT NULL CHECK (amount > 0),
    payment_date DATE NOT NULL,
    payment_method VARCHAR(50) NOT NULL,

    CONSTRAINT fk_payment_subscription
        FOREIGN KEY (subscription_id)
        REFERENCES subscriptions(subscription_id)
);


-- 6. SESSION TABLE
CREATE TABLE gym_sessions (
    session_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    trainer_id INT NOT NULL,
    session_date DATE NOT NULL,
    session_name VARCHAR(100) NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    capacity INT NOT NULL CHECK (capacity > 0),

    CONSTRAINT fk_session_trainer
        FOREIGN KEY (trainer_id)
        REFERENCES trainers(trainer_id),

    CONSTRAINT chk_session_time
        CHECK (end_time > start_time)
);


-- 7. SESSION BOOKING TABLE
CREATE TABLE session_bookings (
    booking_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    member_id INT NOT NULL,
    session_id INT NOT NULL,
    attendance_status VARCHAR(30),
    booking_date DATE NOT NULL,

    CONSTRAINT fk_booking_member
        FOREIGN KEY (member_id)
        REFERENCES members(member_id),

    CONSTRAINT fk_booking_session
        FOREIGN KEY (session_id)
        REFERENCES gym_sessions(session_id)
);