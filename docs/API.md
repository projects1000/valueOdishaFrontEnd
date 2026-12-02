# Value Odisha – API contract

The Angular app talks only to the Spring Boot API configured in `src/environments/environment*.ts` (`apiUrl`).
There is **no fake backend** in this repository. Every endpoint below must be implemented by the backend; until it is,
the matching screens show a clear error state ("Try again").

Conventions

- JSON over HTTPS. IDs are **strings** (serialise numeric IDs as strings).
- Paged endpoints use Spring Data `Page` JSON: `{ content, totalElements, totalPages, number, size }`, with query
  params `page` (0-based), `size`, `sort=field,dir`.
- Admin endpoints require `Authorization: Bearer <JWT>`; the backend **must authorise every request** (roles `ADMIN`,
  `STAFF`; `settings` is `ADMIN` only). Route guards in Angular are UX only.
- `401` on `/admin/**` signs the user out and redirects to `/admin/login?reason=expired`.
- Error body: `{ "message": "Human readable text", "fieldErrors": { "field": "message" } }` (both optional).
- Public endpoints must return **only `PUBLISHED`** properties. Drafts/archived must never be exposed.
- Never return customer contact details from public endpoints.

## Auth

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/auth/login` | Body `{username,password}` → `{accessToken, expiresAt?, user:{id,name,username,roles[]}}`. The JWT must carry an `exp` claim (or return `expiresAt` in epoch ms). Roles may be `ROLE_ADMIN` / `ADMIN`. |

## Public

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/public/properties` | Params: `q` (location/keyword), `category`, `subtype`, `minPrice`, `maxPrice`, `minArea`, `maxArea`, `areaUnit` (area filters are converted server-side), `featured`, paging/sort (`publishedAt`, `price`, `area`, `featured`). Returns `Page<PropertySummary>`. |
| GET | `/public/properties/{id}` | `Property` (full detail incl. `images`, `amenities`, `documentationStatus`, `mapUrl`, category block `plot`/`apartment`/`duplex`/`farmhouse`). 404 if not published. |
| GET | `/public/properties/{id}/similar` | `PropertySummary[]`. |
| POST | `/public/enquiries` | `{name, mobile, propertyId?, preferredCategory?, requirements?, whatsappConsent}`. Backend validates the mobile number and de-duplicates by mobile. |
| GET | `/public/site-config` | `{phone?, whatsappNumber?, email?, address?}` used for Call/WhatsApp buttons. |

`PropertySummary`: `id, title, category, subtype, state, district, city, locality, price, area, areaUnit, pricePerSqFt,
negotiable, featured, documentationStatus (VERIFIED|PENDING|NOT_VERIFIED), publishStatus, coverImageUrl, publishedAt`.
`documentationStatus` must come from admin-entered data only.

