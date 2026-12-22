# Database Design

<cite>
**Referenced Files in This Document**
- [schema.prisma](file://prisma/schema.prisma)
- [migration.sql](file://prisma/migrations/20261222142736_init_sqlite/migration.sql)
- [migration_lock.toml](file://prisma/migrations/migration_lock.toml)
- [seed.ts](file://prisma/seed.ts)
- [env.example](file://env.example)
- [SECURITY.md](file://docs/SECURITY.md)
- [prisma.config.ts](file://prisma.config.ts)
- [lib/prisma.ts](file://lib/prisma.ts)
- [ci.yml](file://.github/workflows/ci.yml)
- [package.json](file://package.json)
</cite>

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Components](#core-components)
4. [Architecture Overview](#architecture-overview)
5. [Detailed Component Analysis](#detailed-component-analysis)
6. [Dependency Analysis](#dependency-analysis)
7. [Performance Considerations](#performance-considerations)
8. [Troubleshooting Guide](#troubleshooting-guide)
9. [Conclusion](#conclusion)
10. [Appendices](#appendices)

## Introduction
This document provides comprehensive data model documentation for the UniMarket database schema. It details entity relationships, field definitions, constraints, indexes, referential integrity rules, and lifecycle management practices. It also covers security considerations, migration strategy, and seeding approaches to support development and production environments.

The database has been migrated from PostgreSQL to SQLite using Prisma 7 with the Better SQLite3 adapter, simplifying the setup process by eliminating the need for a separate database server installation. All previous Prisma migration files have been consolidated into a single SQLite initialization migration. The configuration system now uses `prisma.config.ts` for centralized database configuration and implements a singleton pattern for the Prisma client to prevent connection pool exhaustion.

## Project Structure
The database schema is defined using Prisma with SQLite as the provider. Migrations are versioned under prisma/migrations, and a seed script initializes default categories. The schema includes core marketplace entities (User, Product, Category), transactional entities (Order, OrderItem), communication entities (Conversation, Message), and push notification subscriptions (PushSubscription).

```mermaid
graph TB
subgraph "Prisma Configuration"
A["prisma.config.ts"]
B["schema.prisma"]
C["migrations/*"]
D["seed.ts"]
end
subgraph "Runtime Layer"
E["lib/prisma.ts"]
F["@prisma/adapter-better-sqlite3"]
G["better-sqlite3"]
end
subgraph "Storage"
H["SQLite Database File"]
end
A --> B
B --> C
C --> H
D --> H
E --> F
F --> G
G --> H
```

**Diagram sources**
- [prisma.config.ts:1-14](file://prisma.config.ts#L1-L14)
- [schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)
- [lib/prisma.ts:1-26](file://lib/prisma.ts#L1-L26)
- [migration.sql:1-123](file://prisma/migrations/20261222142736_init_sqlite/migration.sql#L1-L123)
- [seed.ts:1-32](file://prisma/seed.ts#L1-L32)

**Section sources**
- [schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)
- [seed.ts:1-32](file://prisma/seed.ts#L1-L32)

## Core Components
The primary entities and their responsibilities:
- User: Account holder with authentication and profile fields.
- Product: Marketplace listing owned by a seller and categorized.
- Category: Classification for products.
- Order: Purchase record associated with a buyer.
- OrderItem: Line item linking an order to a product snapshot.
- Conversation: Chat thread between users.
- Message: Individual message within a conversation.
- PasswordResetToken: Temporary token for password recovery.
- PushSubscription: Web Push subscription per user.

Key relationships:
- User has many Products, Orders, Conversations, Messages, and PushSubscriptions.
- Product belongs to a Category and a Seller (User).
- Order contains multiple OrderItems; each OrderItem references a Product.
- Conversation has many Messages and many Users (many-to-many via join table).
- Message belongs to a Conversation and a Sender (User).
- PushSubscription belongs to a User.

**Section sources**
- [schema.prisma:10-105](file://prisma/schema.prisma#L10-L105)

## Architecture Overview
The relational architecture centers on User as the root entity. Products and Orders connect through OrderItem, enabling historical price snapshots at purchase time. Conversations and Messages provide real-time chat capabilities. PushSubscription enables notifications tied to users.

```mermaid
erDiagram
USER {
int id PK
string email UK
string name
string password
text bio
text university
timestamp birthDate
text profilePicture
timestamp termsAcceptedAt
timestamp cookiePolicyAcceptedAt
}
CATEGORY {
int id PK
string name UK
}
PRODUCT {
int id PK
string title
text description
float price
text imageUrl
int categoryId FK
int sellerId FK
boolean isSold
timestamp createdAt
}
ORDER {
int id PK
int buyerId FK
float total
timestamp createdAt
}
ORDER_ITEM {
int id PK
int orderId FK
int productId FK
int quantity
float price
}
CONVERSATION {
int id PK
timestamp createdAt
timestamp updatedAt
}
MESSAGE {
int id PK
text content
timestamp createdAt
int senderId FK
int conversationId FK
boolean read
}
PASSWORD_RESET_TOKEN {
int id PK
string email
string token UK
timestamp expires
timestamp createdAt
}
PUSH_SUBSCRIPTION {
int id PK
int userId FK
string endpoint UK
string p256dh
string auth
timestamp createdAt
}
USER ||--o{ PRODUCT : "owns"
CATEGORY ||--o{ PRODUCT : "classifies"
USER ||--o{ ORDER : "buys"
ORDER ||--o{ ORDER_ITEM : "contains"
PRODUCT ||--o{ ORDER_ITEM : "referenced_by"
USER ||--o{ CONVERSATION : "participates_in"
CONVERSATION ||--o{ MESSAGE : "has"
USER ||--o{ MESSAGE : "sends"
USER ||--o{ PUSH_SUBSCRIPTION : "subscribes_to"
USER ||--o{ PASSWORD_RESET_TOKEN : "receives"
```

**Diagram sources**
- [schema.prisma:10-105](file://prisma/schema.prisma#L10-L105)
- [migration.sql:1-123](file://prisma/migrations/20261222142736_init_sqlite/migration.sql#L1-L123)

## Detailed Component Analysis

### User
- Fields:
  - id: integer, autoincrement, primary key.
  - email: string, unique.
  - name: string.
  - password: string (hashed).
  - bio: optional string.
  - university: optional string.
  - birthDate: optional datetime.
  - profilePicture: optional string.
  - termsAcceptedAt: optional datetime.
  - cookiePolicyAcceptedAt: optional datetime.
- Relationships:
  - One-to-many with Product, Order, Conversation, Message, PushSubscription.
- Constraints:
  - Unique email index.
- Notes:
  - Profile picture URL validation is enforced at the application layer; only HTTPS URLs from Cloudinary are accepted.

**Section sources**
- [schema.prisma:10-26](file://prisma/schema.prisma#L10-L26)
- [migration.sql:1-13](file://prisma/migrations/20261222142736_init_sqlite/migration.sql#L1-L13)

### Product
- Fields:
  - id: integer, autoincrement, primary key.
  - title: string.
  - description: string.
  - price: float.
  - imageUrl: string.
  - categoryId: integer (FK to Category.id).
  - sellerId: integer (FK to User.id).
  - isSold: boolean, default false.
  - createdAt: datetime, default now.
- Relationships:
  - Belongs to Category and User (seller).
  - Referenced by OrderItem.
- Constraints:
  - Foreign keys with RESTRICT on delete and CASCADE on update.
- Notes:
  - Price is stored as float; business validation ensures non-negative values at the API layer.

**Section sources**
- [schema.prisma:28-41](file://prisma/schema.prisma#L28-L41)
- [migration.sql:15-28](file://prisma/migrations/20261222142736_init_sqlite/migration.sql#L15-L28)

### Category
- Fields:
  - id: integer, autoincrement, primary key.
  - name: string, unique.
- Relationships:
  - One-to-many with Product.
- Constraints:
  - Unique index on name.

**Section sources**
- [schema.prisma:43-47](file://prisma/schema.prisma#L43-L47)
- [migration.sql:30-34](file://prisma/migrations/20261222142736_init_sqlite/migration.sql#L30-34)

### Order
- Fields:
  - id: integer, autoincrement, primary key.
  - buyerId: integer (FK to User.id).
  - total: float.
  - createdAt: datetime, default now.
- Relationships:
  - Many OrderItems belong to one Order.
- Constraints:
  - Foreign key with RESTRICT on delete and CASCADE on update.

**Section sources**
- [schema.prisma:49-56](file://prisma/schema.prisma#L49-L56)
- [migration.sql:36-43](file://prisma/migrations/20261222142736_init_sqlite/migration.sql#L36-L43)

### OrderItem
- Fields:
  - id: integer, autoincrement, primary key.
  - orderId: integer (FK to Order.id).
  - productId: integer (FK to Product.id).
  - quantity: integer.
  - price: float (snapshot of product price at purchase).
- Relationships:
  - Belongs to Order and Product.
- Constraints:
  - Foreign keys with RESTRICT on delete and CASCADE on update.

**Section sources**
- [schema.prisma:58-66](file://prisma/schema.prisma#L58-L66)
- [migration.sql:45-54](file://prisma/migrations/20261222142736_init_sqlite/migration.sql#L45-L54)

### Conversation
- Fields:
  - id: integer, autoincrement, primary key.
  - createdAt: datetime, default now.
  - updatedAt: datetime, updated automatically.
- Relationships:
  - Many-to-many with User (join table created by Prisma).
  - One-to-many with Message.

**Section sources**
- [schema.prisma:68-74](file://prisma/schema.prisma#L68-L74)
- [migration.sql:56-61](file://prisma/migrations/20261222142736_init_sqlite/migration.sql#L56-L61)

### Message
- Fields:
  - id: integer, autoincrement, primary key.
  - content: string.
  - createdAt: datetime, default now.
  - senderId: integer (FK to User.id).
  - conversationId: integer (FK to Conversation.id).
  - read: boolean, default false.
- Relationships:
  - Belongs to User (sender) and Conversation.
- Constraints:
  - Foreign keys with RESTRICT on delete and CASCADE on update.

**Section sources**
- [schema.prisma:76-85](file://prisma/schema.prisma#L76-L85)
- [migration.sql:63-73](file://prisma/migrations/20261222142736_init_sqlite/migration.sql#L63-L73)

### PasswordResetToken
- Fields:
  - id: integer, autoincrement, primary key.
  - email: string.
  - token: string, unique (stores digest).
  - expires: datetime.
  - createdAt: datetime, default now.
- Security:
  - Only the SHA-256 digest is stored; plaintext tokens are sent via email and invalidated after use.

**Section sources**
- [schema.prisma:87-93](file://prisma/schema.prisma#L87-L93)
- [migration.sql:75-82](file://prisma/migrations/20261222142736_init_sqlite/migration.sql#L75-L82)

### PushSubscription
- Fields:
  - id: integer, autoincrement, primary key.
  - userId: integer (FK to User.id).
  - endpoint: string, unique.
  - p256dh: string.
  - auth: string.
  - createdAt: datetime, default now.
- Indexes:
  - Unique index on endpoint.
  - Index on userId.
- Relationships:
  - Belongs to User; cascade delete when user is removed.

**Section sources**
- [schema.prisma:95-105](file://prisma/schema.prisma#L95-L105)
- [migration.sql:84-93](file://prisma/migrations/20261222142736_init_sqlite/migration.sql#L84-L93)

## Dependency Analysis
Referential integrity and cascading behavior:
- Product.categoryId -> Category.id: RESTRICT delete, CASCADE update.
- Product.sellerId -> User.id: RESTRICT delete, CASCADE update.
- Order.buyerId -> User.id: RESTRICT delete, CASCADE update.
- OrderItem.orderId -> Order.id: RESTRICT delete, CASCADE update.
- OrderItem.productId -> Product.id: RESTRICT delete, CASCADE update.
- Message.senderId -> User.id: RESTRICT delete, CASCADE update.
- Message.conversationId -> Conversation.id: RESTRICT delete, CASCADE update.
- PushSubscription.userId -> User.id: CASCADE delete, CASCADE update.
- Conversation <-> User: Many-to-many via join table; deletion of Conversation cascades to join rows; deletion of User cascades to join rows.

```mermaid
graph LR
User["User"] --> |1..*| Product["Product"]
Category["Category"] --> |1..*| Product
User --> |1..*| Order["Order"]
Order --> |1..*| OrderItem["OrderItem"]
Product --> |1..*| OrderItem
User --> |M..N| Conversation["Conversation"]
Conversation --> |1..*| Message["Message"]
User --> |1..*| Message
User --> |1..*| PushSubscription["PushSubscription"]
```

**Diagram sources**
- [schema.prisma:10-105](file://prisma/schema.prisma#L10-L105)
- [migration.sql:1-123](file://prisma/migrations/20261222142736_init_sqlite/migration.sql#L1-L123)

**Section sources**
- [schema.prisma:10-105](file://prisma/schema.prisma#L10-L105)

## Performance Considerations
Indexes and query optimization:
- Unique indexes:
  - User.email
  - Category.name
  - PasswordResetToken.token
  - PushSubscription.endpoint
- Additional indexes:
  - PushSubscription.userId
  - Join table _ConversationToUser.B index
- Recommendations:
  - Add composite indexes for frequent queries such as Product(sellerId, categoryId) and Order(buyerId, createdAt).
  - Consider indexing OrderItem(orderId, productId) if filtering by order or product is common.
  - Use pagination and selective projections for large result sets (e.g., messages in conversations).

## Troubleshooting Guide
Common issues and resolutions:
- Unique constraint violations:
  - Email uniqueness on User; ensure normalization and deduplication before insert.
  - Category name uniqueness; validate category names during creation.
  - PushSubscription endpoint uniqueness; handle duplicate subscriptions gracefully.
- Foreign key errors:
  - Deleting a referenced row will fail due to RESTRICT on most foreign keys; remove dependent records first.
  - Cascade deletes apply to PushSubscription and Conversation join rows; verify expected behavior.
- Validation failures:
  - Application-level Zod schemas enforce strong passwords, positive prices, and allowed profile picture domains; ensure payloads comply before DB writes.
- SQLite-specific considerations:
  - SQLite uses file-based storage; ensure proper file permissions and backup strategies.
  - Limited concurrent write operations compared to client-server databases.
  - No separate database server process to manage or monitor.
- Prisma 7 configuration issues:
  - Ensure DATABASE_URL points to the correct SQLite file path.
  - Verify that the Better SQLite3 adapter is properly configured in lib/prisma.ts.
  - Check that prisma.config.ts is correctly set up for migrations and seeding.

**Section sources**
- [migration.sql:104-123](file://prisma/migrations/20261222142736_init_sqlite/migration.sql#L104-L123)
- [lib/prisma.ts:1-26](file://lib/prisma.ts#L1-L26)
- [prisma.config.ts:1-14](file://prisma.config.ts#L1-L14)

## Conclusion
The UniMarket database schema models a robust marketplace with clear separation of concerns across users, products, orders, and communications. Strong referential integrity, strategic indexes, and application-layer validations ensure data quality and performance. Security measures include hashed passwords, digested reset tokens, and strict input validation. The migration to SQLite with Prisma 7 and the Better SQLite3 adapter simplifies deployment while maintaining full functionality through Prisma's abstraction layer. The new configuration system with prisma.config.ts and singleton pattern for the Prisma client enhances reliability and prevents connection pool exhaustion. Migration versioning and seeding support consistent environment setup across development and CI/CD pipelines.

## Appendices

### Data Lifecycle Management
- Soft deletes: Not implemented at the database level; rely on application logic or add flags where necessary.
- Audit trails: Timestamps (createdAt, updatedAt) are present for relevant entities; consider adding explicit audit columns if required.
- Data retention: No automatic purging; implement scheduled jobs to clean expired PasswordResetToken entries and manage old messages/orders as needed.

### Data Security Considerations
- Password hashing uses bcrypt with 12 rounds; only hashes are stored.
- Password reset tokens store SHA-256 digests; plaintext tokens are never persisted.
- Sensitive fields (password, p256dh, auth) should be treated as secrets; access control is enforced at the API layer.
- Input validation prevents XSS and enforces safe profile picture URLs.

**Section sources**
- [SECURITY.md:1-63](file://docs/SECURITY.md#L1-L63)

### Migration Strategy and Rollback Procedures
- Version control: Each change is captured as a migration SQL file under prisma/migrations.
- Apply migrations: Use Prisma CLI to migrate the database to the latest schema.
- Rollback: Drop the database or revert to a previous migration state; ensure backups before destructive operations.
- Lock file: migration_lock.toml pins the provider to SQLite.
- **Updated** The database provider has been changed from PostgreSQL to SQLite, eliminating the need for a separate database server installation. The DATABASE_URL now points to a local SQLite file (default: prisma/dev.db).
- **Updated** The new Prisma 7 configuration system uses prisma.config.ts for centralized configuration, supporting better environment variable handling and improved migration management.

**Section sources**
- [migration_lock.toml:1-4](file://prisma/migrations/migration_lock.toml#L1-L4)
- [env.example:1-3](file://env.example#L1-L3)
- [prisma.config.ts:1-14](file://prisma.config.ts#L1-L14)

### Seeding Strategies for Development
- Default categories are seeded using upsert to avoid duplicates.
- Seed script connects to the database using the Better SQLite3 adapter and creates categories, then disconnects cleanly.
- **Updated** The seed script now uses the same PrismaBetterSqlite3 adapter as the main application for consistency.

**Section sources**
- [seed.ts:1-32](file://prisma/seed.ts#L1-L32)

### SQLite-Specific Configuration
- Database file location: Relative path configured in DATABASE_URL (default: ./dev.db relative to prisma directory).
- No separate server process required; SQLite operates as an embedded database.
- File-based storage requires proper backup procedures for the .db file.
- Concurrency limitations: SQLite handles concurrent reads well but may have write contention under heavy load.
- **Updated** The Better SQLite3 adapter provides optimized performance for Node.js applications with connection pooling and better error handling.

**Section sources**
- [env.example:1-3](file://env.example#L1-L3)
- [schema.prisma:6-8](file://prisma/schema.prisma#L6-L8)
- [lib/prisma.ts:1-26](file://lib/prisma.ts#L1-L26)

### CI/CD Integration
- **Updated** The CI pipeline now uses SQLite for testing with a dedicated database file (ci.db).
- Environment variables are set for DATABASE_URL pointing to the CI database file.
- Prisma migrations are applied during the CI pipeline before running tests.
- The Better SQLite3 adapter is included in serverExternalPackages for Next.js compatibility.

**Section sources**
- [ci.yml:1-53](file://.github/workflows/ci.yml#L1-L53)
- [package.json:47](file://package.json#L47)

### Prisma Client Singleton Pattern
- **Updated** The Prisma client implementation uses a singleton pattern to prevent connection pool exhaustion in development.
- Query logging is restricted to non-production environments to avoid leaking sensitive payloads.
- The globalForPrisma object ensures a single instance of the Prisma client across the application.
- Better SQLite3 adapter is configured with proper URL handling and environment variable support.

**Section sources**
- [lib/prisma.ts:1-26](file://lib/prisma.ts#L1-L26)