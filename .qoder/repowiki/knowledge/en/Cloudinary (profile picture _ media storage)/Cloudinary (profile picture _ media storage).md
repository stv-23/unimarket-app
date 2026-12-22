---
kind: external_dependency
name: Cloudinary (profile picture / media storage)
slug: cloudinary
category: external_dependency
category_hints:
    - vendor_identity
scope:
    - '**'
---

### Identity + role
- Object/media storage used to upload and serve profile pictures. Credentials are `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.

### Integration shape
- `POST /api/upload/profile-picture` validates MIME + magic bytes + max 5 MB, then uploads to Cloudinary and persists only the returned URL on the user record.
- Profile update endpoint accepts only Cloudinary URLs for `profilePicture`.

### Stable notes
- No direct SDK call site is visible here beyond the route; confirm exact upload method/params against official Cloudinary docs.