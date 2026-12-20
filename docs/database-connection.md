
# Database Connection

The Micro Cafe backend uses MongoDB as its database and Mongoose to manage database connectivity.

## Database Configuration

The database connection is configured in:

`config/db.js`

## Connection Process

1. The backend reads the MongoDB connection URI from the `MONGODB_URI` environment variable.
2. Mongoose uses this URI to establish a database connection.
3. If the connection fails, an error is logged.
4. The server exits when the database connection cannot be established.

## Importance

A reliable database connection allows the backend to access and manage application data.
