# User Profiles

<cite>
**Referenced Files in This Document**
- [app/profile/page.tsx](file://app/profile/page.tsx)
- [app/profile/edit/page.tsx](file://app/profile/edit/page.tsx)
- [app/users/[id]/page.tsx](file://app/users/[id]/page.tsx)
- [components/ui/Avatar.tsx](file://components/ui/Avatar.tsx)
- [components/users/ContactSellerButton.tsx](file://components/users/ContactSellerButton.tsx)
- [lib/services/user.service.ts](file://lib/services/user.service.ts)
- [lib/validation/user.schema.ts](file://lib/validation/user.schema.ts)
- [lib/services/media.service.ts](file://lib/services/media.service.ts)
- [app/api/upload/profile-picture/route.ts](file://app/api/upload/profile-picture/route.ts)
- [app/api/user/update/route.ts](file://app/api/user/update/route.ts)
- [app/api/users/[id]/route.ts](file://app/api/users/[id]/route.ts)
- [prisma/schema.prisma](file://prisma/schema.prisma)
- [components/providers/AuthProvider.tsx](file://components/providers/AuthProvider.tsx)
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
This document explains the Unimarket user profile system, covering both the authenticated profile management and the public seller profile view. It details how user information is displayed, how avatars are managed, how activity history (active products, sold items, purchases, and sales orders) is shown, and how editing works with validation, image upload handling, and real-time preview. It also documents the public user profile view with contact options and seller information, data synchronization patterns, optimistic updates, error recovery, privacy considerations, and integration points with user management services and media upload handling. Guidance for extending profile features and implementing advanced user management capabilities is included.

## Project Structure
The profile system spans client pages, server routes, services, and shared UI components:
- Client-side profile pages:
  - Profile dashboard: app/profile/page.tsx
  - Profile editor: app/profile/edit/page.tsx
  - Public seller profile: app/users/[id]/page.tsx
- Shared UI:
  - Avatar component: components/ui/Avatar.tsx
  - Contact seller button: components/users/ContactSellerButton.tsx
- Server APIs:
  - Update profile: app/api/user/update/route.ts
  - Upload profile picture: app/api/upload/profile-picture/route.ts
  - Public profile API: app/api/users/[id]/route.ts
- Services and validation:
  - User service: lib/services/user.service.ts
  - Validation schema: lib/validation/user.schema.ts
  - Media service: lib/services/media.service.ts
- Data model:
  - Prisma schema: prisma/schema.prisma
- Authentication context:
  - Auth provider: components/providers/AuthProvider.tsx

```mermaid
graph TB
subgraph "Client Pages"
P["Profile Page<br/>app/profile/page.tsx"]
E["Edit Profile Page<br/>app/profile/edit/page.tsx"]
U["Public Seller Page<br/>app/users/[id]/page.tsx"]
end
subgraph "Shared UI"
A["Avatar<br/>components/ui/Avatar.tsx"]
C["ContactSellerButton<br/>components/users/ContactSellerButton.tsx"]
end
subgraph "Server Routes"
R1["PATCH /api/user/update<br/>app/api/user/update/route.ts"]
R2["POST /api/upload/profile-picture<br/>app/api/upload/profile-picture/route.ts"]
R3["GET /api/users/[id]<br/>app/api/users/[id]/route.ts"]
end
subgraph "Services & Validation"
S1["User Service<br/>lib/services/user.service.ts"]
V1["Validation Schema<br/>lib/validation/user.schema.ts"]
M1["Media Service<br/>lib/services/media.service.ts"]
end
subgraph "Data Model"
D["Prisma Schema<br/>prisma/schema.prisma"]
end
subgraph "Auth Context"
AC["AuthProvider<br/>components/providers/AuthProvider.tsx"]
end
P --> R1
P --> R2
P --> R3
E --> R1
E --> R2
U --> R3
U --> C
E --> A
P --> A
R1 --> S1
R1 --> V1
R2 --> M1
S1 --> D
M1 --> D
P --> AC
E --> AC
U --> AC
```

**Diagram sources**
- [app/profile/page.tsx:1-461](file://app/profile/page.tsx#L1-L461)
- [app/profile/edit/page.tsx:1-300](file://app/profile/edit/page.tsx#L1-L300)
- [app/users/[id]/page.tsx:1-129](file://app/users/[id]/page.tsx#L1-L129)
- [components/ui/Avatar.tsx:1-41](file://components/ui/Avatar.tsx#L1-L41)
- [components/users/ContactSellerButton.tsx:1-56](file://components/users/ContactSellerButton.tsx#L1-L56)
- [app/api/user/update/route.ts:1-25](file://app/api/user/update/route.ts#L1-L25)
- [app/api/upload/profile-picture/route.ts:1-25](file://app/api/upload/profile-picture/route.ts#L1-L25)
- [app/api/users/[id]/route.ts:1-18](file://app/api/users/[id]/route.ts#L1-L18)
- [lib/services/user.service.ts:1-138](file://lib/services/user.service.ts#L1-L138)
- [lib/validation/user.schema.ts:1-45](file://lib/validation/user.schema.ts#L1-L45)
- [lib/services/media.service.ts:1-157](file://lib/services/media.service.ts#L1-L157)
- [prisma/schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)
- [components/providers/AuthProvider.tsx:1-112](file://components/providers/AuthProvider.tsx#L1-L112)

**Section sources**
- [app/profile/page.tsx:1-461](file://app/profile/page.tsx#L1-L461)
- [app/profile/edit/page.tsx:1-300](file://app/profile/edit/page.tsx#L1-L300)
- [app/users/[id]/page.tsx:1-129](file://app/users/[id]/page.tsx#L1-L129)
- [components/ui/Avatar.tsx:1-41](file://components/ui/Avatar.tsx#L1-L41)
- [components/users/ContactSellerButton.tsx:1-56](file://components/users/ContactSellerButton.tsx#L1-L56)
- [lib/services/user.service.ts:1-138](file://lib/services/user.service.ts#L1-L138)
- [lib/validation/user.schema.ts:1-45](file://lib/validation/user.schema.ts#L1-L45)
- [lib/services/media.service.ts:1-157](file://lib/services/media.service.ts#L1-L157)
- [app/api/upload/profile-picture/route.ts:1-25](file://app/api/upload/profile-picture/route.ts#L1-L25)
- [app/api/user/update/route.ts:1-25](file://app/api/user/update/route.ts#L1-L25)
- [app/api/users/[id]/route.ts:1-18](file://app/api/users/[id]/route.ts#L1-L18)
- [prisma/schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)
- [components/providers/AuthProvider.tsx:1-112](file://components/providers/AuthProvider.tsx#L1-L112)

## Core Components
- Profile page (authenticated): Displays user info, avatar, biography, university, active/sold products, purchase reservations, and received sales orders. Provides quick actions to edit profile, sell a product, open messages, and view the public profile. Includes account deletion flow and reservation cancellation.
- Edit profile page: Form with fields for name, email (read-only), university, birth date, bio, and profile picture. Implements client-side validation, file type and size checks, real-time preview, uploads image via API, then updates profile via PATCH. Uses optimistic update by setting setUser on success.
- Public seller profile page: Server-rendered page that fetches a safe public profile and active listings, shows seller stats, and includes a contact seller button that opens a chat or prompts login.
- Avatar component: Renders either an uploaded image or initials fallback with accessible label.
- Contact seller button: Initiates chat creation or redirects to login if not authenticated.

Key responsibilities:
- Data fetching and display: Profile page loads products and orders; public page loads seller profile and products.
- Editing and validation: Edit page validates inputs and coordinates image upload and profile update.
- Public exposure: Public page exposes only allowed fields and counts.
- Media handling: Media service validates images, enforces limits, and uploads to Cloudinary.
- Privacy: Public endpoints select minimal fields; sensitive fields are excluded from public responses.

**Section sources**
- [app/profile/page.tsx:1-461](file://app/profile/page.tsx#L1-L461)
- [app/profile/edit/page.tsx:1-300](file://app/profile/edit/page.tsx#L1-L300)
- [app/users/[id]/page.tsx:1-129](file://app/users/[id]/page.tsx#L1-L129)
- [components/ui/Avatar.tsx:1-41](file://components/ui/Avatar.tsx#L1-L41)
- [components/users/ContactSellerButton.tsx:1-56](file://components/users/ContactSellerButton.tsx#L1-L56)
- [lib/services/user.service.ts:1-138](file://lib/services/user.service.ts#L1-L138)
- [lib/validation/user.schema.ts:1-45](file://lib/validation/user.schema.ts#L1-L45)
- [lib/services/media.service.ts:1-157](file://lib/services/media.service.ts#L1-L157)
- [app/api/upload/profile-picture/route.ts:1-25](file://app/api/upload/profile-picture/route.ts#L1-L25)
- [app/api/user/update/route.ts:1-25](file://app/api/user/update/route.ts#L1-L25)
- [app/api/users/[id]/route.ts:1-18](file://app/api/users/[id]/route.ts#L1-L18)
- [prisma/schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)
- [components/providers/AuthProvider.tsx:1-112](file://components/providers/AuthProvider.tsx#L1-L112)

## Architecture Overview
The profile system follows a Next.js App Router pattern with client components for interactive flows and server routes for secure operations. The authentication context provides current user state across the app.

```mermaid
sequenceDiagram
participant Client as "Profile Page<br/>app/profile/page.tsx"
participant API as "API Routes"
participant UserSvc as "User Service<br/>lib/services/user.service.ts"
participant MediaSvc as "Media Service<br/>lib/services/media.service.ts"
participant DB as "Database<br/>prisma/schema.prisma"
Client->>API : "PATCH /api/user/update"
API->>UserSvc : "updateUserProfile(userId, input)"
UserSvc->>DB : "Update user fields"
UserSvc-->>API : "Updated user"
API-->>Client : "{ user }"
Client->>Client : "setUser(updatedUser) (optimistic update)"
Client->>API : "POST /api/upload/profile-picture"
API->>MediaSvc : "uploadProfilePicture(file)"
MediaSvc->>DB : "Cloudinary storage"
MediaSvc-->>API : "{ url }"
API-->>Client : "{ url }"
```

**Diagram sources**
- [app/profile/page.tsx:1-461](file://app/profile/page.tsx#L1-L461)
- [app/profile/edit/page.tsx:1-300](file://app/profile/edit/page.tsx#L1-L300)
- [app/api/user/update/route.ts:1-25](file://app/api/user/update/route.ts#L1-L25)
- [app/api/upload/profile-picture/route.ts:1-25](file://app/api/upload/profile-picture/route.ts#L1-L25)
- [lib/services/user.service.ts:1-138](file://lib/services/user.service.ts#L1-L138)
- [lib/services/media.service.ts:1-157](file://lib/services/media.service.ts#L1-L157)
- [prisma/schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)

## Detailed Component Analysis

### Profile Page (Authenticated)
- Displays user summary: avatar, name, email, optional university, biography, and birth date.
- Shows active products grid and sold products history.
- Lists purchase reservations and received sales orders with cancel/release actions.
- Integrates with AuthProvider to guard access and refresh data after mutations.
- Handles account deletion with password confirmation and local storage cleanup.

```mermaid
flowchart TD
Start(["Load Profile"]) --> CheckAuth{"Authenticated?"}
CheckAuth --> |No| Redirect["Redirect to Login"]
CheckAuth --> |Yes| FetchData["Fetch Products + Orders"]
FetchData --> RenderSummary["Render Summary Card"]
RenderSummary --> RenderActive["Render Active Products"]
RenderActive --> RenderSold["Render Sold History"]
RenderSold --> RenderOrders["Render Purchases & Sales Orders"]
RenderOrders --> Actions{"User Action?"}
Actions --> |Cancel Reservation| CancelFlow["Confirm Modal -> DELETE order"]
Actions --> |Delete Account| DeleteFlow["Confirm Password -> POST delete-account"]
CancelFlow --> Refresh["Refresh Profile Data"]
DeleteFlow --> Logout["Clear Local Storage -> setUser(null) -> Redirect"]
Refresh --> End(["Done"])
Logout --> End
```

**Diagram sources**
- [app/profile/page.tsx:1-461](file://app/profile/page.tsx#L1-L461)

**Section sources**
- [app/profile/page.tsx:1-461](file://app/profile/page.tsx#L1-L461)

### Edit Profile Page
- Initializes form from current user data and formats birth date.
- Validates file type and size before previewing.
- Uploads image first, then updates profile fields via PATCH.
- On success, performs optimistic update using setUser and navigates back.

```mermaid
sequenceDiagram
participant Editor as "Edit Profile Page<br/>app/profile/edit/page.tsx"
participant Upload as "POST /api/upload/profile-picture"
participant Update as "PATCH /api/user/update"
participant UserSvc as "User Service"
participant MediaSvc as "Media Service"
Editor->>Editor : "Validate file type & size"
Editor->>Upload : "FormData(image)"
Upload->>MediaSvc : "uploadProfilePicture(file)"
MediaSvc-->>Upload : "{ url }"
Upload-->>Editor : "{ url }"
Editor->>Update : "JSON(name, bio, university, birthDate, profilePicture)"
Update->>UserSvc : "updateUserProfile(userId, input)"
UserSvc-->>Update : "{ user }"
Update-->>Editor : "{ user }"
Editor->>Editor : "setUser(user) (optimistic update)"
Editor->>Editor : "Navigate to /profile"
```

**Diagram sources**
- [app/profile/edit/page.tsx:1-300](file://app/profile/edit/page.tsx#L1-L300)
- [app/api/upload/profile-picture/route.ts:1-25](file://app/api/upload/profile-picture/route.ts#L1-L25)
- [app/api/user/update/route.ts:1-25](file://app/api/user/update/route.ts#L1-L25)
- [lib/services/media.service.ts:1-157](file://lib/services/media.service.ts#L1-L157)
- [lib/services/user.service.ts:1-138](file://lib/services/user.service.ts#L1-L138)

**Section sources**
- [app/profile/edit/page.tsx:1-300](file://app/profile/edit/page.tsx#L1-L300)
- [lib/validation/user.schema.ts:1-45](file://lib/validation/user.schema.ts#L1-L45)
- [lib/services/media.service.ts:1-157](file://lib/services/media.service.ts#L1-L157)

### Public Seller Profile Page
- Server-rendered metadata generation uses public profile data.
- Fetches public-safe profile and active products, computes active and sold counts.
- Displays seller info, university, bio, and active listings grid.
- Integrates ContactSellerButton to initiate chat or prompt login.

```mermaid
sequenceDiagram
participant Browser as "Browser"
participant Page as "Public Seller Page<br/>app/users/[id]/page.tsx"
participant API as "GET /api/users/[id]"
participant UserSvc as "User Service"
participant DB as "Database"
Browser->>Page : "Request /users/ : id"
Page->>API : "GET /api/users/[id]"
API->>UserSvc : "getPublicSellerProfile(sellerId)"
UserSvc->>DB : "Query user + products"
DB-->>UserSvc : "User + Products"
UserSvc-->>API : "PublicSellerProfile"
API-->>Page : "Profile JSON"
Page-->>Browser : "HTML with profile + listings"
```

**Diagram sources**
- [app/users/[id]/page.tsx:1-129](file://app/users/[id]/page.tsx#L1-L129)
- [app/api/users/[id]/route.ts:1-18](file://app/api/users/[id]/route.ts#L1-L18)
- [lib/services/user.service.ts:1-138](file://lib/services/user.service.ts#L1-L138)

**Section sources**
- [app/users/[id]/page.tsx:1-129](file://app/users/[id]/page.tsx#L1-L129)
- [app/api/users/[id]/route.ts:1-18](file://app/api/users/[id]/route.ts#L1-L18)
- [lib/services/user.service.ts:1-138](file://lib/services/user.service.ts#L1-L138)

### Avatar Component
- Renders uploaded image when available; otherwise displays initials fallback.
- Supports multiple sizes and accessible labels.

```mermaid
classDiagram
class Avatar {
+string name
+string src
+string size
+string className
+render() JSX
}
```

**Diagram sources**
- [components/ui/Avatar.tsx:1-41](file://components/ui/Avatar.tsx#L1-L41)

**Section sources**
- [components/ui/Avatar.tsx:1-41](file://components/ui/Avatar.tsx#L1-L41)

### Contact Seller Button
- Hides itself if the current user is the seller.
- If not logged in, redirects to login with redirect URL.
- Otherwise creates a chat session and navigates to chat.

```mermaid
flowchart TD
Click(["Click 'Send Message'"]) --> CheckAuth{"Logged In?"}
CheckAuth --> |No| Redirect["Redirect to Login with /users/:id"]
CheckAuth --> |Yes| CreateChat["POST /api/chat { otherUserId }"]
CreateChat --> Success{"Success?"}
Success --> |Yes| Navigate["Navigate to /chat?id=..."]
Success --> |No| ToastError["Show Error Toast"]
```

**Diagram sources**
- [components/users/ContactSellerButton.tsx:1-56](file://components/users/ContactSellerButton.tsx#L1-L56)

**Section sources**
- [components/users/ContactSellerButton.tsx:1-56](file://components/users/ContactSellerButton.tsx#L1-L56)

## Dependency Analysis
- Client pages depend on:
  - AuthProvider for user state and navigation guards.
  - API routes for updating profile and uploading images.
  - Shared UI components for consistent presentation.
- Server routes depend on:
  - Validation schemas for request body integrity.
  - User service for business logic and database interactions.
  - Media service for secure image processing and storage.
- Data model defines user fields including profile picture and acceptance timestamps.

```mermaid
graph LR
ProfilePage["Profile Page"] --> AuthProvider["AuthProvider"]
ProfilePage --> UpdateAPI["PATCH /api/user/update"]
ProfilePage --> UploadAPI["POST /api/upload/profile-picture"]
EditPage["Edit Profile Page"] --> UpdateAPI
EditPage --> UploadAPI
PublicPage["Public Seller Page"] --> PublicAPI["GET /api/users/[id]"]
PublicPage --> ContactBtn["ContactSellerButton"]
UpdateAPI --> UserSvc["User Service"]
UpdateAPI --> Validation["Validation Schema"]
UploadAPI --> MediaSvc["Media Service"]
PublicAPI --> UserSvc
UserSvc --> Prisma["Prisma Schema"]
MediaSvc --> Prisma
```

**Diagram sources**
- [app/profile/page.tsx:1-461](file://app/profile/page.tsx#L1-L461)
- [app/profile/edit/page.tsx:1-300](file://app/profile/edit/page.tsx#L1-L300)
- [app/users/[id]/page.tsx:1-129](file://app/users/[id]/page.tsx#L1-L129)
- [components/providers/AuthProvider.tsx:1-112](file://components/providers/AuthProvider.tsx#L1-L112)
- [app/api/user/update/route.ts:1-25](file://app/api/user/update/route.ts#L1-L25)
- [app/api/upload/profile-picture/route.ts:1-25](file://app/api/upload/profile-picture/route.ts#L1-L25)
- [app/api/users/[id]/route.ts:1-18](file://app/api/users/[id]/route.ts#L1-L18)
- [lib/services/user.service.ts:1-138](file://lib/services/user.service.ts#L1-L138)
- [lib/validation/user.schema.ts:1-45](file://lib/validation/user.schema.ts#L1-L45)
- [lib/services/media.service.ts:1-157](file://lib/services/media.service.ts#L1-L157)
- [prisma/schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)

**Section sources**
- [app/profile/page.tsx:1-461](file://app/profile/page.tsx#L1-L461)
- [app/profile/edit/page.tsx:1-300](file://app/profile/edit/page.tsx#L1-L300)
- [app/users/[id]/page.tsx:1-129](file://app/users/[id]/page.tsx#L1-L129)
- [components/providers/AuthProvider.tsx:1-112](file://components/providers/AuthProvider.tsx#L1-L112)
- [app/api/user/update/route.ts:1-25](file://app/api/user/update/route.ts#L1-L25)
- [app/api/upload/profile-picture/route.ts:1-25](file://app/api/upload/profile-picture/route.ts#L1-L25)
- [app/api/users/[id]/route.ts:1-18](file://app/api/users/[id]/route.ts#L1-L18)
- [lib/services/user.service.ts:1-138](file://lib/services/user.service.ts#L1-L138)
- [lib/validation/user.schema.ts:1-45](file://lib/validation/user.schema.ts#L1-L45)
- [lib/services/media.service.ts:1-157](file://lib/services/media.service.ts#L1-L157)
- [prisma/schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)

## Performance Considerations
- Parallel data loading: The profile page fetches products and orders concurrently to reduce total load time.
- Optimistic updates: After successful profile update, the client immediately sets the new user state to avoid unnecessary re-renders and provide instant feedback.
- Image upload pipeline: Media service validates magic bytes and MIME types, enforces size limits, and applies transformations to optimize delivery.
- Rate limiting: Profile picture uploads are rate-limited to prevent abuse.
- Selective queries: Public profile endpoint selects only necessary fields to minimize payload and protect privacy.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Invalid image format or size:
  - Ensure files are JPG, PNG, WEBP, or GIF and under 5 MB. The client validates these constraints before upload.
- Connection errors during upload or update:
  - Network failures are caught and surfaced via error states and toast notifications. Retry the operation after resolving connectivity issues.
- Birth date validation:
  - The server validates dates and enforces minimum age of 18 years. Correct the date format or ensure the user meets the age requirement.
- Unauthorized access:
  - Protected routes require authentication. If redirected to login, authenticate and retry.
- Public profile not found:
  - If the seller ID is invalid or the user does not exist, the server returns a not-found response. Verify the ID and permissions.

**Section sources**
- [app/profile/edit/page.tsx:1-300](file://app/profile/edit/page.tsx#L1-L300)
- [lib/validation/user.schema.ts:1-45](file://lib/validation/user.schema.ts#L1-L45)
- [lib/services/media.service.ts:1-157](file://lib/services/media.service.ts#L1-L157)
- [app/api/user/update/route.ts:1-25](file://app/api/user/update/route.ts#L1-L25)
- [app/api/upload/profile-picture/route.ts:1-25](file://app/api/upload/profile-picture/route.ts#L1-L25)
- [app/users/[id]/page.tsx:1-129](file://app/users/[id]/page.tsx#L1-L129)

## Conclusion
The Unimarket profile system provides a robust, secure, and user-friendly experience for managing personal profiles and viewing public seller information. It integrates client-side validation, real-time previews, optimistic updates, and server-side safeguards to ensure data integrity and privacy. The architecture cleanly separates concerns between UI, API routes, services, and data models, enabling extensibility for additional profile features and advanced user management capabilities.

[No sources needed since this section summarizes without analyzing specific files]