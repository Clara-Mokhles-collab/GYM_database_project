# Gym Management System
## Database Project – Team Plan & Implementation Guide

### 1. Project Overview

The Gym Management System is a database application designed to manage the daily operations of a gym.

The system will help gym administrators manage members, trainers, membership plans, subscriptions, payments, and training sessions.

The main goal is to design and implement a well-structured relational database that stores gym information efficiently, maintains data integrity, and supports different management operations through SQL queries.

After completing the database, we will develop a simple application connected to it as an additional project feature.

---

### 2. Project Objectives

The system aims to:

- Manage gym members and their personal information.
- Store trainer information and specialties.
- Create and manage different membership plans.
- Track members' subscriptions and expiration dates.
- Record membership payments.
- Organize training sessions and assign trainers.
- Allow members to book training sessions.
- Track members' attendance in sessions.
- Generate useful reports about memberships, payments, and sessions.

---

### 3. Database Tables

We will initially implement the following 7 tables:

| Table Name | Description |
|---|---|
| Member | Stores gym members' information. |
| Trainer | Stores trainers' information and specialties. |
| MembershipPlan | Stores available membership plans, prices, and durations. |
| Subscription | Records members' subscriptions and their validity periods. |
| Payment | Records payments made for subscriptions. |
| Session | Stores training sessions, schedules, capacities, and assigned trainers. |
| SessionBooking | Records members' bookings and attendance status for sessions. |

The final table structure and attributes will be confirmed after completing the ERD and Relational Mapping.

---

### 4. Team Distribution

The project is divided among four team members.

**Member 1 – Members & Subscriptions**
- Member table.
- Subscription table.
- SQL table creation.
- Constraints and relationships.
- Sample data insertion.

**Member 2 – Membership Plans & Payments**
- MembershipPlan table.
- Payment table.
- SQL table creation.
- Constraints and relationships.
- Sample data insertion.

**Member 3 – Trainers & Sessions**
- Trainer table.
- Session table.
- SQL table creation.
- Constraints and relationships.
- Sample data insertion.

**Member 4 – Session Bookings & Integration**
- SessionBooking table.
- SQL table creation.
- Constraints and relationships.
- Sample data insertion.
- Collecting and integrating the team's SQL files.
- Checking consistency between all tables.

**Important:** Every team member is responsible for testing and understanding their own work. All members should also understand the overall database design.

---

### 5. Project Timeline & Implementation Steps

#### Phase 1: ERD Design – Day 1

**Responsible:** Member 1 and Member 2.

Tasks:
- Identify all entities.
- Identify attributes for each entity.
- Determine primary keys.
- Define relationships between entities.
- Identify relationship cardinalities (1:1, 1:M, M:N).
- Draw the Entity Relationship Diagram (ERD).

**Deliverable:** A complete ERD diagram.

#### Phase 2: Relational Mapping – Day 2

**Responsible:** Member 3 and Member 4.

Tasks:
- Convert the ERD into relational tables.
- Identify Primary Keys (PK).
- Identify Foreign Keys (FK).
- Resolve Many-to-Many relationships using junction tables.
- Define composite keys if necessary.
- Ensure all relationships are correctly represented.

**Deliverable:** Complete Relational Mapping.

#### Phase 3: Review & Normalization – Day 3

**Responsible:** All four members.

Tasks:
- Compare the ERD with the Relational Mapping.
- Verify all relationships and foreign keys.
- Review the attributes of each table.
- Apply normalization rules (1NF, 2NF, and 3NF).
- Agree on data types and constraints.
- Approve the final database structure.

**Deliverable:** Final approved database design.

#### Phase 4: SQL Table Creation – Day 4 (Saturday)

**Responsible:** All four members.

Tasks:
- Create the database using PostgreSQL.
- Write CREATE TABLE statements.
- Define primary and foreign keys.
- Apply constraints such as:
  - NOT NULL
  - UNIQUE
  - CHECK
  - DEFAULT
- Test table creation.
- Ensure the tables are created in the correct dependency order.

**Deliverable:** Complete SQL table creation scripts.

#### Phase 5: Data Insertion – Day 5

Tasks:
- Insert realistic sample data into all tables.
- Ensure foreign key values reference existing records.
- Test INSERT statements.
- Verify that data is stored correctly.

**Deliverable:** SQL INSERT scripts and populated database.

#### Phase 6: SQL Queries – Day 6

Each team member will prepare SQL queries related to the project.

Required SQL concepts:

- SELECT and WHERE.
- ORDER BY.
- INNER JOIN and LEFT JOIN.
- GROUP BY and HAVING.
- Aggregate Functions (COUNT, SUM, AVG, MAX, MIN).
- Subqueries.

Examples of useful queries:

1. Display all gym members.
2. Display active subscriptions.
3. Find members whose subscriptions have expired.
4. Calculate total gym revenue.
5. Display trainers and their assigned sessions.
6. Find the most popular membership plan.
7. Display members registered in a specific session.
8. Calculate total payments made by each member.

**Deliverable:** A collection of tested SQL queries.

#### Phase 7: Testing & Integration – Day 7

**Responsible:** All four members.

Tasks:
- Run all SQL scripts together.
- Test primary and foreign key constraints.
- Test invalid data insertion.
- Check relationships between tables.
- Fix SQL errors.
- Verify that all required queries return correct results.

**Deliverable:** A fully tested database.

#### Phase 8: Application Development – After Database Completion

**Responsible:** Member 4, with support from the team when needed.

The application will provide a simple user interface connected to the PostgreSQL database.

Suggested technologies:

- Frontend: HTML, CSS, JavaScript.
- Backend: Python Flask.
- Database: PostgreSQL.

Suggested application features:

1. Dashboard: Display gym statistics.
2. Members Management: Add, view, and update members.
3. Trainers Management: View and manage trainers.
4. Membership Plans: Display available plans.
5. Subscriptions: Create and track subscriptions.
6. Payments: Record and display payments.
7. Sessions: Manage training sessions and bookings.

The application will be developed after the database is completed and tested.

---

### 6. Database Design Rules

The team must follow these rules:

- Every table must have a clearly defined Primary Key.
- Foreign Keys must correctly reference related tables.
- Appropriate data types must be selected.
- Constraints must protect data integrity.
- The database should follow 1NF, 2NF, and 3NF.
- Many-to-Many relationships must be resolved through junction tables.
- All SQL scripts must be tested before integration.

---

### 7. Final Project Deliverables

At the end of the project, the team should have:

1. Project Description and Requirements.
2. ERD Diagram.
3. Relational Mapping.
4. Normalization Documentation.
5. SQL CREATE TABLE Scripts.
6. SQL INSERT Scripts.
7. SQL Queries.
8. Testing Results.
9. Connected Application (Bonus Feature).
10. README Documentation.
11. Final Presentation.

---

### 8. Team Collaboration Rules

- Each member must complete their assigned tasks on time.
- All members must follow the approved database design.
- Any changes to the database structure must be discussed with the whole team.
- SQL files must be tested before being shared.
- All project files should be organized in one GitHub repository.
- Each member should understand the entire project, not only their assigned tables.

---

### 9. Expected Final Result

A fully functional Gym Management Database using PostgreSQL, supported by tested SQL queries, proper relational database design, and a simple connected application that demonstrates the main operations of the gym.

**Our main priority is to build a correct, organized, and well-tested database before moving to application development.**
