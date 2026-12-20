
# Environment Variables

The Micro Cafe backend uses environment variables to manage configuration settings and sensitive information.

## Configuration Variables

| Variable | Purpose |
|---|---|
| PORT | Defines the server port. |
| NODE_ENV | Specifies the application environment. |
| MONGODB_URI | Stores the MongoDB connection URI. |
| JWT_SECRET | Used for JWT token verification. |
| CLIENT_URL | Defines the frontend application URL. |
| CLOUDINARY_CLOUD_NAME | Identifies the Cloudinary cloud. |
| CLOUDINARY_API_KEY | Stores the Cloudinary API key. |
| CLOUDINARY_API_SECRET | Stores the Cloudinary API secret. |
| ADMIN_EMAIL | Defines the admin email configuration. |
| ADMIN_PASSWORD | Defines the admin password configuration. |

## Security

Sensitive values should be stored in the local `.env` file and should not be committed to the public repository.

The `.env.example` file provides a reference for the required configuration variables.
