# Micro Cafe Backend

Backend server for the Micro Cafe – Sugar, Spice & Everything Nice application.

## Technologies
- Node.js
- Express.js
- MongoDB with Mongoose
- JWT authentication

## Project Structure
- config: Database configuration
- middleware: Authentication middleware
- models: Database models
- routes: API route handlers
- server.js: Main server entry point
- seed.js: Database seed data

## Installation

1. Install Node.js and npm.
2. Navigate to the server directory.
3. Install the project dependencies:

   ```bash
   npm install

<badge color="success">Commit 2 of 6</badge>

Next we'll document the actual environment variables from `.env.example`.
4. Create a .env file using .env.example as a reference.
5. Add the required environment variable values to .env.

## Environment Variables

The following variables are defined in .env.example:

- `PORT`
- `NODE_ENV`
- `MONGODB_URI`
- `JWT_SECRET`
- `CLIENT_URL`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`

## API Route Organization

The backend registers the following route modules:

| Route Prefix | Route Module |
|---|---|
| /api/auth | authRoutes.js |
| /api | publicRoutes.js |
| /api | orderRoutes.js |
| /api | receiptRoutes.js |
| /api/admin | adminCatalogRoutes.js |
| /api/admin | adminBatchRoutes.js |

These route modules are registered in server.js.

## Database Connection

The backend uses Mongoose to connect to MongoDB.

The database connection is configured in `config/db.js`.

The connection URI is read from the `MONGODB_URI` environment variable.

If the database connection fails, the server logs an error and exits.

## Authentication

The backend includes an admin authentication middleware.

The middleware:
- Reads the authentication token from the request cookie.
- Verifies the token using the JWT secret.
- Attaches the decoded token information to the request.
- Returns an unauthorized response if the token is missing, invalid, or expired.

The middleware is located in `middleware/auth.js`.
