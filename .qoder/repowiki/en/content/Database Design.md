# Database Design

<cite>
**Referenced Files in This Document**
- [schema.prisma](file://prisma/schema.prisma)
- [migration.sql](file://prisma/migrations/20261222173500_init_postgres/migration.sql)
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

The database has been migrated from SQLite to PostgreSQL using Prisma 7 with the PrismaPg adapter, providing robust enterprise-grade database capabilities with connection pooling and advanced features. The configuration system uses `prisma.config.ts` for centralized database configuration and implements a singleton pattern for the Prisma client to prevent connection pool exhaustion.

## Project Structure
The database schema is defined using Prisma with PostgreSQL as the provider. Migrations are versioned under prisma/migrations, and a seed script initializes default categories. The schema includes core marketplace entities (User, Product, Category), transactional entities (Order, OrderItem), communication entities (Conversation, Message), and push notification subscriptions (PushSubscription).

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
F["@prisma/adapter-pg"]
G["pg"]
H["connection pooling"]
end
subgraph "Storage"
I["PostgreSQL Database Server"]
J["Connection Pool"]
K["Tables & Indexes"]
end
A --> B
B --> C
C --> I
D --> I
E --> F
F --> G
G --> H
H --> J
J --> K
```

**Diagram sources**
- [prisma.config.ts:1-14](file://prisma.config.ts#L1-L14)
- [schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)
- [lib/prisma.ts:1-30](file://lib/prisma.ts#L1-L30)
- [migration.sql:1-164](file://prisma/migrations/20261222173500_init_postgres/migration.sql#L1-L164)
- [seed.ts:1-34](file://prisma/seed.ts#L1-L34)

**Section sources**
- [schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)
- [seed.ts:1-34](file://prisma/seed.ts#L1-L34)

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
- [migration.sql:1-164](file://prisma/migrations/20261222173500_init_postgres/migration.sql#L1-L164)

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
- [migration.sql:5-18](file://prisma/migrations/20261222173500_init_postgres/migration.sql#L5-L18)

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
- [migration.sql:21-33](file://prisma/migrations/20261222173500_init_postgres/migration.sql#L21-L33)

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
- [migration.sql:36-41](file://prisma/migrations/20261222173500_init_postgres/migration.sql#L36-L41)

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
- [migration.sql:44-51](file://prisma/migrations/20261222173500_init_postgres/migration.sql#L44-L51)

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
- [migration.sql:54-62](file://prisma/migrations/20261222173500_init_postgres/migration.sql#L54-L62)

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
- [migration.sql:65-71](file://prisma/migrations/20261222173500_init_postgres/migration.sql#L65-L71)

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
- [migration.sql:74-83](file://prisma/migrations/20261222173500_init_postgres/migration.sql#L74-L83)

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
- [migration.sql:86-94](file://prisma/migrations/20261222173500_init_postgres/migration.sql#L86-L94)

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
- [migration.sql:97-106](file://prisma/migrations/20261222173500_init_postgres/migration.sql#L97-L106)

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
- [migration.sql:1-164](file://prisma/migrations/20261222173500_init_postgres/migration.sql#L1-L164)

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
- PostgreSQL-specific optimizations:
  - Connection pooling configured via PrismaPg adapter for optimal performance.
  - Utilize PostgreSQL's advanced indexing capabilities for complex queries.
  - Leverage PostgreSQL's type system for better data integrity and performance.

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
- PostgreSQL-specific considerations:
  - Ensure DATABASE_URL points to the correct PostgreSQL connection string.
  - Verify that the PrismaPg adapter is properly configured in lib/prisma.ts.
  - Check that prisma.config.ts is correctly set up for migrations and seeding.
  - Monitor connection pool usage and adjust pool size as needed.
  - PostgreSQL requires proper server configuration and maintenance for optimal performance.
- Prisma 7 configuration issues:
  - Ensure DATABASE_URL and DATABASE_URL_POOLED are properly configured.
  - Verify that the PrismaPg adapter is correctly initialized with connection pooling.
  - Check that prisma.config.ts is correctly set up for migrations and seeding.

**Section sources**
- [migration.sql:116-164](file://prisma/migrations/20261222173500_init_postgres/migration.sql#L116-L164)
- [lib/prisma.ts:1-30](file://lib/prisma.ts#L1-L30)
- [prisma.config.ts:1-14](file://prisma.config.ts#L1-L14)

## Conclusion
The UniMarket database schema models a robust marketplace with clear separation of concerns across users, products, orders, and communications. Strong referential integrity, strategic indexes, and application-layer validations ensure data quality and performance. Security measures include hashed passwords, digested reset tokens, and strict input validation. The migration to PostgreSQL with Prisma 7 and the PrismaPg adapter provides enterprise-grade database capabilities with connection pooling and advanced features. The new configuration system with prisma.config.ts and singleton pattern for the Prisma client enhances reliability and prevents connection pool exhaustion. Migration versioning and seeding support consistent environment setup across development and CI/CD pipelines.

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
- Lock file: migration_lock.toml pins the provider to PostgreSQL.
- **Updated** The database provider has been changed from SQLite to PostgreSQL, providing enterprise-grade database capabilities with connection pooling and advanced features. The DATABASE_URL now points to a PostgreSQL connection string (default: postgresql://user:password@localhost:5432/unimarket?schema=public).
- **Updated** The new Prisma 7 configuration system uses prisma.config.ts for centralized configuration, supporting better environment variable handling and improved migration management.
- **Updated** Connection pooling is now handled by the PrismaPg adapter with support for both direct and pooled connections via DATABASE_URL and DATABASE_URL_POOLED environment variables.

**Section sources**
- [migration_lock.toml:1-4](file://prisma/migrations/migration_lock.toml#L1-L4)
- [env.example:1-5](file://env.example#L1-L5)
- [prisma.config.ts:1-14](file://prisma.config.ts#L1-L14)

### Seeding Strategies for Development
- Default categories are seeded using upsert to avoid duplicates.
- Seed script connects to the database using the PrismaPg adapter and creates categories, then disconnects cleanly.
- **Updated** The seed script now uses the same PrismaPg adapter as the main application for consistency with PostgreSQL.

**Section sources**
- [seed.ts:1-34](file://prisma/seed.ts#L1-L34)

### PostgreSQL-Specific Configuration
- Database connection: Configured via DATABASE_URL environment variable pointing to PostgreSQL server.
- Connection pooling: Managed by PrismaPg adapter with configurable pool size and timeout settings.
- Server requirements: PostgreSQL 16+ recommended for optimal performance and feature support.
- Production deployment: Requires proper PostgreSQL server configuration, backup strategies, and monitoring.
- **Updated** The PrismaPg adapter provides optimized performance for Node.js applications with connection pooling and better error handling compared to the previous SQLite implementation.

**Section sources**
- [env.example:1-5](file://env.example#L1-L5)
- [schema.prisma:6-8](file://prisma/schema.prisma#L6-L8)
- [lib/prisma.ts:1-30](file://lib/prisma.ts#L1-L30)

### CI/CD Integration
- **Updated** The CI pipeline now uses PostgreSQL service container (postgres:16) for testing.
- Environment variables are set for DATABASE_URL pointing to the PostgreSQL service.
- Prisma migrations are applied during the CI pipeline before running tests.
- PostgreSQL service is configured with health checks and proper port mapping.

**Section sources**
- [ci.yml:1-67](file://.github/workflows/ci.yml#L1-L67)
- [package.json:26-36](file://package.json#L26-L36)

### Prisma Client Singleton Pattern
- **Updated** The Prisma client implementation uses a singleton pattern to prevent connection pool exhaustion in development.
- Query logging is restricted to non-production environments to avoid leaking sensitive payloads.
- The globalForPrisma object ensures a single instance of the Prisma client across the application.
- PrismaPg adapter is configured with proper connection string handling and environment variable support.
- Connection pooling is managed automatically by the PrismaPg adapter for optimal performance.

**Section sources**
- [lib/prisma.ts:1-30](file://lib/prisma.ts#L1-L30)