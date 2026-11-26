# HouseFinder Technical Documentation

## 1. Project Overview

HouseFinder is a versioned REST API for an online house and lot listing system.
It supports account registration and authentication, user and listing
management, shared location records, buyer inquiries, and property image URLs.
The backend uses NestJS, TypeScript, TypeORM, and MySQL.

The supplied HouseFinder ERD is the source of truth for the five database
entities and their relationships. This project implements the backend API; it
does not include a web or mobile client.

## 2. System Analysis

### Users and responsibilities

- **Buyer:** register and log in, browse public properties and locations, and
  submit, view, or delete their own inquiries.
- **Agent/Owner:** manage their own property listings, add image URLs to those
  listings, and view/update/delete inquiries for their own listings.
- **Admin:** manage users and shared locations and manage all properties,
  inquiries, and property image URLs.

### Scope and constraints

The API persists the entities from the supplied ERD and uses foreign keys to
prevent deleting referenced records. Public registration always creates a
Buyer. The API accepts external HTTP(S) image URLs; file upload and image
storage are not implemented. Property and inquiry status columns remain
strings because the ERD does not prescribe an allowed-value list. New inquiries
start with the application status `New`.

## 3. System Architecture

The application follows the NestJS controller-service-repository pattern:

```text
HTTP request
  -> Controller (route, authentication, DTO validation)
  -> Service (business rules and authorization)
  -> TypeORM Repository
  -> MySQL
```

Feature modules are separated into `auth`, `users`, `locations`, `properties`,
`inquiries`, and `property-images`. Shared authentication code provides the
JWT strategy, guards, role metadata, and the current-user identity. TypeORM
schema synchronization is disabled; schema changes are applied through
migrations.

## 4. Database Design

The schema export is [housefinder-schema.sql](../database/housefinder-schema.sql).
The authoritative migration is
[InitialHouseFinderSchema](../src/database/migrations/1795672490607-InitialHouseFinderSchema.ts).

| Entity/table     | Primary key  | Important columns and relationships                                                                                                       |
| ---------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `User`           | `UserID`     | First/last name, unique email, password hash, phone, role, registration date. One user can own many properties and submit many inquiries. |
| `Location`       | `LocationID` | Province, city, barangay, street address, latitude, longitude. One location can be referenced by many properties.                         |
| `Property`       | `PropertyID` | Owner `UserID`, `LocationID`, title, description, type, price, bedrooms, bathrooms, lot area, status, date posted.                        |
| `Inquiry`        | `InquiryID`  | `PropertyID`, buyer `BuyerID`, message, inquiry date, status.                                                                             |
| `Property_Image` | `ImageID`    | `PropertyID`, image URL, date uploaded.                                                                                                   |

Relationships: `User 1—many Property`; `Location 1—many Property`;
`Property 1—many Inquiry`; `User 1—many Inquiry` as buyer; and
`Property 1—many Property_Image`. Foreign keys use `NO ACTION` for delete and
update, so referenced records are not silently cascade-deleted. `Province` is
a regular Location attribute; `LocationID` is the primary key.

## 5. REST API Design

All routes use the `/api/v1` prefix. `JWT` means the request requires
`Authorization: Bearer <accessToken>`.

| Method | Route                            | Access and purpose                                                |
| ------ | -------------------------------- | ----------------------------------------------------------------- |
| POST   | `/auth/register`                 | Public; create Buyer and return token                             |
| POST   | `/auth/login`                    | Public; validate credentials and return token                     |
| GET    | `/auth/me`                       | JWT; return token identity                                        |
| GET    | `/users/me`                      | JWT; read own profile                                             |
| PATCH  | `/users/me`                      | JWT; update own basic profile                                     |
| GET    | `/users`                         | Admin; list users                                                 |
| POST   | `/users`                         | Admin; create a user with a role                                  |
| GET    | `/users/:id`                     | JWT; own profile or Admin                                         |
| PATCH  | `/users/:id`                     | Admin; update user                                                |
| DELETE | `/users/:id`                     | Admin; delete user if no references exist                         |
| GET    | `/locations`                     | Public; list locations                                            |
| GET    | `/locations/:id`                 | Public; read location                                             |
| POST   | `/locations`                     | Agent/Admin; create location                                      |
| PATCH  | `/locations/:id`                 | Admin; update shared location                                     |
| DELETE | `/locations/:id`                 | Admin; delete if not referenced                                   |
| GET    | `/properties`                    | Public; list properties                                           |
| GET    | `/properties/:id`                | Public; read property                                             |
| POST   | `/properties`                    | Agent/Admin; create listing                                       |
| PATCH  | `/properties/:id`                | Owner Agent/Admin; update listing                                 |
| DELETE | `/properties/:id`                | Owner Agent/Admin; delete if not referenced                       |
| GET    | `/inquiries`                     | JWT; Buyer sees own, Agent sees listing inquiries, Admin sees all |
| GET    | `/inquiries/:id`                 | JWT; Buyer owner, listing Agent, or Admin                         |
| POST   | `/inquiries`                     | Buyer; submit inquiry for a property                              |
| PATCH  | `/inquiries/:id`                 | Listing Agent/Admin; update status                                |
| DELETE | `/inquiries/:id`                 | Buyer owner, listing Agent, or Admin                              |
| GET    | `/properties/:propertyId/images` | Public; list image URLs                                           |
| GET    | `/property-images/:id`           | Public; read an image URL                                         |
| POST   | `/properties/:propertyId/images` | Owner Agent/Admin; add image URL                                  |
| PATCH  | `/property-images/:id`           | Owner Agent/Admin; update image URL                               |
| DELETE | `/property-images/:id`           | Owner Agent/Admin; delete image                                   |

