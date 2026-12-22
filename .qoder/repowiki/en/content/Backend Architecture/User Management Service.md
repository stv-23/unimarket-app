# User Management Service

<cite>
**Referenced Files in This Document**
- [route.ts](file://app\api\user\update\route.ts)
- [route.ts](file://app\api\upload\profile-picture\route.ts)
- [route.ts](file://app\api\users\[id]\route.ts)
- [page.tsx](file://app\profile\edit\page.tsx)
- [user.service.ts](file://lib\services\user.service.ts)
- [media.service.ts](file://lib\services\media.service.ts)
- [user.schema.ts](file://lib\validation\user.schema.ts)
- [schema.prisma](file://prisma\schema.prisma)
- [API.md](file://docs\API.md)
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
This document explains the Unimarket user management service with a focus on profile operations and media handling. It covers how users update personal information, manage university affiliation and contact preferences, upload profile pictures via Cloudinary, and how public profile visibility and privacy controls are enforced. It also documents validation, security measures for file uploads, image processing pipelines, and performance considerations for image optimization and CDN delivery.

## Project Structure
The user management functionality spans thin API route handlers, a business logic layer (services), input validation schemas, and the Prisma data model. The profile editing UI triggers two server calls: an image upload endpoint followed by a profile update endpoint. Public seller profiles are exposed through a read-only endpoint that intentionally omits sensitive fields.

```mermaid
graph TB
subgraph "Frontend"
EditPage["Profile Edit Page"]
end
subgraph "Next.js API Routes"
UpdateRoute["PATCH /api/user/update"]
UploadRoute["POST /api/upload/profile-picture"]
GetUserRoute["GET /api/users/[id]"]
end
subgraph "Services"
UserService["User Service"]
MediaService["Media Service"]
end
subgraph "Data & Storage"
Prisma["Prisma Client"]
Cloudinary["Cloudinary CDN"]
end
EditPage --> UploadRoute
EditPage --> UpdateRoute
UploadRoute --> MediaService
UpdateRoute --> UserService
GetUserRoute --> UserService
UserService --> Prisma
MediaService --> Cloudinary
```

**Diagram sources**
- [route.ts](file://app\api\user\update\route.ts)
- [route.ts](file://app\api\upload\profile-picture\route.ts)
- [route.ts](file://app\api\users\[id]\route.ts)
- [page.tsx](file://app\profile\edit\page.tsx)
- [user.service.ts](file://lib\services\user.service.ts)
- [media.service.ts](file://lib\services\media.service.ts)

**Section sources**
- [route.ts](file://app\api\user\update\route.ts)
- [route.ts](file://app\api\upload\profile-picture\route.ts)
- [route.ts](file://app\api\users\[id]\route.ts)
- [page.tsx](file://app\profile\edit\page.tsx)
- [user.service.ts](file://lib\services\user.service.ts)
- [media.service.ts](file://lib\services\media.service.ts)
- [schema.prisma](file://prisma\schema.prisma)

## Core Components
- Profile update endpoint: Validates request body, enforces authentication, and delegates to the user service to persist changes.
- Profile picture upload endpoint: Enforces rate limiting, validates file type/size/magic bytes, uploads to Cloudinary, and returns a secure URL.
- Public profile lookup endpoint: Returns a sanitized seller profile without exposing private fields.
- User service: Implements profile updates, age validation, safe field selection, and orphaned image cleanup.
- Media service: Handles Cloudinary configuration, image validation, transformations, and deletion helpers.
- Validation schema: Enforces name/bio/university length limits, birth date validity, and restricts profile picture URLs to Cloudinary origins.
- Data model: Defines user fields including optional profile picture and university.

**Section sources**
- [route.ts](file://app\api\user\update\route.ts)
- [route.ts](file://app\api\upload\profile-picture\route.ts)
- [route.ts](file://app\api\users\[id]\route.ts)
- [user.service.ts](file://lib\services\user.service.ts)
- [media.service.ts](file://lib\services\media.service.ts)
- [user.schema.ts](file://lib\validation\user.schema.ts)
- [schema.prisma](file://prisma\schema.prisma)

## Architecture Overview
The system follows a layered architecture:
- Route handlers perform auth checks, parsing, and error mapping.
- Services encapsulate business rules and database interactions.
- Media service integrates with Cloudinary for storage and transformation.
- Validation schemas enforce constraints at the boundary.

```mermaid
sequenceDiagram
participant FE as "Profile Edit Page"
participant UR as "Upload Route"
participant MS as "Media Service"
participant CD as "Cloudinary"
participant UPR as "Update Route"
participant US as "User Service"
participant DB as "Prisma/DB"
FE->>UR : POST /api/upload/profile-picture (multipart image)
UR->>MS : validateAndReadImageFile(file)
MS-->>UR : Buffer or ValidationError
UR->>MS : uploadProfilePicture(buffer)
MS->>CD : upload_stream(transformations)
CD-->>MS : secure_url
MS-->>UR : secure_url
UR-->>FE : { url }
FE->>UPR : PATCH /api/user/update (JSON)
UPR->>US : updateUserProfile(userId, payload)
US->>DB : update User (select PUBLIC_USER_SELECT)
DB-->>US : updated user
US-->>UPR : user
UPR-->>FE : { user }
```

**Diagram sources**
- [route.ts](file://app\api\upload\profile-picture\route.ts)
- [route.ts](file://app\api\user\update\route.ts)
- [media.service.ts](file://lib\services\media.service.ts)
- [user.service.ts](file://lib\services\user.service.ts)

## Detailed Component Analysis

### Profile Update Flow
- Authentication is required before updating the profile.
- Request body is validated against the profile update schema.
- The service parses and validates birth date, enforces minimum age, and updates allowed fields.
- If a new profile picture URL is provided and differs from the existing one, the old Cloudinary asset is deleted asynchronously.

```mermaid
flowchart TD
Start(["PATCH /api/user/update"]) --> Auth["Require authentication"]
Auth --> Validate["Validate JSON body"]
Validate --> ParseDate["Parse birthDate if present"]
ParseDate --> AgeCheck{"Age >= 18?"}
AgeCheck -- No --> ErrAge["Return validation error"]
AgeCheck -- Yes --> FetchExisting["Fetch existing profilePicture"]
FetchExisting --> UpdateDB["Update User fields"]
UpdateDB --> ComparePic{"New pic != old pic?"}
ComparePic -- Yes --> DeleteOld["Delete old Cloudinary image (best-effort)"]
ComparePic -- No --> ReturnUser["Return updated user"]
DeleteOld --> ReturnUser
ReturnUser --> End(["Response"])
ErrAge --> End
```

**Diagram sources**
- [route.ts](file://app\api\user\update\route.ts)
- [user.service.ts](file://lib\services\user.service.ts)
- [user.schema.ts](file://lib\validation\user.schema.ts)

**Section sources**
- [route.ts](file://app\api\user\update\route.ts)
- [user.service.ts](file://lib\services\user.service.ts)
- [user.schema.ts](file://lib\validation\user.schema.ts)

### Profile Picture Upload and Image Processing Pipeline
- Rate limiting protects the upload endpoint.
- File validation includes MIME allowlist, size cap, and magic byte signature verification.
- Cloudinary upload applies transformations:
  - Product images: limit crop to 1200x1200, auto quality and format.
  - Profile pictures: face-aware fill crop to 400x400, auto quality and format.
- A secure HTTPS URL is returned to the client.

```mermaid
flowchart TD
Start(["POST /api/upload/profile-picture"]) --> RL["Enforce rate limit"]
RL --> Auth["Require authentication"]
Auth --> ReadForm["Read multipart form 'image'"]
ReadForm --> Validate["validateAndReadImageFile()"]
Validate --> Valid{"Valid?"}
Valid -- No --> ErrVal["Return validation error"]
Valid -- Yes --> Configure["Configure Cloudinary"]
Configure --> Upload["upload_stream(transformations)"]
Upload --> Success{"Uploaded?"}
Success -- No --> ErrUpload["Return upload error"]
Success -- Yes --> ReturnUrl["Return { url }"]
ErrVal --> End(["Response"])
ErrUpload --> End
ReturnUrl --> End
```

**Diagram sources**
- [route.ts](file://app\api\upload\profile-picture\route.ts)
- [media.service.ts](file://lib\services\media.service.ts)

**Section sources**
- [route.ts](file://app\api\upload\profile-picture\route.ts)
- [media.service.ts](file://lib\services\media.service.ts)

### Public Profile Lookup and Privacy Controls
- The GET endpoint accepts a numeric user ID and returns a public-safe seller profile.
- Sensitive fields such as email and password are never included.
- The response includes aggregated counts of active and sold listings plus product metadata.

```mermaid
sequenceDiagram
participant Client as "Client"
participant R as "GET /api/users/[id]"
participant S as "User Service"
participant DB as "Prisma/DB"
Client->>R : GET /api/users/ : id
R->>S : getPublicSellerProfile(sellerId)
S->>DB : findUnique User (public select)
DB-->>S : User
S->>DB : findMany Product (sellerId)
DB-->>S : Products
S-->>R : { user, activeCount, soldCount, products }
R-->>Client : Public profile JSON
```

**Diagram sources**
- [route.ts](file://app\api\users\[id]\route.ts)
- [user.service.ts](file://lib\services\user.service.ts)

**Section sources**
- [route.ts](file://app\api\users\[id]\route.ts)
- [user.service.ts](file://lib\services\user.service.ts)

### Frontend Integration Example
The profile edit page demonstrates the typical client flow:
- If a new image is selected, it is uploaded first to obtain a Cloudinary URL.
- Then the profile update endpoint is called with the new URL and other fields.
- Errors during upload or update are surfaced to the user.

```mermaid
sequenceDiagram
participant UI as "Profile Edit UI"
participant Upload as "POST /api/upload/profile-picture"
participant Update as "PATCH /api/user/update"
UI->>Upload : FormData(image)
Upload-->>UI : { url }
UI->>Update : JSON({ name, bio, university, birthDate, profilePicture })
Update-->>UI : { user }
```

**Diagram sources**
- [page.tsx](file://app\profile\edit\page.tsx)
- [route.ts](file://app\api\upload\profile-picture\route.ts)
- [route.ts](file://app\api\user\update\route.ts)

**Section sources**
- [page.tsx](file://app\profile\edit\page.tsx)

### Data Model and Field Scope
- The User model includes optional fields for biography, university, birth date, and profile picture.
- Public queries use explicit selects to avoid leaking sensitive fields.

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
int categoryId
int sellerId FK
boolean isSold
datetime createdAt
}
USER ||--o{ PRODUCT : "owns"
```

**Diagram sources**
- [schema.prisma](file://prisma\schema.prisma)

**Section sources**
- [schema.prisma](file://prisma\schema.prisma)

## Dependency Analysis
- Route handlers depend on:
  - Authentication utilities
  - HTTP helpers for parsing and standardized responses
  - Validation schemas
  - Business services
- User service depends on:
  - Prisma client
  - Media service for orphaned image cleanup
- Media service depends on:
  - Environment configuration for Cloudinary credentials
  - Cloudinary SDK for upload and delete operations

```mermaid
graph LR
UpdateRoute["PATCH /api/user/update"] --> UserService["User Service"]
UploadRoute["POST /api/upload/profile-picture"] --> MediaService["Media Service"]
GetUserRoute["GET /api/users/[id]"] --> UserService
UserService --> Prisma["Prisma Client"]
UserService --> MediaService
MediaService --> Cloudinary["Cloudinary"]
```

**Diagram sources**
- [route.ts](file://app\api\user\update\route.ts)
- [route.ts](file://app\api\upload\profile-picture\route.ts)
- [route.ts](file://app\api\users\[id]\route.ts)
- [user.service.ts](file://lib\services\user.service.ts)
- [media.service.ts](file://lib\services\media.service.ts)

**Section sources**
- [route.ts](file://app\api\user\update\route.ts)
- [route.ts](file://app\api\upload\profile-picture\route.ts)
- [route.ts](file://app\api\users\[id]\route.ts)
- [user.service.ts](file://lib\services\user.service.ts)
- [media.service.ts](file://lib\services\media.service.ts)

## Performance Considerations
- Image transformations are delegated to Cloudinary:
  - Auto quality and format selection reduce bandwidth.
  - Face-aware cropping ensures consistent avatar framing.
- Use HTTPS URLs from Cloudinary to leverage CDN caching and edge delivery.
- Avoid re-uploading unchanged images; reuse stored URLs when possible.
- Keep payload sizes small by validating maximum file size on the server.
- For high traffic, consider rate limiting around uploads to protect resources.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Invalid or missing image: Ensure the file is present, non-empty, and within the allowed MIME types and size limits. Magic byte validation rejects spoofed files.
- Upload failures: Verify Cloudinary environment variables are configured. Check network connectivity and retry transient errors.
- Birth date validation: Provide a valid ISO date string; the service enforces a minimum age requirement.
- Profile picture URL validation: Only Cloudinary-origin URLs are accepted for profile updates.
- Not found errors: Ensure the user ID exists and is a positive integer.

**Section sources**
- [media.service.ts](file://lib\services\media.service.ts)
- [user.schema.ts](file://lib\validation\user.schema.ts)
- [user.service.ts](file://lib\services\user.service.ts)
- [API.md](file://docs\API.md)

## Conclusion
The Unimarket user management service provides secure, validated, and efficient profile operations with robust media handling. Profile updates are constrained by strict validation and privacy-preserving selects. Profile picture uploads integrate Cloudinary with comprehensive validation and optimized transformations. Public profile endpoints expose only necessary information, ensuring safety and performance across the platform.