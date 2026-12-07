# Gym Management System – Database Normalization

## Introduction

Normalization is the process of organizing data in a database to reduce data redundancy, avoid data duplication, and improve data consistency.

In this project, the database is normalized into three main stages:

- First Normal Form (1NF)
- Second Normal Form (2NF)
- Third Normal Form (3NF)

The goal is to ensure that each table stores data efficiently and maintains proper relationships with other tables.

---

## 1. First Normal Form (1NF)

A table is in First Normal Form (1NF) when:

- Each column contains atomic (single) values.
- Each record is unique.
- There are no repeating groups or multiple values in one column.
- Each table has a Primary Key.

### Application in Our Project

All tables are designed to store individual values in each column, and every table has a unique Primary Key.

Examples:

- Member: Each member has one name, phone number, email, and date of birth.
- Trainer: Each trainer has one specialization and contact information.
- Payment: Each payment has one amount, date, and payment method.
- Session: Each session has one date, start time, end time, and capacity.

Therefore, all tables satisfy the requirements of 1NF.

---

## 2. Second Normal Form (2NF)

A table is in Second Normal Form (2NF) when:

- It is already in 1NF.
- All non-key attributes depend on the whole Primary Key.
- There are no partial dependencies.

### Application in Our Project

All tables use single-column Primary Keys, so there are no partial dependencies.

Examples:

- Member_ID determines all member information.
- Plan_ID determines the membership plan name, duration, and price.
- Subscription_ID determines the subscription details.
- Payment_ID determines the payment information.
- Trainer_ID determines the trainer information.
- Session_ID determines the session details.
- Booking_ID determines the booking information.

Therefore, all tables satisfy the requirements of 2NF.

---

## 3. Third Normal Form (3NF)

A table is in Third Normal Form (3NF) when:

- It is already in 2NF.
- All non-key attributes depend only on the Primary Key.
- There are no transitive dependencies.

### Application in Our Project

The database separates different types of information into independent tables to avoid unnecessary duplication.

Examples:

**1. Member and Subscription**
- Member information is stored in the Member table.
- Subscription information is stored in the Subscription table.
- Member_ID is used as a Foreign Key in Subscription.

**2. MembershipPlan and Subscription**
- Membership plan details are stored in MembershipPlan.
- Subscription stores Plan_ID as a Foreign Key instead of repeating plan details.

**3. Subscription and Payment**
- Subscription details are stored in Subscription.
- Payment information is stored separately in Payment.
- Subscription_ID connects payments to subscriptions.

**4. Trainer and Session**
- Trainer information is stored in Trainer.
- Session stores Trainer_ID as a Foreign Key instead of repeating trainer information.

**5. Member, Session, and SessionBooking**
- Member information is stored in Member.
- Session information is stored in Session.
- SessionBooking connects members with their booked sessions.

Therefore, the database satisfies the requirements of 3NF.

---

## Final Normalized Database Structure

After applying normalization, the database contains 7 tables:

| Table | Primary Key | Foreign Keys |
|---|---|---|
| Member | Member_ID | None |
| MembershipPlan | Plan_ID | None |
| Subscription | Subscription_ID | Member_ID, Plan_ID |
| Payment | Payment_ID | Subscription_ID |
| Trainer | Trainer_ID | None |
| Session | Session_ID | Trainer_ID |
| SessionBooking | Booking_ID | Member_ID, Session_ID |

---

## Benefits of Normalization

1. Reduces data redundancy and duplication.
2. Improves data consistency.
3. Makes database maintenance easier.
4. Prevents unnecessary repeated information.
5. Improves data organization.
6. Maintains relationships between database tables.
7. Makes inserting, updating, and deleting data more efficient.

---

## Conclusion

The Gym Management System database has been designed following the three main normalization forms (1NF, 2NF, and 3NF).

Each table has a clear purpose, a Primary Key, and the required Foreign Keys to establish relationships between entities.

As a result, the database has a structured design with reduced data redundancy, improved consistency, and easier data management.