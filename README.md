# VisionCart

VisionCart is an eyewear storefront with a React and TypeScript frontend, a Spring Boot 3 API, MySQL persistence, JWT authentication, and Razorpay payments.

## Project layout

- `frontend/` - React, TypeScript, Vite, and the production Nginx image.
- `backend/` - Java 21, Spring Boot, REST API, Flyway migrations, and the API image.
- `docker-compose.yml` - MySQL, API, and frontend deployment.

## Run the complete application

Requirements: Docker Engine with the Compose plugin.

1. Copy `.env.example` to `.env`.
2. Replace every placeholder. Set unique database and root passwords, a random `JWT_SECRET` with at least 32 bytes, and your Razorpay API keys. Choose a strong initial admin password.
3. Run `docker compose up --build -d`.
4. Open `http://localhost:3000`.

The initial admin account is created from `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` on first startup. After the first successful deployment, remove those two values from `.env` and restart the backend. Production does not create demo accounts. On a new database, VisionCart seeds its included sample catalog once; review or replace that sample inventory before taking real orders. Flyway creates the database schema automatically.

The database is only available on the private Compose network and its data persists in the `mysql_data` volume. The web port binds to `127.0.0.1` by default. For public hosting, keep that binding and put a TLS-enabled reverse proxy in front of it. Set `CORS_ALLOWED_ORIGINS` to the public storefront origin. Back up the MySQL volume or database regularly.

To stop the application, run `docker compose down`. Persistent database data is retained. `docker compose down -v` deletes that data.

## Local development

Requirements: Java 21, Maven 3.9+, Node.js 22+, and a MySQL 8 database.

The default Spring profile uses local development settings and seeds sample accounts and the 520-product catalog. The local defaults are database `visioncart`, user `visioncart`, and password `visioncart`. Connect to your local MySQL as an administrator and run this once to create or reset that development account:

```sql
CREATE DATABASE IF NOT EXISTS visioncart;
CREATE USER IF NOT EXISTS 'visioncart'@'localhost' IDENTIFIED BY 'visioncart';
ALTER USER 'visioncart'@'localhost' IDENTIFIED BY 'visioncart';
GRANT ALL PRIVILEGES ON visioncart.* TO 'visioncart'@'localhost';
FLUSH PRIVILEGES;
```

For example, open the MySQL client with `mysql -u root -p`, enter the administrator password, then run the SQL above. If you already use another database account, set `DB_USERNAME` and `DB_PASSWORD` to its credentials instead. Flyway applies the schema when the API starts. Run the API from `backend/` with `mvn spring-boot:run`. Start the frontend from `frontend/` with `npm ci` followed by `npm run dev`. Vite proxies API and image requests to `http://localhost:8080`.

Development-only accounts:

- Admin: `admin@visioncart.com` / `Admin@123`
- Customer: `customer@visioncart.com` / `Customer@123`

Use Razorpay test API keys for local payment testing. Never reuse these sample credentials in a deployed environment.

## Build

- Frontend: `cd frontend && npm ci && npm run build`
- Backend: `cd backend && mvn clean package`
- Containers: `docker compose build`
- Frontend tests: `cd frontend && npm test`

## Netlify frontend

The repository includes `netlify.toml` with the frontend build and publish settings. Link the repository to Netlify and set `VITE_API_BASE_URL` to the public HTTPS origin of the deployed Spring API (for example, `https://api.example.com`). Netlify generates same-origin `/api` and `/images` proxy rules at build time, then serves the React routes through the SPA fallback. The backend and MySQL still need a separate host; the root Docker Compose setup can run them together on a Docker host.

## Railway backend

`backend/railway.json` configures the Spring service Docker build, health check, and restart policy. In Railway, add a MySQL service, then connect the repository as a second service with root directory `/backend` and config file `/backend/railway.json`. Set these backend service variables (using Railway's variable reference picker for the MySQL values):

```text
SPRING_PROFILES_ACTIVE=prod
SERVER_PORT=8080
DB_URL=jdbc:mysql://${{MySQL.MYSQLHOST}}:${{MySQL.MYSQLPORT}}/${{MySQL.MYSQLDATABASE}}?useSSL=false&serverTimezone=UTC
DB_USERNAME=${{MySQL.MYSQLUSER}}
DB_PASSWORD=${{MySQL.MYSQLPASSWORD}}
JWT_SECRET=<random secret of at least 32 bytes>
RAZORPAY_KEY_ID=<your Razorpay key ID>
RAZORPAY_KEY_SECRET=<your Razorpay secret>
RAZORPAY_MOCK_MODE=false
INITIAL_ADMIN_EMAIL=<your admin email>
INITIAL_ADMIN_PASSWORD=<unique password, at least 12 characters>
SEED_DEMO_USERS=false
SEED_CATALOG=true
CORS_ALLOWED_ORIGINS=<your Netlify site origin>
```

Railway's MySQL service is private by default, so keep database traffic on its private network. After Railway assigns the API a public HTTPS domain, set that origin as Netlify's `VITE_API_BASE_URL`. Remove the initial admin variables after the first successful deployment.

## API

- Auth: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- Catalog: `GET /api/products`, `GET /api/products/{id}`, `GET /api/products/filters`, `GET /api/categories`
- Cart and wishlist: `/api/cart`, `/api/cart/items`, `/api/wishlist`
- Orders: `/api/orders/checkout`, `/api/orders/verify-payment`, `/api/orders/{id}/cancel`, `/api/orders`
- Admin (`ROLE_ADMIN`): `/api/admin/dashboard/stats`, `/api/admin/products`, `/api/admin/orders`
- Health: `/actuator/health` (only health endpoints are exposed)
- OpenAPI and Swagger UI are enabled for local development and disabled in production.

## Configuration

Production Compose requires database credentials, `JWT_SECRET`, Razorpay key ID and secret, and the initial admin credentials for first-time provisioning. Keep `.env` out of version control. Change `.env` values before the first deployment; changing MySQL initialization variables does not alter an existing database volume.
