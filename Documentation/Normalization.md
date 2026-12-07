# Database Normalization

Database normalization is the process of organizing data into related tables to reduce duplication and maintain data consistency.

The Gym Management System follows the principles of First Normal Form (1NF), Second Normal Form (2NF), and Third Normal Form (3NF).

### First Normal Form (1NF)

Each table contains a primary key, and each column stores a single value.

For example, the Member table stores the member's name, phone, email, date of birth, and gender in separate columns.

There are no repeating groups or multiple values stored in a single field.

### Second Normal Form (2NF)

The database tables use single-column primary keys. Therefore, their non-key attributes depend on the whole primary key, and there are no partial dependencies on part of a composite primary key.

Each table stores information related to its own entity.

### Third Normal Form (3NF)

Non-key attributes depend on the primary key and not on other non-key attributes.

For example:
- Member information is stored in the Member table.
- Trainer information is stored in the Trainer table.
- Membership plan information is stored in the MembershipPlan table.
- Payment information is stored in the Payment table.

Foreign keys connect related tables instead of unnecessarily repeating information.

### Conclusion

The database is designed according to 1NF, 2NF, and 3NF principles to minimize redundant data, improve consistency, and simplify database maintenance.