Successful creates return HTTP 201, successful reads/updates return HTTP 200,
and successful deletes return HTTP 204. Validation errors return HTTP 400;
missing authentication returns 401; role or ownership violations return 403;
missing records return 404; and FK conflicts return 409.

## 6. Authentication and Security

Passwords are hashed with bcrypt before persistence. Login compares the
submitted password with the stored hash. JWT access tokens are signed using
`JWT_SECRET` from `.env` and expire after one hour. Protected endpoints use a
Passport JWT strategy and authentication guard. A roles guard enforces
Admin/Agent/Buyer access, while services enforce record ownership.

DTO validation runs globally with transformation, whitelisting, and rejection
of unexpected fields. Database credentials and the JWT signing secret are
environment variables; `.env` is ignored by Git and `.env.example` contains
placeholders only. API responses omit password hashes. This implementation
does not include refresh tokens, password reset, rate limiting, or file upload.
A role change takes effect in the JWT after the user logs in again.

## 7. Backend Implementation

The feature modules are wired from `src/app.module.ts`. TypeORM entities map
the supplied ERD to MySQL tables, and
`src/database/migrations/1795672490607-InitialHouseFinderSchema.ts` creates
the initial schema. The migration is applied with `npm run migration:run`;
automatic `synchronize` is disabled.

Environment setup uses `.env.example` as a template. Set local MySQL
credentials and a locally generated JWT secret in an untracked `.env`, install
dependencies, apply migrations, then run `npm run start:dev`. Do not put
secrets in this document, Postman collection, or source control.

## 8. API Testing and Validation

Import [HouseFinder.postman_collection.json](../postman/HouseFinder.postman_collection.json)
in Postman. The collection's `baseUrl` defaults to
`http://localhost:3000/api/v1`. Register a Buyer or log in; the post-response
script saves the returned token to `accessToken`. For Agent/Admin routes, use a
local account assigned that role and log in again. Create a location before a
property, then create a property before an inquiry or image.

Verified during development:

- `npm run build` succeeds.
- Unit tests: 7 suites and 16 tests pass.
- End-to-end smoke tests: 1 suite and 1 test pass.
- Live MySQL checks verified public route responses, Buyer inquiry listing,
  JWT-required access, DTO rejection (400), role rejection (403), and missing
  record handling (404).
- No live test created database records. Successful module behavior is covered
  by focused service unit tests.

## 9. Conclusion

HouseFinder provides a modular backend aligned with the supplied five-entity
ERD, including JWT authentication, role and ownership checks, validated CRUD
routes, a MySQL migration, a schema export, and a Postman collection. The
remaining deployment step is to configure the user's local environment and
exercise the collection with real local accounts and data.

## 10. References

- NestJS documentation: <https://docs.nestjs.com/>
- TypeORM documentation: <https://typeorm.io/>
- MySQL 8.4 Reference Manual: <https://dev.mysql.com/doc/refman/8.4/en/>
- Passport JWT strategy: <https://www.passportjs.org/packages/passport-jwt/>
- JSON Web Token introduction: <https://jwt.io/introduction>
- Postman collection documentation: <https://learning.postman.com/docs/collections/collections-overview/>

## 11. Appendix

### Local startup commands

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm install
npm run migration:run
npm run start:dev
```

Edit `.env` with the local MySQL username/password and a randomly generated
JWT secret before starting. Never share or commit `.env`.
