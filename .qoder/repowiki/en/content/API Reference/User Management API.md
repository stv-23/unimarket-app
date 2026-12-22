# User Management API

<cite>
**Referenced Files in This Document**
- [app/api/user/update/route.ts](file://app/api/user/update/route.ts)
- [app/api/upload/profile-picture/route.ts](file://app/api/upload/profile-picture/route.ts)
- [app/api/users/[id]/route.ts](file://app/api/users/[id]/route.ts)
- [app/api/auth/me/route.ts](file://app/api/auth/me/route.ts)
- [lib/validation/user.schema.ts](file://lib/validation/user.schema.ts)
- [lib/services/media.service.ts](file://lib/services/media.service.ts)
- [lib/services/user.service.ts](file://lib/services/user.service.ts)
- [prisma/schema.prisma](file://prisma/schema.prisma)
- [app/profile/edit/page.tsx](file://app/profile/edit/page.tsx)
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
This document provides comprehensive API documentation for user management endpoints focused on profile updates, profile picture uploads with Cloudinary integration, and public profile retrieval. It covers request parameters, validation rules, response formats, file upload handling, security measures, and privacy considerations.

## Project Structure
The user management features are implemented as Next.js App Router API routes backed by Prisma and a media service that integrates Cloudinary. The relevant files include:
- Profile update endpoint
- Profile picture upload endpoint
- Public seller profile retrieval endpoint
- Current user profile retrieval endpoint
- Validation schemas
- Media service for Cloudinary operations
- Database schema defining the User model

```mermaid
graph TB
subgraph "API Routes"
A["PATCH /api/user/update"]
B["POST /api/upload/profile-picture"]
C["GET /api/users/[id]"]
D["GET /api/auth/me"]
end
subgraph "Services"
S1["user.service.ts"]
S2["media.service.ts"]
end
subgraph "Validation"
V["user.schema.ts"]
end
subgraph "Database"
DB["Prisma (PostgreSQL)"]
end
A --> V
A --> S1
B --> S2
C --> S1
D --> S1
S1 --> DB
S2 --> DB
```

**Diagram sources**
- [app/api/user/update/route.ts:1-25](file://app/api/user/update/route.ts#L1-L25)
- [app/api/upload/profile-picture/route.ts:1-25](file://app/api/upload/profile-picture/route.ts#L1-L25)
- [app/api/users/[id]/route.ts:1-18](file://app/api/users/[id]/route.ts#L1-L18)
- [app/api/auth/me/route.ts:1-14](file://app/api/auth/me/route.ts#L1-L14)
- [lib/validation/user.schema.ts:1-46](file://lib/validation/user.schema.ts#L1-L46)
- [lib/services/user.service.ts:1-138](file://lib/services/user.service.ts#L1-L138)
- [lib/services/media.service.ts:1-187](file://lib/services/media.service.ts#L1-L187)
- [prisma/schema.prisma:10-26](file://prisma/schema.prisma#L10-L26)

**Section sources**
- [app/api/user/update/route.ts:1-25](file://app/api/user/update/route.ts#L1-L25)
- [app/api/upload/profile-picture/route.ts:1-25](file://app/api/upload/profile-picture/route.ts#L1-L25)
- [app/api/users/[id]/route.ts:1-18](file://app/api/users/[id]/route.ts#L1-L18)
- [app/api/auth/me/route.ts:1-14](file://app/api/auth/me/route.ts#L1-L14)
- [lib/validation/user.schema.ts:1-46](file://lib/validation/user.schema.ts#L1-L46)
- [lib/services/media.service.ts:1-187](file://lib/services/media.service.ts#L1-L187)
- [lib/services/user.service.ts:1-138](file://lib/services/user.service.ts#L1-L138)
- [prisma/schema.prisma:10-26](file://prisma/schema.prisma#L10-L26)

## Core Components
- PATCH /api/user/update: Updates authenticated user’s profile fields including name, bio, university, birthDate, and profilePicture URL.
- POST /api/upload/profile-picture: Accepts multipart form data to upload an image to Cloudinary and returns a secure URL.
- GET /api/users/[id]: Retrieves a public-safe seller profile without exposing sensitive fields.
- GET /api/auth/me: Returns the authenticated user’s profile using session-based authentication.

Key behaviors:
- Input validation via Zod schema for profile updates.
- Rate limiting on profile picture uploads.
- Image validation and magic byte checks before Cloudinary upload.
- Automatic cleanup of old Cloudinary assets when profile picture changes.

**Section sources**
- [app/api/user/update/route.ts:1-25](file://app/api/user/update/route.ts#L1-L25)
- [app/api/upload/profile-picture/route.ts:1-25](file://app/api/upload/profile-picture/route.ts#L1-L25)
- [app/api/users/[id]/route.ts:1-18](file://app/api/users/[id]/route.ts#L1-L18)
- [app/api/auth/me/route.ts:1-14](file://app/api/auth/me/route.ts#L1-L14)
- [lib/validation/user.schema.ts:1-46](file://lib/validation/user.schema.ts#L1-L46)
- [lib/services/media.service.ts:1-187](file://lib/services/media.service.ts#L1-L187)
- [lib/services/user.service.ts:1-138](file://lib/services/user.service.ts#L1-L138)

## Architecture Overview
The user management flow combines API routes, validation, services, and storage:
- Client sends JSON or multipart requests to API routes.
- API routes enforce authentication and rate limits where applicable.
- Validation schemas ensure safe input.
- Services interact with the database and Cloudinary.
- Responses are standardized through a common success/error wrapper.

```mermaid
sequenceDiagram
participant Client as "Client"
participant UpdateRoute as "PATCH /api/user/update"
participant UploadRoute as "POST /api/upload/profile-picture"
participant UserService as "user.service.ts"
participant MediaService as "media.service.ts"
participant Cloudinary as "Cloudinary"
participant DB as "Prisma/DB"
Note over Client,UpdateRoute : Profile update flow
Client->>UpdateRoute : PATCH {name,bio,university,birthDate,profilePicture}
UpdateRoute->>UserService : updateUserProfile(userId,input)
UserService->>DB : Update User fields
alt Old profilePicture exists and differs
UserService->>MediaService : deleteCloudinaryImageByUrl(oldUrl)
end
UpdateRoute-->>Client : {user}
Note over Client,UploadRoute : Profile picture upload flow
Client->>UploadRoute : POST multipart {image}
UploadRoute->>MediaService : uploadProfilePicture(file)
MediaService->>Cloudinary : upload_stream(transformations)
Cloudinary-->>MediaService : secure_url
MediaService-->>UploadRoute : url
UploadRoute-->>Client : {url}
```

**Diagram sources**
- [app/api/user/update/route.ts:1-25](file://app/api/user/update/route.ts#L1-L25)
- [app/api/upload/profile-picture/route.ts:1-25](file://app/api/upload/profile-picture/route.ts#L1-L25)
- [lib/services/user.service.ts:49-90](file://lib/services/user.service.ts#L49-L90)
- [lib/services/media.service.ts:118-145](file://lib/services/media.service.ts#L118-L145)

## Detailed Component Analysis

### Profile Update Endpoint
- Method: PATCH
- Path: /api/user/update
- Authentication: Required (session-based)
- Content-Type: application/json
- Request body fields:
  - name: string, required, trimmed, min 2, max 80
  - bio: string | null, optional, trimmed, max 500
  - university: string | null, optional, trimmed, max 120
  - birthDate: string | null, optional, valid date string; must be >= 18 years at service layer
  - profilePicture: string | null, optional, must start with allowed Cloudinary prefix
- Response:
  - Success: 200 OK with { user } containing public-safe fields
  - Error: Standardized error object via handleApiError

Behavior:
- Validates input using Zod schema.
- Parses and validates birthDate; enforces age >= 18.
- Updates only provided fields; clears optional fields if explicitly null.
- If profilePicture changes, deletes old Cloudinary asset best-effort.

```mermaid
flowchart TD
Start(["PATCH /api/user/update"]) --> Auth["requireAuth()"]
Auth --> Validate["parseJsonBody(updateProfileSchema)"]
Validate --> ParseBirth["Parse & validate birthDate"]
ParseBirth --> AgeCheck{"Age >= 18?"}
AgeCheck --> |No| ErrAge["ValidationError: under 18"]
AgeCheck --> |Yes| UpdateDB["prisma.user.update(...)"]
UpdateDB --> CheckOldPic{"Old profilePicture exists<br/>and differs?"}
CheckOldPic --> |Yes| DeleteOld["deleteCloudinaryImageByUrl(oldUrl)"]
CheckOldPic --> |No| ReturnUser["Return updated user"]
DeleteOld --> ReturnUser
ErrAge --> End(["Error response"])
ReturnUser --> End
```

**Diagram sources**
- [app/api/user/update/route.ts:1-25](file://app/api/user/update/route.ts#L1-L25)
- [lib/validation/user.schema.ts:1-46](file://lib/validation/user.schema.ts#L1-L46)
- [lib/services/user.service.ts:49-90](file://lib/services/user.service.ts#L49-L90)

**Section sources**
- [app/api/user/update/route.ts:1-25](file://app/api/user/update/route.ts#L1-L25)
- [lib/validation/user.schema.ts:1-46](file://lib/validation/user.schema.ts#L1-L46)
- [lib/services/user.service.ts:49-90](file://lib/services/user.service.ts#L49-L90)

### Profile Picture Upload Endpoint
- Method: POST
- Path: /api/upload/profile-picture
- Authentication: Required (session-based)
- Rate Limiting: 10 requests per 15 minutes per namespace
- Content-Type: multipart/form-data
- Form field:
  - image: File (required)
- Supported formats: JPEG, PNG, WEBP, GIF
- Max size: 5 MB
- Security:
  - MIME type check
  - Magic bytes signature verification
  - Cloudinary configuration guard
- Response:
  - Success: 200 OK with { url } (Cloudinary secure URL)
  - Error: Standardized error object via handleApiError

Upload pipeline:
- Validates file presence, MIME type, size, and magic bytes.
- Configures Cloudinary credentials.
- Streams file to Cloudinary with transformations (face gravity, 400x400 fill, auto quality/format).
- Returns secure URL.

```mermaid
flowchart TD
Start(["POST /api/upload/profile-picture"]) --> RL["enforceRateLimit()"]
RL --> Auth["requireAuth()"]
Auth --> FormData["req.formData() -> image"]
FormData --> Validate["validateAndReadImageFile(file)"]
Validate --> Valid{"Valid image?"}
Valid --> |No| ErrVal["ValidationError"]
Valid --> |Yes| Configure["configureCloudinary()"]
Configure --> Upload["cloudinary.uploader.upload_stream(...)"]
Upload --> Result{"secure_url present?"}
Result --> |No| ErrUpload["Upload failed"]
Result --> |Yes| ReturnURL["Return { url }"]
ErrVal --> End(["Error response"])
ErrUpload --> End
ReturnURL --> End
```

**Diagram sources**
- [app/api/upload/profile-picture/route.ts:1-25](file://app/api/upload/profile-picture/route.ts#L1-L25)
- [lib/services/media.service.ts:68-87](file://lib/services/media.service.ts#L68-L87)
- [lib/services/media.service.ts:118-145](file://lib/services/media.service.ts#L118-L145)

**Section sources**
- [app/api/upload/profile-picture/route.ts:1-25](file://app/api/upload/profile-picture/route.ts#L1-L25)
- [lib/services/media.service.ts:1-187](file://lib/services/media.service.ts#L1-L187)

### Public Seller Profile Retrieval Endpoint
- Method: GET
- Path: /api/users/[id]
- Parameters:
  - id: positive integer (validated)
- Response:
  - Success: 200 OK with public-safe seller profile including activeCount, soldCount, and products list
  - Error: Standardized error object via handleApiError

Privacy:
- Never exposes email, birthDate, password, or other private fields.
- Returns only public fields plus product counts and listings.

**Section sources**
- [app/api/users/[id]/route.ts:1-18](file://app/api/users/[id]/route.ts#L1-L18)
- [lib/services/user.service.ts:96-138](file://lib/services/user.service.ts#L96-L138)

### Current User Profile Retrieval Endpoint
- Method: GET
- Path: /api/auth/me
- Authentication: Required (session-based)
- Response:
  - Success: 200 OK with { user } containing public-safe fields
  - Error: Standardized error object via handleApiError

**Section sources**
- [app/api/auth/me/route.ts:1-14](file://app/api/auth/me/route.ts#L1-L14)
- [lib/services/user.service.ts:18-29](file://lib/services/user.service.ts#L18-L29)

## Dependency Analysis
- API routes depend on:
  - Authentication helpers
  - Validation schemas
  - Service functions for business logic
  - Media service for Cloudinary operations
- Services depend on:
  - Prisma client for database access
  - Environment configuration for Cloudinary
- Data model:
  - User model includes profilePicture and other public fields

```mermaid
graph LR
UpdateRoute["PATCH /api/user/update"] --> Schema["updateProfileSchema"]
UpdateRoute --> UserService["updateUserProfile"]
UploadRoute["POST /api/upload/profile-picture"] --> MediaService["uploadProfilePicture"]
PublicRoute["GET /api/users/[id]"] --> UserService
MeRoute["GET /api/auth/me"] --> UserService
UserService --> Prisma["Prisma DB"]
MediaService --> Cloudinary["Cloudinary"]
```

**Diagram sources**
- [app/api/user/update/route.ts:1-25](file://app/api/user/update/route.ts#L1-L25)
- [app/api/upload/profile-picture/route.ts:1-25](file://app/api/upload/profile-picture/route.ts#L1-L25)
- [app/api/users/[id]/route.ts:1-18](file://app/api/users/[id]/route.ts#L1-L18)
- [app/api/auth/me/route.ts:1-14](file://app/api/auth/me/route.ts#L1-L14)
- [lib/validation/user.schema.ts:1-46](file://lib/validation/user.schema.ts#L1-L46)
- [lib/services/user.service.ts:1-138](file://lib/services/user.service.ts#L1-L138)
- [lib/services/media.service.ts:1-187](file://lib/services/media.service.ts#L1-L187)

**Section sources**
- [lib/services/user.service.ts:1-138](file://lib/services/user.service.ts#L1-L138)
- [lib/services/media.service.ts:1-187](file://lib/services/media.service.ts#L1-L187)
- [prisma/schema.prisma:10-26](file://prisma/schema.prisma#L10-L26)

## Performance Considerations
- Profile picture uploads stream directly to Cloudinary, minimizing server memory usage.
- Transformations are applied server-side by Cloudinary (auto quality/format), reducing bandwidth.
- Rate limiting protects against abuse on the upload endpoint.
- Database queries use selective projections to minimize payload size.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common errors and causes:
- Validation errors:
  - Name too short/long, bio/university length exceeded
  - Invalid birthDate format or under 18
  - Disallowed profilePicture URL prefix
- Upload errors:
  - Missing or invalid image file
  - Unsupported MIME type
  - File exceeds 5 MB
  - Magic bytes mismatch (spoofed file)
  - Cloudinary not configured or upload failure
- Not found errors:
  - User ID does not exist for public profile retrieval

Mitigations:
- Ensure correct Content-Type and field names for multipart uploads.
- Validate images client-side and server-side.
- Confirm environment variables for Cloudinary are set.
- Use standardized error responses from handleApiError.

**Section sources**
- [lib/validation/user.schema.ts:1-46](file://lib/validation/user.schema.ts#L1-L46)
- [lib/services/media.service.ts:68-87](file://lib/services/media.service.ts#L68-L87)
- [lib/services/media.service.ts:118-145](file://lib/services/media.service.ts#L118-L145)
- [lib/services/user.service.ts:49-90](file://lib/services/user.service.ts#L49-L90)

## Conclusion
The user management API provides secure, validated endpoints for updating profiles and uploading profile pictures with robust Cloudinary integration. Public profile retrieval ensures privacy by excluding sensitive fields. Rate limiting, strict validation, and magic byte checks enhance security and reliability.

[No sources needed since this section summarizes without analyzing specific files]