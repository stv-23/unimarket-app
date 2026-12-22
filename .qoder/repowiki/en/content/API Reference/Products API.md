# Products API

<cite>
**Referenced Files in This Document**
- [app/api/products/route.ts](file://app/api/products/route.ts)
- [app/api/products/[id]/route.ts](file://app/api/products/[id]/route.ts)
- [app/api/categories/route.ts](file://app/api/categories/route.ts)
- [lib/services/product.service.ts](file://lib/services/product.service.ts)
- [lib/validation/product.schema.ts](file://lib/validation/product.schema.ts)
- [lib/http/errors.ts](file://lib/http/errors.ts)
- [lib/http/response.ts](file://lib/http/response.ts)
- [lib/services/media.service.ts](file://lib/services/media.service.ts)
- [prisma/schema.prisma](file://prisma/schema.prisma)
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
This document provides comprehensive API documentation for product management endpoints in the Unimarket application. It covers CRUD operations for products, search and filtering by category, status, and keywords, pagination, sorting, category listing, image upload via Cloudinary, error handling, and examples of complex queries. The API is implemented as Next.js App Router route handlers backed by Prisma and a media service for secure image uploads.

## Project Structure
The product-related API lives under the app/api directory with dedicated route files for products and categories. Business logic is encapsulated in services, validation schemas are defined separately, and HTTP responses and errors are standardized through shared helpers.

```mermaid
graph TB
subgraph "API Routes"
PGET["GET /api/products"]
PPOST["POST /api/products"]
PID_GET["GET /api/products/:id"]
PID_PATCH["PATCH /api/products/:id"]
PID_DELETE["DELETE /api/products/:id"]
CAT_GET["GET /api/categories"]
end
subgraph "Services"
PSVC["Product Service"]
MEDIA["Media Service (Cloudinary)"]
end
subgraph "Validation"
VSCHEMA["Product Schemas"]
end
subgraph "HTTP Layer"
RESP["Response Helpers"]
ERRS["Error Types"]
end
subgraph "Data"
PRISMA["Prisma Client"]
DB[("PostgreSQL")]
end
PGET --> PSVC
PPOST --> PSVC
PPOST --> MEDIA
PID_GET --> PSVC
PID_PATCH --> PSVC
PID_DELETE --> PSVC
CAT_GET --> PRISMA
PSVC --> PRISMA
PRISMA --> DB
PGET --> VSCHEMA
PPOST --> VSCHEMA
PID_PATCH --> VSCHEMA
PGET --> RESP
PPOST --> RESP
PID_GET --> RESP
PID_PATCH --> RESP
PID_DELETE --> RESP
CAT_GET --> RESP
RESP --> ERRS
```

**Diagram sources**
- [app/api/products/route.ts:1-71](file://app/api/products/route.ts#L1-L71)
- [app/api/products/[id]/route.ts:1-53](file://app/api/products/[id]/route.ts#L1-L53)
- [app/api/categories/route.ts:1-14](file://app/api/categories/route.ts#L1-L14)
- [lib/services/product.service.ts:1-180](file://lib/services/product.service.ts#L1-L180)
- [lib/services/media.service.ts:1-157](file://lib/services/media.service.ts#L1-L157)
- [lib/validation/product.schema.ts:1-59](file://lib/validation/product.schema.ts#L1-L59)
- [lib/http/response.ts:1-68](file://lib/http/response.ts#L1-L68)
- [lib/http/errors.ts:1-56](file://lib/http/errors.ts#L1-L56)
- [prisma/schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)

**Section sources**
- [app/api/products/route.ts:1-71](file://app/api/products/route.ts#L1-L71)
- [app/api/products/[id]/route.ts:1-53](file://app/api/products/[id]/route.ts#L1-L53)
- [app/api/categories/route.ts:1-14](file://app/api/categories/route.ts#L1-L14)

## Core Components
- Product routes handle GET (list/search), POST (create), GET/PATCH/DELETE by id.
- Category route returns all categories sorted by name.
- Product service implements list, get, create, update, delete with authorization checks and relational includes.
- Validation schemas enforce input constraints for creation, updates, and query parameters.
- Media service integrates Cloudinary for secure image uploads with magic-byte validation and transformations.
- HTTP layer standardizes success responses and error mapping to consistent JSON shapes.

**Section sources**
- [lib/services/product.service.ts:1-180](file://lib/services/product.service.ts#L1-L180)
- [lib/validation/product.schema.ts:1-59](file://lib/validation/product.schema.ts#L1-L59)
- [lib/services/media.service.ts:1-157](file://lib/services/media.service.ts#L1-L157)
- [lib/http/response.ts:1-68](file://lib/http/response.ts#L1-L68)
- [lib/http/errors.ts:1-56](file://lib/http/errors.ts#L1-L56)

## Architecture Overview
The API follows a layered architecture:
- Route handlers parse and validate requests, enforce authentication and rate limits where applicable, and delegate business logic to services.
- Services interact with Prisma for data access and call the media service for image uploads.
- Responses are wrapped with standardized helpers; errors are mapped to typed exceptions with consistent JSON payloads.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "Products Route"
participant Schema as "Validation Schema"
participant Service as "Product Service"
participant Media as "Media Service"
participant DB as "Database"
Client->>Route : POST /api/products (multipart/form-data)
Route->>Schema : Validate title, description, price, categoryId
alt Valid
Route->>Media : Upload image (File)
Media-->>Route : imageUrl
Route->>Service : createProduct({title, description, price, categoryId, imageUrl, sellerId})
Service->>DB : Create product with relations
DB-->>Service : Product with category and seller
Service-->>Route : Product
Route-->>Client : 201 Created + Product
else Invalid
Route-->>Client : 400 Validation Error
end
```

**Diagram sources**
- [app/api/products/route.ts:34-70](file://app/api/products/route.ts#L34-L70)
- [lib/validation/product.schema.ts:3-22](file://lib/validation/product.schema.ts#L3-L22)
- [lib/services/media.service.ts:89-116](file://lib/services/media.service.ts#L89-L116)
- [lib/services/product.service.ts:95-116](file://lib/services/product.service.ts#L95-L116)

## Detailed Component Analysis

### Products Endpoints

#### List or Search Products
- Method: GET
- Path: /api/products
- Authentication: Not required
- Query Parameters:
  - categoryId: number (optional)
  - sellerId: number (optional)
  - search: string (optional, max 100 chars)
  - status: enum ["all", "available", "sold"], default "all"
  - page: number (1..1000), default 1
  - limit: number (1..48), default 12
  - sort: enum ["newest", "price_asc", "price_desc"], default "newest"
- Response:
  - 200 OK with JSON body containing:
    - products: array of product objects
    - metadata: { total, page, limit, totalPages }
- Filtering:
  - By category using categoryId
  - By seller using sellerId
  - Keyword search across title and description (case-insensitive)
  - Status filter supports available/sold/all
- Sorting:
  - newest: ordered by createdAt desc
  - price_asc: ascending price
  - price_desc: descending price
- Pagination:
  - skip = (page - 1) * limit
  - take = limit
  - metadata.totalPages computed from total and limit

Example request:
- GET /api/products?search=laptop&categoryId=3&status=available&page=1&limit=12&sort=price_asc

Example response shape:
- { products: [...], metadata: { total, page, limit, totalPages } }

Notes:
- Price range filtering is not exposed as a direct parameter; clients can filter results client-side or use server-side extensions if needed.

**Section sources**
- [app/api/products/route.ts:9-32](file://app/api/products/route.ts#L9-L32)
- [lib/validation/product.schema.ts:50-58](file://lib/validation/product.schema.ts#L50-L58)
- [lib/services/product.service.ts:19-71](file://lib/services/product.service.ts#L19-L71)

#### Create Product
- Method: POST
- Path: /api/products
- Authentication: Required
- Content-Type: multipart/form-data
- Fields:
  - title: string (min 3, max 120)
  - description: string (min 10, max 2000)
  - price: number (positive, max 1,000,000)
  - categoryId: number (positive integer)
  - image: File (optional; validated and uploaded to Cloudinary)
- Rate Limiting:
  - Enforced on create namespace
- Response:
  - 201 Created with the created product object including category and seller details

Image Upload Handling:
- Validates MIME types and magic bytes
- Max size enforced at service level
- Uploaded to Cloudinary with folder unimarket/products and transformations
- Returns secure_url stored as imageUrl

Authorization:
- Requires authenticated session; sellerId set from session

**Section sources**
- [app/api/products/route.ts:34-70](file://app/api/products/route.ts#L34-L70)
- [lib/validation/product.schema.ts:3-22](file://lib/validation/product.schema.ts#L3-L22)
- [lib/services/media.service.ts:89-116](file://lib/services/media.service.ts#L89-L116)
- [lib/services/product.service.ts:95-116](file://lib/services/product.service.ts#L95-L116)

#### Get Product by ID
- Method: GET
- Path: /api/products/:id
- Authentication: Not required
- Path Parameter:
  - id: positive integer
- Response:
  - 200 OK with product object including category and seller details
- Errors:
  - 404 Not Found if product does not exist

**Section sources**
- [app/api/products/[id]/route.ts:7-19](file://app/api/products/[id]/route.ts#L7-L19)
- [lib/services/product.service.ts:73-84](file://lib/services/product.service.ts#L73-L84)

#### Update Product
- Method: PATCH
- Path: /api/products/:id
- Authentication: Required
- Path Parameter:
  - id: positive integer
- Request Body (JSON):
  - title: string (optional)
  - description: string (optional)
  - price: number (optional)
  - categoryId: number (optional)
  - isSold: boolean (optional)
- Authorization:
  - Only the product’s seller can update
- Validation:
  - At least one field must be provided
- Response:
  - 200 OK with updated product object including category and seller details

**Section sources**
- [app/api/products/[id]/route.ts:21-36](file://app/api/products/[id]/route.ts#L21-L36)
- [lib/validation/product.schema.ts:24-48](file://lib/validation/product.schema.ts#L24-L48)
- [lib/services/product.service.ts:126-161](file://lib/services/product.service.ts#L126-L161)

#### Delete Product
- Method: DELETE
- Path: /api/products/:id
- Authentication: Required
- Path Parameter:
  - id: positive integer
- Authorization:
  - Only the product’s seller can delete
- Behavior:
  - Deletes associated order items
  - Deletes product record
  - Attempts to remove Cloudinary image (non-fatal if it fails)
- Response:
  - 200 OK with { success: true, message: "Producto eliminado" }

**Section sources**
- [app/api/products/[id]/route.ts:38-52](file://app/api/products/[id]/route.ts#L38-L52)
- [lib/services/product.service.ts:163-179](file://lib/services/product.service.ts#L163-L179)

### Categories Endpoint

#### List Categories
- Method: GET
- Path: /api/categories
- Authentication: Not required
- Response:
  - 200 OK with array of categories sorted by name ascending

**Section sources**
- [app/api/categories/route.ts:4-13](file://app/api/categories/route.ts#L4-L13)

### Data Model and Relationships

```mermaid
erDiagram
USER {
int id PK
string email UK
string name
string password
string bio
string university
datetime birthDate
string profilePicture
datetime termsAcceptedAt
datetime cookiePolicyAcceptedAt
}
PRODUCT {
int id PK
string title
string description
float price
string imageUrl
int categoryId FK
int sellerId FK
boolean isSold
datetime createdAt
}
CATEGORY {
int id PK
string name UK
}
ORDER {
int id PK
int buyerId FK
float total
datetime createdAt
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
datetime createdAt
datetime updatedAt
}
MESSAGE {
int id PK
string content
datetime createdAt
int senderId FK
int conversationId FK
boolean read
}
PUSH_SUBSCRIPTION {
int id PK
int userId FK
string endpoint UK
string p256dh
string auth
datetime createdAt
}
USER ||--o{ PRODUCT : "sells"
CATEGORY ||--o{ PRODUCT : "contains"
USER ||--o{ ORDER : "buys"
ORDER ||--o{ ORDER_ITEM : "has"
PRODUCT ||--o{ ORDER_ITEM : "referenced_by"
USER ||--o{ CONVERSATION : "participates_in"
CONVERSATION ||--o{ MESSAGE : "contains"
USER ||--o{ PUSH_SUBSCRIPTION : "subscribed_to"
```

**Diagram sources**
- [prisma/schema.prisma:10-108](file://prisma/schema.prisma#L10-L108)

### Product Object Shape
Product responses include related category and seller information:
- id: number
- title: string
- description: string
- price: number
- imageUrl: string
- categoryId: number
- category: { id, name }
- sellerId: number
- seller: { id, name, university, profilePicture }
- isSold: boolean
- createdAt: datetime

Note:
- Availability is represented by isSold; clients may treat false as available.
- Pricing is numeric; currency formatting should be handled by clients.

**Section sources**
- [lib/services/product.service.ts:7-17](file://lib/services/product.service.ts#L7-L17)
- [lib/services/product.service.ts:73-84](file://lib/services/product.service.ts#L73-L84)

### Image Upload Flow (Cloudinary)
- Validates file type and magic bytes
- Enforces maximum size
- Configures Cloudinary credentials
- Uploads with folder unimarket/products and transformations (resize, quality, format)
- Returns secure_url used as imageUrl

```mermaid
flowchart TD
Start(["Upload Request"]) --> Validate["Validate File Type and Size"]
Validate --> |Valid| Configure["Configure Cloudinary Credentials"]
Validate --> |Invalid| Err400["Return 400 Validation Error"]
Configure --> Upload["Upload Stream to Cloudinary"]
Upload --> Success{"Upload Success?"}
Success --> |Yes| ReturnUrl["Return secure_url"]
Success --> |No| Err503["Return 503 Service Unavailable"]
ReturnUrl --> End(["Done"])
Err400 --> End
Err503 --> End
```

**Diagram sources**
- [lib/services/media.service.ts:1-157](file://lib/services/media.service.ts#L1-L157)

## Dependency Analysis
- Route handlers depend on:
  - Validation schemas for input parsing
  - Product service for business logic
  - Media service for image uploads
  - HTTP helpers for standardized responses and error mapping
- Product service depends on:
  - Prisma client for database operations
  - Media service for deleting images on product deletion
- Shared error types ensure consistent error payloads across endpoints.

```mermaid
graph LR
R1["Products Route"] --> VS["Validation Schemas"]
R1 --> PS["Product Service"]
R1 --> MS["Media Service"]
R2["Categories Route"] --> PR["Prisma Client"]
PS --> PR
PS --> MS
R1 --> RH["Response Helpers"]
R2 --> RH
RH --> ER["Error Types"]
```

**Diagram sources**
- [app/api/products/route.ts:1-71](file://app/api/products/route.ts#L1-L71)
- [app/api/categories/route.ts:1-14](file://app/api/categories/route.ts#L1-L14)
- [lib/services/product.service.ts:1-180](file://lib/services/product.service.ts#L1-L180)
- [lib/services/media.service.ts:1-157](file://lib/services/media.service.ts#L1-L157)
- [lib/validation/product.schema.ts:1-59](file://lib/validation/product.schema.ts#L1-L59)
- [lib/http/response.ts:1-68](file://lib/http/response.ts#L1-L68)
- [lib/http/errors.ts:1-56](file://lib/http/errors.ts#L1-L56)

**Section sources**
- [lib/services/product.service.ts:1-180](file://lib/services/product.service.ts#L1-L180)
- [lib/http/response.ts:1-68](file://lib/http/response.ts#L1-L68)
- [lib/http/errors.ts:1-56](file://lib/http/errors.ts#L1-L56)

## Performance Considerations
- Pagination uses skip/take to limit result sets; keep limit reasonable (default 12, max 48).
- Sorting is applied at the database level; prefer price or date-based sorts for large datasets.
- Search performs case-insensitive contains on title and description; consider indexing these fields if dataset grows.
- Image uploads stream directly to Cloudinary; avoid large files beyond the configured maximum.
- Rate limiting protects create endpoints; clients should respect Retry-After headers when present.

## Troubleshooting Guide
Common error scenarios and their causes:
- Validation failures:
  - Missing or invalid fields in create/update requests
  - Out-of-range values for price, length constraints, or invalid enums
  - Response: 400 with code VALIDATION_ERROR and details array
- Unauthorized access:
  - Attempting to update/delete without authentication or not being the owner
  - Response: 401 UNAUTHORIZED or 403 FORBIDDEN
- Resource not found:
  - Product ID does not exist
  - Response: 404 NOT_FOUND
- Service unavailable:
  - Cloudinary configuration missing or upload failure
  - Response: 503 SERVICE_UNAVAILABLE
- Internal server errors:
  - Unexpected exceptions during processing
  - Response: 500 INTERNAL_ERROR

Tips:
- Ensure environment variables for Cloudinary are set before creating products with images.
- Verify that categoryId exists before creating or updating products.
- Respect rate limits on create; implement retry logic with backoff and Retry-After header handling.

**Section sources**
- [lib/http/errors.ts:1-56](file://lib/http/errors.ts#L1-L56)
- [lib/http/response.ts:18-68](file://lib/http/response.ts#L18-L68)
- [lib/services/media.service.ts:13-23](file://lib/services/media.service.ts#L13-L23)
- [lib/services/product.service.ts:101-103](file://lib/services/product.service.ts#L101-L103)
- [lib/services/product.service.ts:136-138](file://lib/services/product.service.ts#L136-L138)
- [lib/services/product.service.ts:169-171](file://lib/services/product.service.ts#L169-L171)

## Conclusion
The Products API provides robust CRUD operations, flexible search and filtering, pagination, and secure image uploads. Standardized error handling and response formats simplify client integration. For best performance, adhere to pagination limits, use appropriate sorting, and ensure proper environment configuration for external services like Cloudinary.