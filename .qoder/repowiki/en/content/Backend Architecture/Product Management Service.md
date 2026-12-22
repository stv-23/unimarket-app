# Product Management Service

<cite>
**Referenced Files in This Document**
- [schema.prisma](file://prisma/schema.prisma)
- [product.service.ts](file://lib/services/product.service.ts)
- [route.ts (products)](file://app/api/products/route.ts)
- [route.ts (products/[id])](file://app/api/products/[id]/route.ts)
- [route.ts (categories)](file://app/api/categories/route.ts)
- [session.ts](file://lib/auth/session.ts)
- [types.ts](file://lib/types.ts)
- [prisma.ts](file://lib/prisma.ts)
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

## Introduction
This document describes the Unimarket product management service, focusing on CRUD operations and marketplace functionality. It covers product creation with image upload handling via Cloudinary integration, category management, search and filtering, listing with pagination and sorting, updates including inventory and availability, authorization checks ensuring users can only modify their own products, error handling for invalid inputs and permission violations, and performance considerations such as indexing strategies, query optimization, and caching patterns.

## Project Structure
The product management feature is implemented across API routes, a dedicated service layer, Prisma schema definitions, authentication utilities, and shared types. The key files are:
- API routes for products and categories
- Product service functions that encapsulate business logic and database queries
- Prisma schema defining data models and relationships
- Authentication helper to enforce session-based access control
- Shared TypeScript types for request/response contracts

```mermaid
graph TB
subgraph "API Layer"
A["GET /api/products"]
B["POST /api/products"]
C["GET /api/products/:id"]
D["PATCH /api/products/:id"]
E["DELETE /api/products/:id"]
F["GET /api/categories"]
end
subgraph "Service Layer"
S1["listProducts()"]
S2["createProduct()"]
S3["getProductById()"]
S4["updateProduct()"]
S5["deleteProduct()"]
end
subgraph "Data Layer"
P["Prisma Client"]
DB[("PostgreSQL")]
end
subgraph "Auth & Types"
AUTH["requireAuth()"]
TYPES["Product, Category, SellerSummary"]
end
A --> S1
B --> AUTH
B --> S2
C --> S3
D --> AUTH
D --> S4
E --> AUTH
E --> S5
F --> P
S1 --> P
S2 --> P
S3 --> P
S4 --> P
S5 --> P
P --> DB
AUTH --> TYPES
```

**Diagram sources**
- [route.ts (products):1-71](file://app/api/products/route.ts#L1-L71)
- [route.ts (products/[id]):1-53](file://app/api/products/[id]/route.ts#L1-L53)
- [route.ts (categories):1-14](file://app/api/categories/route.ts#L1-L14)
- [product.service.ts:1-180](file://lib/services/product.service.ts#L1-L180)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [types.ts:1-124](file://lib/types.ts#L1-L124)
- [prisma.ts:1-18](file://lib/prisma.ts#L1-L18)

**Section sources**
- [route.ts (products):1-71](file://app/api/products/route.ts#L1-L71)
- [route.ts (products/[id]):1-53](file://app/api/products/[id]/route.ts#L1-L53)
- [route.ts (categories):1-14](file://app/api/categories/route.ts#L1-L14)
- [product.service.ts:1-180](file://lib/services/product.service.ts#L1-L180)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [types.ts:1-124](file://lib/types.ts#L1-L124)
- [prisma.ts:1-18](file://lib/prisma.ts#L1-L18)

## Core Components
- Product API routes handle HTTP requests, validate inputs, enforce rate limits, authenticate users, and delegate to the product service.
- Product service implements business logic for listing, creating, retrieving, updating, and deleting products using Prisma.
- Categories route provides a simple list endpoint for categories used during product creation.
- Session utility enforces authentication by verifying JWT cookies and returning user identity or throwing unauthorized errors.
- Shared types define the shape of Product, Category, SellerSummary, and related structures used across layers.

Key responsibilities:
- Input validation and parameter parsing at the route layer
- Authorization checks before write operations
- Image upload handling through a media service (Cloudinary)
- Database queries with Prisma for efficient retrieval and mutations
- Error mapping to standardized HTTP responses

**Section sources**
- [route.ts (products):1-71](file://app/api/products/route.ts#L1-L71)
- [route.ts (products/[id]):1-53](file://app/api/products/[id]/route.ts#L1-L53)
- [route.ts (categories):1-14](file://app/api/categories/route.ts#L1-L14)
- [product.service.ts:1-180](file://lib/services/product.service.ts#L1-L180)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [types.ts:1-124](file://lib/types.ts#L1-L124)

## Architecture Overview
The product management service follows a layered architecture:
- API Layer: Next.js App Router handlers parse requests, validate parameters, enforce rate limiting, and call services.
- Service Layer: Encapsulates business rules, performs authorization checks, and executes Prisma queries.
- Data Layer: Prisma client interacts with PostgreSQL.
- Auth Layer: Validates sessions and returns user identity for authorization decisions.
- Types: Shared interfaces ensure consistent contracts between layers.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "Products Route"
participant Auth as "Session Auth"
participant Media as "Media Service"
participant Service as "Product Service"
participant DB as "Prisma/DB"
Client->>Route : POST /api/products (multipart/form-data)
Route->>Auth : requireAuth()
Auth-->>Route : SessionIdentity
Route->>Route : Validate form fields
Route->>Media : uploadProductImage(file)
Media-->>Route : imageUrl
Route->>Service : createProduct({title, description, price, categoryId, imageUrl, sellerId})
Service->>DB : Check category exists
DB-->>Service : Category id
Service->>DB : Create product with relations
DB-->>Service : Product with include(category,seller)
Service-->>Route : Product
Route-->>Client : 201 Created + Product
```

**Diagram sources**
- [route.ts (products):34-70](file://app/api/products/route.ts#L34-L70)
- [product.service.ts:95-116](file://lib/services/product.service.ts#L95-L116)
- [session.ts:25-31](file://lib/auth/session.ts#L25-L31)

## Detailed Component Analysis

### Product Listing (GET /api/products)
- Parses query parameters for category, seller, search text, status, page, limit, and sort order.
- Validates parameters using a schema; throws validation errors for invalid inputs.
- Delegates to listProducts which builds dynamic where clauses and ordering.
- Returns paginated results with metadata including total, page, limit, and totalPages.

```mermaid
flowchart TD
Start(["GET /api/products"]) --> Parse["Parse query params<br/>categoryId, sellerId, search, status, page, limit, sort"]
Parse --> Validate{"Valid?"}
Validate --> |No| Err["Return ValidationError"]
Validate --> |Yes| BuildWhere["Build Prisma where clause<br/>category, seller, sold status, search OR"]
BuildWhere --> Order["Set orderBy based on sort"]
Order --> Query["findMany + count"]
Query --> Paginate["Compute skip/take and totalPages"]
Paginate --> Return["Return {products, metadata}"]
```

**Diagram sources**
- [route.ts (products):9-32](file://app/api/products/route.ts#L9-L32)
- [product.service.ts:29-71](file://lib/services/product.service.ts#L29-L71)

**Section sources**
- [route.ts (products):9-32](file://app/api/products/route.ts#L9-L32)
- [product.service.ts:29-71](file://lib/services/product.service.ts#L29-L71)

### Product Creation (POST /api/products)
- Enforces rate limiting for creation attempts.
- Requires authenticated session and extracts userId from the session.
- Parses multipart form data and validates required fields.
- Uploads the product image via a media service (Cloudinary), obtaining an imageUrl.
- Creates the product with seller and category relations, returning the created product.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "POST /api/products"
participant Rate as "Rate Limiter"
participant Auth as "requireAuth()"
participant Media as "uploadProductImage()"
participant Service as "createProduct()"
participant DB as "Prisma/DB"
Client->>Route : Multipart form (title, description, price, categoryId, image)
Route->>Rate : enforceRateLimit(namespace="products : create")
Rate-->>Route : OK
Route->>Auth : requireAuth()
Auth-->>Route : SessionIdentity(userId)
Route->>Route : Validate fields
Route->>Media : uploadProductImage(imageFile)
Media-->>Route : imageUrl
Route->>Service : createProduct({title, description, price, categoryId, imageUrl, sellerId})
Service->>DB : Verify category exists
DB-->>Service : Category id
Service->>DB : Insert product with relations
DB-->>Service : Product with include(category,seller)
Service-->>Route : Product
Route-->>Client : 201 Created + Product
```

**Diagram sources**
- [route.ts (products):34-70](file://app/api/products/route.ts#L34-L70)
- [product.service.ts:95-116](file://lib/services/product.service.ts#L95-L116)
- [session.ts:25-31](file://lib/auth/session.ts#L25-L31)

**Section sources**
- [route.ts (products):34-70](file://app/api/products/route.ts#L34-L70)
- [product.service.ts:95-116](file://lib/services/product.service.ts#L95-L116)

### Product Retrieval (GET /api/products/:id)
- Parses and validates the product ID.
- Retrieves the product with included category and seller summary.
- Returns NotFoundError if the product does not exist.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "GET /api/products/ : id"
participant Service as "getProductById()"
participant DB as "Prisma/DB"
Client->>Route : GET /api/products/ : id
Route->>Route : parsePositiveIntId(id)
Route->>Service : getProductById(productId)
Service->>DB : findUnique with include(category,seller)
DB-->>Service : Product or null
alt Product found
Service-->>Route : Product
Route-->>Client : 200 OK + Product
else Not found
Service-->>Route : NotFoundError
Route-->>Client : 404 Not Found
end
```

**Diagram sources**
- [route.ts (products/[id]):7-19](file://app/api/products/[id]/route.ts#L7-L19)
- [product.service.ts:73-84](file://lib/services/product.service.ts#L73-L84)

**Section sources**
- [route.ts (products/[id]):7-19](file://app/api/products/[id]/route.ts#L7-L19)
- [product.service.ts:73-84](file://lib/services/product.service.ts#L73-L84)

### Product Update (PATCH /api/products/:id)
- Requires authentication and parses the update payload against a schema.
- Verifies product existence and ownership (sellerId must match actorUserId).
- Validates optional category changes.
- Updates allowed fields: title, description, price, categoryId, isSold.
- Returns updated product with included relations.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "PATCH /api/products/ : id"
participant Auth as "requireAuth()"
participant Service as "updateProduct()"
participant DB as "Prisma/DB"
Client->>Route : PATCH /api/products/ : id (JSON body)
Route->>Auth : requireAuth()
Auth-->>Route : SessionIdentity(userId)
Route->>Route : parseJsonBody(updateProductSchema)
Route->>Service : updateProduct(productId, userId, body)
Service->>DB : findUnique(productId)
DB-->>Service : Product or null
alt Not found
Service-->>Route : NotFoundError
else Found
Service->>Service : Check existing.sellerId === userId
alt Permission denied
Service-->>Route : ForbiddenError
else Allowed
Service->>DB : Optional category validation
Service->>DB : update(product, data)
DB-->>Service : Updated product with include(category,seller)
Service-->>Route : Updated product
Route-->>Client : 200 OK + Updated product
end
end
```

**Diagram sources**
- [route.ts (products/[id]):21-36](file://app/api/products/[id]/route.ts#L21-L36)
- [product.service.ts:126-161](file://lib/services/product.service.ts#L126-L161)
- [session.ts:25-31](file://lib/auth/session.ts#L25-L31)

**Section sources**
- [route.ts (products/[id]):21-36](file://app/api/products/[id]/route.ts#L21-L36)
- [product.service.ts:126-161](file://lib/services/product.service.ts#L126-L161)

### Product Deletion (DELETE /api/products/:id)
- Requires authentication and verifies ownership.
- Deletes associated order items and the product within a transaction.
- Attempts to delete the Cloudinary image by URL (non-fatal if it fails).

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "DELETE /api/products/ : id"
participant Auth as "requireAuth()"
participant Service as "deleteProduct()"
participant DB as "Prisma/DB"
participant Media as "deleteCloudinaryImageByUrl()"
Client->>Route : DELETE /api/products/ : id
Route->>Auth : requireAuth()
Auth-->>Route : SessionIdentity(userId)
Route->>Service : deleteProduct(productId, userId)
Service->>DB : findUnique(productId)
DB-->>Service : Product or null
alt Not found
Service-->>Route : NotFoundError
else Found
Service->>Service : Check existing.sellerId === userId
alt Permission denied
Service-->>Route : ForbiddenError
else Allowed
Service->>DB : Transaction(delete orderItems, delete product)
DB-->>Service : Success
Service->>Media : deleteCloudinaryImageByUrl(imageUrl)
Media-->>Service : Result (ignored on error)
Service-->>Route : void
Route-->>Client : 200 OK + success message
end
end
```

**Diagram sources**
- [route.ts (products/[id]):38-52](file://app/api/products/[id]/route.ts#L38-L52)
- [product.service.ts:163-179](file://lib/services/product.service.ts#L163-L179)
- [session.ts:25-31](file://lib/auth/session.ts#L25-L31)

**Section sources**
- [route.ts (products/[id]):38-52](file://app/api/products/[id]/route.ts#L38-L52)
- [product.service.ts:163-179](file://lib/services/product.service.ts#L163-L179)

### Category Management (GET /api/categories)
- Returns all categories sorted by name ascending.
- Used by clients to populate dropdowns when creating products.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "GET /api/categories"
participant DB as "Prisma/DB"
Client->>Route : GET /api/categories
Route->>DB : findMany(orderBy.name asc)
DB-->>Route : Categories[]
Route-->>Client : 200 OK + Categories[]
```

**Diagram sources**
- [route.ts (categories):4-13](file://app/api/categories/route.ts#L4-L13)

**Section sources**
- [route.ts (categories):4-13](file://app/api/categories/route.ts#L4-L13)

### Data Models and Relationships
The Prisma schema defines core entities and relationships relevant to product management:
- User: Represents sellers and buyers.
- Product: Contains title, description, price, imageUrl, category relation, seller relation, and sold status.
- Category: Unique names and relation to products.
- Order and OrderItem: Link purchases to products.

```mermaid
erDiagram
USER ||--o{ PRODUCT : "owns"
CATEGORY ||--o{ PRODUCT : "contains"
USER ||--o{ ORDER : "buys"
ORDER ||--o{ ORDER_ITEM : "has"
PRODUCT ||--o{ ORDER_ITEM : "sold_in"
```

**Diagram sources**
- [schema.prisma:10-47](file://prisma/schema.prisma#L10-L47)

**Section sources**
- [schema.prisma:10-47](file://prisma/schema.prisma#L10-L47)

## Dependency Analysis
- API routes depend on:
  - Authentication helpers for session verification
  - Validation schemas for input sanitization
  - Product service for business logic
  - Media service for image uploads
- Product service depends on:
  - Prisma client for database operations
  - Shared types for DTOs
  - Error classes for standardized exceptions
- Prisma client configuration centralizes logging behavior and singleton usage.

```mermaid
graph LR
Routes["API Routes"] --> Auth["Session Auth"]
Routes --> Service["Product Service"]
Routes --> Media["Media Service"]
Service --> Prisma["Prisma Client"]
Prisma --> DB[("PostgreSQL")]
Service --> Types["Shared Types"]
```

**Diagram sources**
- [route.ts (products):1-71](file://app/api/products/route.ts#L1-L71)
- [route.ts (products/[id]):1-53](file://app/api/products/[id]/route.ts#L1-L53)
- [product.service.ts:1-180](file://lib/services/product.service.ts#L1-L180)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [types.ts:1-124](file://lib/types.ts#L1-L124)
- [prisma.ts:1-18](file://lib/prisma.ts#L1-L18)

**Section sources**
- [route.ts (products):1-71](file://app/api/products/route.ts#L1-L71)
- [route.ts (products/[id]):1-53](file://app/api/products/[id]/route.ts#L1-L53)
- [product.service.ts:1-180](file://lib/services/product.service.ts#L1-L180)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [types.ts:1-124](file://lib/types.ts#L1-L124)
- [prisma.ts:1-18](file://lib/prisma.ts#L1-L18)

## Performance Considerations
- Indexing strategies:
  - Add indexes on frequently filtered columns:
    - Product.categoryId
    - Product.sellerId
    - Product.isSold
    - Product.title and Product.description for full-text search
  - Ensure Category.name remains unique and indexed.
- Query optimization:
  - Use selective includes to avoid over-fetching; current PRODUCT_INCLUDE selects minimal seller fields.
  - Combine findMany and count in parallel to reduce round-trips.
  - Normalize search terms and trim whitespace to improve index utilization.
- Pagination:
  - Use skip/take with validated page and limit to prevent large offsets.
  - Compute totalPages safely to avoid zero division.
- Caching patterns:
  - Cache category lists and popular product listings with short TTLs.
  - Consider Redis for hot keys like top categories and trending products.
  - Invalidate caches on product create/update/delete events.
- Connection pooling:
  - Singleton Prisma client prevents pool exhaustion in development.
  - Restrict query logging to non-production environments.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Unauthorized access:
  - Symptom: 401 Unauthorized on write endpoints.
  - Cause: Missing or invalid session cookie.
  - Resolution: Ensure valid JWT cookie is set; verify requireAuth() flow.
- Validation errors:
  - Symptom: 422 Validation Error on create/update.
  - Cause: Invalid or missing fields in request body.
  - Resolution: Validate inputs against schemas; check field types and required values.
- Not found errors:
  - Symptom: 404 Not Found when retrieving or updating/deleting a product.
  - Cause: Product ID does not exist.
  - Resolution: Verify productId and ensure product exists before mutation.
- Permission violations:
  - Symptom: 403 Forbidden when updating/deleting a product.
  - Cause: Actor user is not the product seller.
  - Resolution: Confirm session.userId matches product.sellerId.
- Duplicate or invalid category:
  - Symptom: Validation error indicating category does not exist.
  - Cause: categoryId references a non-existent category.
  - Resolution: Fetch categories first and use valid categoryId.
- Image upload failures:
  - Symptom: Creation fails after uploading image.
  - Cause: Media service error or invalid file type.
  - Resolution: Validate file size/type; retry upload; log media service errors.

**Section sources**
- [route.ts (products):34-70](file://app/api/products/route.ts#L34-L70)
- [route.ts (products/[id]):21-52](file://app/api/products/[id]/route.ts#L21-L52)
- [product.service.ts:95-179](file://lib/services/product.service.ts#L95-L179)
- [session.ts:25-31](file://lib/auth/session.ts#L25-L31)

## Conclusion
The Unimarket product management service provides robust CRUD operations with strong authorization controls, comprehensive search and filtering, and efficient database interactions via Prisma. Image uploads are handled through a media service, and error handling ensures clear feedback for invalid inputs and permission violations. Performance optimizations focus on indexing, query efficiency, pagination safety, and caching strategies to support scalable marketplace operations.

[No sources needed since this section summarizes without analyzing specific files]