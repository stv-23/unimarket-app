# Database Design

<cite>
**Referenced Files in This Document**
- [schema.prisma](file://prisma/schema.prisma)
- [20251116181906_init/migration.sql](file://prisma/migrations/20251116181906_init/migration.sql)
- [20251116182440_add_name_field/migration.sql](file://prisma/migrations/20251116182440_add_name_field/migration.sql)
- [20251121000411_init_marketplace/migration.sql](file://prisma/migrations/20251121000411_init_marketplace/migration.sql)
- [20251121001728_add_chat_and_password_reset/migration.sql](file://prisma/migrations/20251121001728_add_chat_and_password_reset/migration.sql)
- [20251121003930_add_is_sold_retry/migration.sql](file://prisma/migrations/20251121003930_add_is_sold_retry/migration.sql)
- [20251122011049_add_profile_fields/migration.sql](file://prisma/migrations/20251122011049_add_profile_fields/migration.sql)
- [20251126001536_add_terms_acceptance_fields/migration.sql](file://prisma/migrations/20251126001536_add_terms_acceptance_fields/migration.sql)
- [20251128010435_add_profile_picture/migration.sql](file://prisma/migrations/20251128010435_add_profile_picture/migration.sql)
- [20251202003704_add_push_subscriptions/migration.sql](file://prisma/migrations/20251202003704_add_push_subscriptions/migration.sql)
- [seed.ts](file://prisma/seed.ts)
- [SECURITY.md](file://docs/SECURITY.md)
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

## Project Structure
The database schema is defined using Prisma with PostgreSQL as the provider. Migrations are versioned under prisma/migrations, and a seed script initializes default categories. The schema includes core marketplace entities (User, Product, Category), transactional entities (Order, OrderItem), communication entities (Conversation, Message), and push notification subscriptions (PushSubscription).

```mermaid
graph TB
subgraph "Prisma Schema"
A["schema.prisma"]
B["migrations/*"]
C["seed.ts"]
end
subgraph "Runtime"
D["PostgreSQL"]
end
A --> B
B --> D
C --> D
```

**Diagram sources**
- [schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)
- [20251121000411_init_marketplace/migration.sql:1-61](file://prisma/migrations/20251121000411_init_marketplace/migration.sql#L1-L61)
- [seed.ts:1-27](file://prisma/seed.ts#L1-L27)

**Section sources**
- [schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)
- [seed.ts:1-27](file://prisma/seed.ts#L1-L27)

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
- [20251121001728_add_chat_and_password_reset/migration.sql:1-58](file://prisma/migrations/20251121001728_add_chat_and_password_reset/migration.sql#L1-L58)
- [20251202003704_add_push_subscriptions/migration.sql:1-21](file://prisma/migrations/20251202003704_add_push_subscriptions/migration.sql#L1-L21)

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
- [20251116181906_init/migration.sql:1-11](file://prisma/migrations/20251116181906_init/migration.sql#L1-L11)
- [20251122011049_add_profile_fields/migration.sql:1-5](file://prisma/migrations/20251122011049_add_profile_fields/migration.sql#L1-L5)
- [20251126001536_add_terms_acceptance_fields/migration.sql:1-4](file://prisma/migrations/20251126001536_add_terms_acceptance_fields/migration.sql#L1-L4)
- [20251128010435_add_profile_picture/migration.sql](file://prisma/migrations/20251128010435_add_profile_picture/migration.sql)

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
- [20251121000411_init_marketplace/migration.sql:1-61](file://prisma/migrations/20251121000411_init_marketplace/migration.sql#L1-L61)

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
- [20251121000411_init_marketplace/migration.sql:15-21](file://prisma/migrations/20251121000411_init_marketplace/migration.sql#L15-L21)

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
- [20251121000411_init_marketplace/migration.sql:23-31](file://prisma/migrations/20251121000411_init_marketplace/migration.sql#L23-L31)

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
- [20251121000411_init_marketplace/migration.sql:33-42](file://prisma/migrations/20251121000411_init_marketplace/migration.sql#L33-L42)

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
- [20251121001728_add_chat_and_password_reset/migration.sql:1-8](file://prisma/migrations/20251121001728_add_chat_and_password_reset/migration.sql#L1-L8)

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
- [20251121001728_add_chat_and_password_reset/migration.sql:10-20](file://prisma/migrations/20251121001728_add_chat_and_password_reset/migration.sql#L10-L20)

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
- [20251121001728_add_chat_and_password_reset/migration.sql:22-31](file://prisma/migrations/20251121001728_add_chat_and_password_reset/migration.sql#L22-L31)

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
- [20251202003704_add_push_subscriptions/migration.sql:1-21](file://prisma/migrations/20251202003704_add_push_subscriptions/migration.sql#L1-L21)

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
- [20251121000411_init_marketplace/migration.sql:44-61](file://prisma/migrations/20251121000411_init_marketplace/migration.sql#L44-L61)
- [20251121001728_add_chat_and_password_reset/migration.sql:41-58](file://prisma/migrations/20251121001728_add_chat_and_password_reset/migration.sql#L41-L58)
- [20251202003704_add_push_subscriptions/migration.sql:13-21](file://prisma/migrations/20251202003704_add_push_subscriptions/migration.sql#L13-L21)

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

[No sources needed since this section provides general guidance]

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

**Section sources**
- [20251116181906_init/migration.sql:10-11](file://prisma/migrations/20251116181906_init/migration.sql#L10-L11)
- [20251121000411_init_marketplace/migration.sql:44-61](file://prisma/migrations/20251121000411_init_marketplace/migration.sql#L44-L61)
- [20251121001728_add_chat_and_password_reset/migration.sql:41-58](file://prisma/migrations/20251121001728_add_chat_and_password_reset/migration.sql#L41-L58)
- [20251202003704_add_push_subscriptions/migration.sql:13-21](file://prisma/migrations/20251202003704_add_push_subscriptions/migration.sql#L13-L21)

## Conclusion
The UniMarket database schema models a robust marketplace with clear separation of concerns across users, products, orders, and communications. Strong referential integrity, strategic indexes, and application-layer validations ensure data quality and performance. Security measures include hashed passwords, digested reset tokens, and strict input validation. Migration versioning and seeding support consistent environment setup.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Data Lifecycle Management
- Soft deletes: Not implemented at the database level; rely on application logic or add flags where necessary.
- Audit trails: Timestamps (createdAt, updatedAt) are present for relevant entities; consider adding explicit audit columns if required.
- Data retention: No automatic purging; implement scheduled jobs to clean expired PasswordResetToken entries and manage old messages/orders as needed.

[No sources needed since this section provides general guidance]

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

**Section sources**
- [migration_lock.toml:1-3](file://prisma/migrations/migration_lock.toml#L1-L3)

### Seeding Strategies for Development
- Default categories are seeded using upsert to avoid duplicates.
- Seed script connects to the database, creates categories, and disconnects cleanly.

**Section sources**
- [seed.ts:1-27](file://prisma/seed.ts#L1-L27)