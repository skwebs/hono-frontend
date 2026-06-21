# Frontend Architecture

## Folder Structure

```txt
src/
  app/
    (auth)/
      login/
      register/
    (dashboard)/
      dashboard/
      documents/
      media/
      notes/
      profile/
      settings/
    error.tsx
    globals.css
    layout.tsx
    loading.tsx
    page.tsx
  components/
    layout/
    shared/
    ui/
  constants/
  features/
    auth/
    documents/
    media/
    notes/
  hooks/
  lib/
  providers/
  services/
    api-client.ts
    auth-service.ts
    documents-service.ts
    media-service.ts
    notes-service.ts
    schemas.ts
  stores/
  types/
    api.ts
```

## Installed Packages

Runtime dependencies:

```sh
npm install @tanstack/react-query @tanstack/react-query-devtools react-hook-form @hookform/resolvers zod zustand axios sonner lucide-react openapi-fetch class-variance-authority clsx tailwind-merge next-themes @radix-ui/react-slot
```

Development dependencies:

```sh
npm install -D openapi-typescript prettier
```

## Generated API Types

The OpenAPI document is the source of truth.

```sh
npm run typegen:api
```

This runs:

```sh
openapi-typescript https://api.isatish.in/openapi.json -o src/types/api.ts
```

Do not edit `src/types/api.ts` manually.

## API Client

`src/services/api-client.ts` creates the typed `openapi-fetch` client:

- Base URL comes from `NEXT_PUBLIC_API_BASE_URL`.
- `Authorization: Bearer <accessToken>` is attached automatically.
- `401` responses trigger refresh token rotation through `/api/auth/refresh`.
- The original request is retried after a successful refresh.
- If refresh fails, auth state is cleared and the browser is redirected to `/login`.

All feature API calls are isolated in `src/services/*-service.ts`. Components do not call `fetch` or `axios`.

## Authentication

Auth state is stored in `src/stores/auth-store.ts` with Zustand persistence:

- `accessToken`
- `refreshToken`
- `user`

Protected routes are wrapped by `src/components/shared/protected-route.tsx`.

OpenAPI gap: `POST /api/auth/login` does not declare a response body schema. The frontend calls the declared endpoint and validates the runtime response with Zod using the declared `User` and `AuthTokens` component shapes.

## Dashboard Layout

`src/components/layout/dashboard-layout.tsx` owns:

- Responsive sidebar
- Header
- Breadcrumb text
- User menu area
- Logout action
- Theme toggle

`src/app/(dashboard)/layout.tsx` composes route protection and dashboard chrome.

## Feature Architecture

Server state uses TanStack Query:

- `["notes"]`
- `["media"]`
- `["documents"]`

Zustand is limited to auth and UI state.

Forms use React Hook Form plus Zod:

- Login
- Register
- Note create/update form
- Media upload
- Document upload

OpenAPI gap: notes, media, and documents list endpoints do not declare pagination query parameters. Pagination and note search are client-side over the declared list responses.

Uploads use Axios inside service modules only because browser `fetch` does not expose upload progress. Upload endpoints and form fields still follow the OpenAPI spec.

## Deployment

1. Copy `.env.example` to `.env.local` if overriding the API host.
2. Keep `NEXT_PUBLIC_API_BASE_URL=https://api.isatish.in` for production.
3. Regenerate API types before release:

```sh
npm run typegen:api
```

4. Validate:

```sh
npm run lint
npx tsc --noEmit
npm run build
```

5. Deploy with any Next.js-compatible platform:

```sh
npm run build
npm run start
```
