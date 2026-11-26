# HouseFinder API

Backend API for the HouseFinder online house and lot listing system. The project
uses NestJS, TypeScript, TypeORM, and MySQL.

See [Technical Documentation](docs/Technical-Documentation.md) for the system
analysis, database and API design, security, and testing notes. Import
[HouseFinder.postman_collection.json](postman/HouseFinder.postman_collection.json)
into Postman to exercise the API. The schema-only SQL export is available at
[database/housefinder-schema.sql](database/housefinder-schema.sql).

## Database design

The supplied HouseFinder ERD is the source of truth. It defines these entities:

- `User`: user profile, unique email, password hash, role, and registration date.
- `Location`: address, latitude, and longitude. `LocationID` is the
  primary key; `Province` is a regular column.
- `Property`: listing owned by a user and associated with one location.
- `Inquiry`: buyer-to-property inquiry.
- `Property_Image`: image URL associated with a property.

Entity fields map to the ERD's column names, and the entity relations create the
ERD's foreign keys. Unspecified VARCHAR lengths and DECIMAL precision/scale are
implementation-level MySQL choices in the entity decorators. Role and status
columns remain VARCHAR fields because the ERD does not define allowed values.

## Authentication

- `POST /api/v1/auth/register` creates a Buyer account and stores a bcrypt hash.
- `POST /api/v1/auth/login` returns a signed JWT after verifying credentials.
- `GET /api/v1/auth/me` requires `Authorization: Bearer <token>`.

The supported roles are `Admin`, `Agent/Owner`, and `Buyer`. Public
registration always assigns `Buyer`; elevated roles must be assigned through
authorized administration, not supplied during registration. Access tokens
expire after one hour.

## User management

- `GET /api/v1/users/me` and `PATCH /api/v1/users/me` let an authenticated user
  view or update their own basic profile.
- `GET /api/v1/users/:id` is limited to the user themself or an Admin.
- `GET /api/v1/users`, `POST /api/v1/users`, `PATCH /api/v1/users/:id`, and
  `DELETE /api/v1/users/:id` are Admin-only.
- Deletion is rejected when properties or inquiries still reference the user.

To bootstrap the first local Admin, register a normal account, then use an
authorized local MySQL session to update only that account's role:

```sql
UPDATE `User` SET `UserRole` = 'Admin' WHERE `Email` = 'your-email@example.com';
```

Sign in again after changing the role so the JWT contains the new role.

## Locations and properties

- `GET /api/v1/locations` and `GET /api/v1/locations/:id` are public.
- `POST /api/v1/locations` is limited to Agents and Admins; update and delete
  are Admin-only because a location may be shared by multiple listings.
- `GET /api/v1/properties` and `GET /api/v1/properties/:id` are public.
- Agents and Admins can create listings. An Agent can update or delete only
  their own listings; Admins can manage any listing.
- A property response includes a safe owner summary and its location. It does
  not expose owner email, phone number, or password hash.
- Deleting a location or property that is referenced by other records returns
  HTTP 409 instead of cascading deletion.

## Inquiries and property images

- Buyers submit an inquiry with `POST /api/v1/inquiries`; the server sets the
  buyer from the JWT and initializes `InquiryStatus` to `New`.
- `GET /api/v1/inquiries` returns only the signed-in Buyer's inquiries, the
  signed-in Agent's listing inquiries, or all inquiries for an Admin.
- Only the listing Agent or an Admin can update inquiry status. A Buyer can
  read or delete only their own inquiry; listing Agents and Admins can manage
  inquiries for their listings (Admins can manage all).
- `GET /api/v1/properties/:propertyId/images` and
  `GET /api/v1/property-images/:id` are public. Image values are HTTP(S) URLs,
  matching the ERD's `ImageURL` field; this API does not upload files.
- Agents can add, update, and delete images only for their own listings.
  Admins can manage images for any listing.

## Local database configuration

1. Create a local MySQL database named `housefinder` and a database account for
   the application.
2. Copy `.env.example` to `.env`.
3. Set `DB_USERNAME` and `DB_PASSWORD` in `.env` to the local account values.
   Never commit `.env`.
4. Generate a JWT secret locally with
   `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`
   and set the result as `JWT_SECRET` in `.env`. Never share or commit it.
5. Install dependencies with `npm install`.
6. Create the ERD tables with `npm run migration:run`.
7. Start the development server with `npm run start:dev`.

TypeORM schema synchronization is disabled to prevent unintended schema
changes. After changing entities, generate a migration with
`npm run migration:generate -- src/database/migrations/DescriptiveChange -d src/database/data-source.ts`.
Apply pending migrations with `npm run migration:run`. The migration files
define the database schema and can be reviewed or exported as SQL.

## Development

- Build: `npm run build`
- Unit tests: `npm test -- --runInBand`
- End-to-end tests: `npm run test:e2e -- --runInBand`