## Admin – properties and media

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/admin/properties` | Filters `q` (ID/title/location), `category`, `status`; paged. |
| POST | `/admin/properties` | Create (as DRAFT). Backend generates the unique `id`. Body = `PropertyRequest` (see `core/models/property.model.ts`). |
| GET / PUT | `/admin/properties/{id}` | Read / update. Images are `{id,cover,sortOrder}[]` referencing uploaded media. |
| POST | `/admin/properties/{id}/publish` | Validates required fields, sets PUBLISHED. |
| POST | `/admin/properties/{id}/archive` | Sets ARCHIVED. |
| POST | `/admin/media/upload` | `multipart/form-data`: `file`, `kind` (`IMAGE|BROCHURE|FLOOR_PLAN|DOCUMENT`), `propertyId?` → `MediaAsset {id,kind,url,fileName,...}`. Validate type/size (client limits: 10 MB; JPEG/PNG/WebP, PDF for documents). |
| GET | `/admin/media` | Filters `propertyId`, `kind`; paged. |
| DELETE | `/admin/media/{id}` | |
| GET/POST/PUT/DELETE | `/admin/builders`, `/admin/locations` | Paged list (`q`) + CRUD. Builder `{name,phone,email,notes}`; Location `{state,district,city,locality}`. |

## Admin – CRM

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/admin/customers` | Filters `q`, `category`, `status`, `priority`, `leadSource`, `assignedToId`, `district`; paged/sortable. |
| GET | `/admin/customers/lookup?mobile=` | Existing customer for that mobile or 404 (used to warn about duplicates). |
| POST / PUT | `/admin/customers[/{id}]` | `CustomerRequest`; optional embedded `requirement`. Backend **enforces unique mobile** and records the consent timestamp when `whatsappConsent` changes. |
| GET | `/admin/customers/{id}` | `Customer`. |
| GET / POST | `/admin/customers/{id}/requirements` | A customer can hold many requirements. |
| PUT | `/admin/requirements/{id}` | Update a requirement (`active` may be toggled). |
| GET | `/admin/requirements` | Filters `q`, `category`, `purpose`, `active`; paged. |
| GET | `/admin/users/representatives` | `[{id,name}]` for assignment. |
| GET | `/admin/enquiries` | Filters `status`, `q`. |
| PATCH | `/admin/enquiries/{id}/status` | `{status}`. |
| POST | `/admin/enquiries/{id}/convert` | Creates or links a customer (no duplicates by mobile). |
| GET/POST/PUT | `/admin/site-visits[/{id}]` | Filters `status`, `from`, `to`, `assignedToId`, `upcoming`. Request fields in `SiteVisitRequest`. |
| PATCH | `/admin/site-visits/{id}/status` | `{status}`. |
| GET | `/admin/customers/{id}/site-visits` | Array. |
| GET / POST | `/admin/follow-ups` | `view` = `PENDING|DUE_TODAY|OVERDUE|UPCOMING|ALL`. |
| GET | `/admin/customers/{id}/follow-ups` | History array. |
| GET | `/admin/dashboard/summary` | See `DashboardSummary`. |

"Visited but undecided" and "converted" views use `GET /admin/customers?status=VISITED_UNDECIDED|CONVERTED`.

## Admin – matching, WhatsApp, settings, reports

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/admin/matching/customers/{customerId}?requirementId=` | `MatchResult[]`: `{property, score 0-100, flags[], matchedCriteria[], mismatches[]}`. Must **include** near-misses (over budget, other location) with flags and explanations. |
| GET | `/admin/matching/properties/{propertyId}/customers` | `CustomerMatch[]` including opt-in state, `eligible`, `ineligibleReason`, existing `notificationStatus` (duplicate guard). |
| POST | `/admin/whatsapp/share` | `{customerId, propertyIds[]}` → `NotificationLog[]`. Backend sends via WhatsApp Business Platform, rejects customers without consent. |
| POST | `/admin/whatsapp/notifications/dispatch` | `{propertyId, customerIds[]}` (manual approval mode). Idempotent per property/customer event. |
| POST | `/admin/whatsapp/notifications/approve` / `cancel` | `{ids[]}` for `PENDING_APPROVAL` items. |
| POST | `/admin/whatsapp/notifications/{id}/retry` | Retry a `FAILED` notification. |
| GET | `/admin/whatsapp/notifications` | Filters `status`, `propertyId`, `customerId`; statuses `PENDING_APPROVAL, PENDING, SENT, DELIVERED, READ, FAILED, CANCELLED`; includes `errorCode`/`errorMessage`. |
| GET / PUT | `/admin/settings` | `{notificationMode: AUTOMATIC|MANUAL, minMatchScore, contact:{phone,whatsappNumber,email,address}}`. `ADMIN` only. In `AUTOMATIC` mode the backend queues notifications itself when a property is published. |
| GET | `/admin/reports/{type}` | Returns an `.xlsx` (`Content-Disposition` filename honoured). Types: `plot-customers`, `apartment-customers`, `duplex-customers`, `upcoming-site-visits`, `follow-ups`, `property-enquiries`. Filters: `location`, `minBudget`, `maxBudget`, `visitFrom`, `visitTo`, `category`, `leadStatus`, `assignedToId`. |

WhatsApp rules (backend responsibility): official WhatsApp Business Platform only; access tokens stay on the server;
use approved templates; send promotional messages only with recorded opt-in; honour opt-out.
