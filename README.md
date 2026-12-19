# EcoBite — Surplus Food Marketplace

A full-stack surplus food marketplace connecting local restaurants, bakeries, and cafés with customers to rescue fresh unsold meals at discounted prices. Built with the MERN stack, Socket.io real-time updates, QR/OTP pickup verification, automated dynamic pricing, and role-based dashboards for **Customers**, **Restaurants**, and **Admins**.

![EcoBite Landing Page](screenshots/landing.png)

---

## Features

### Customer
- **Browse & Filter Deals**: Search surplus food listings by keyword, cuisine, maximum price, dietary type (`Veg`, `Non-Veg`, `Vegan`), allergen tags (`Gluten-Free`, `Dairy-Free`, `Nut-Free`, `Halal`), and **Surprise Bags**.
- **Live Expiry Countdowns**: Real-time countdown timers showing remaining time before pickup windows close.
- **Instant Reservations**: Reserve items with stock validation and simulated card checkout.
- **QR Pickup Pass & OTP Token**: Each reservation generates a 6-digit collection OTP and a scannable QR code (with full-screen modal).
- **PDF Receipts**: Download A5 print-ready receipts with transaction details, OTP, and embedded QR code (`jspdf` + `qrcode`).
- **Order History & Reviews**: Cancel active reservations, view collected orders, and rate restaurants (1–5 stars with comments).
- **Account Management**: Update display name, phone number, and password.

### Restaurant
- **Business Hub Analytics**: Track total revenue, available stock, meals rescued, average rating, and active bookings queue.
- **Surplus Listing Management**: Create, edit, and delete listings with image uploads (`multer`), original/discounted pricing, pickup windows, dietary/allergen tags, and Surprise Bag mode.
- **Real-Time Order Alerts**: Receive live Socket.io notifications in the restaurant dashboard and reservations queue when customers place bookings.
- **QR Scanner & OTP Verification**: Verify pickups by scanning customer QR codes (`html5-qrcode`) or entering the 6-digit collection OTP/QR payload manually.
- **Business Profile**: Configure restaurant name, street address, cuisine category, description, and display image.

### Admin
- **System Overview**: Monitor total saved sales, meals rescued, customer count, verified/pending stores, and the full user registry.
- **Restaurant Verification Audit**: Review pending restaurant profiles and approve or decline applications.
- **Platform Postings Monitor**: View all active, sold-out, and expired listings across the marketplace and run expired-listing cleanup sweeps.

### Backend Automation
- **Auto-Expiry Job (`node-cron`)**: Runs every minute to mark listings past their pickup expiry as `sold-out` and emit `listings_updated`.
- **Dynamic Price Drop Job (`node-cron`)**: Automatically discounts listings by an extra 20% (minimum `$0.99`) within the final 30 minutes before expiry and emits `price_drop`.
- **In-Memory MongoDB Fallback**: If `MONGO_URI` points to a local address (`localhost` or `127.0.0.1`) that isn't running, the backend automatically starts `mongodb-memory-server` for quick local testing.

---

## Screenshots

### Landing & Authentication

| Landing Page | Sign In / Create Account |
| :---: | :---: |
| ![Landing Page](screenshots/landing.png) | ![Auth Page](screenshots/auth.png) |

### Customer Flow

| Browse Surplus Listings | My Reservations & History | Full-Screen QR Pickup Pass |
| :---: | :---: | :---: |
| ![Customer Dashboard](screenshots/customer-dashboard.png) | ![Customer Orders](screenshots/customer-orders.png) | ![Customer QR Pass](screenshots/customer-qr-pass.png) |

### Restaurant Portal

| Business Hub & Inventory | Customer Reservations & Verification |
| :---: | :---: |
| ![Restaurant Dashboard](screenshots/restaurant-dashboard.png) | ![Restaurant Reservations](screenshots/restaurant-reservations.png) |

### Admin Panel

| System Dashboard & User Registry | Restaurant Profile Audit |
| :---: | :---: |
| ![Admin Dashboard](screenshots/admin-dashboard.png) | ![Admin Verifications](screenshots/admin-verifications.png) |

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 8, React Router 7, Axios, Socket.io Client, Lucide React, `qrcode.react`, `qrcode`, `html5-qrcode`, `jspdf` |
| **Backend** | Node.js (>= 18), Express 4, MongoDB, Mongoose 8, Socket.io 4, JWT, `bcryptjs`, `multer`, `node-cron`, `mongodb-memory-server` |

---

## Project Structure

```text
surplus-food/
├── backend/
│   ├── config/          # DB connection (+ in-memory fallback), cron jobs, OTP console logger, seed script
│   ├── controllers/     # auth, customer, restaurant, admin request handlers
│   ├── middleware/      # JWT/role auth guard & multer upload config
│   ├── models/          # User, RestaurantProfile, FoodItem, Order, Review schemas
│   ├── routes/          # /api/auth, /api/customer, /api/restaurant, /api/admin
│   ├── tests/           # Standalone DB seed script (verifyDb.js)
│   ├── uploads/         # Uploaded food & restaurant images served at /uploads
│   ├── utils/           # Validation helpers
│   └── server.js        # Express + Socket.io entry point
├── frontend/
│   ├── public/          # Static icons
│   ├── src/
│   │   ├── components/  # Navbar, ProtectedRoute, modals, ExpiryTimer, FoodTags, AlertBanner
│   │   ├── context/     # AuthContext (session & localStorage state)
│   │   ├── pages/       # Landing, Auth, customer/, restaurant/, admin/ views
│   │   ├── services/    # Axios API instance with JWT interceptor
│   │   └── utils/       # PDF receipt generator & client validators
│   └── vite.config.js
├── screenshots/         # Working application screenshots referenced in this README
└── README.md
```

---

## Getting Started

### Prerequisites
- **Node.js** `>= 18.0.0`
- **MongoDB** (optional for local testing — if a local `MONGO_URI` is unreachable, the server automatically falls back to `mongodb-memory-server`)

### 1. Clone the repository

```bash
git clone https://github.com/Athul3588krishna/surplus-food.git
cd surplus-food
```

### 2. Configure environment variables

Create `backend/.env`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/surplus-food
JWT_SECRET=replace_with_a_strong_secret
```

*(Optional)* Create `frontend/.env` if your backend runs on a different URL:

```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Install dependencies & run

**Backend** (from `backend/`):

```bash
cd backend
npm install
npm run dev
```

The API and Socket.io server start on `http://localhost:5000`.

**Frontend** (in a second terminal, from `frontend/`):

```bash
cd frontend
npm install
npm run dev
```

Open the Vite dev server URL shown in the terminal (default `http://localhost:5173`).

> **Note on OTP Codes**: Registration OTPs and reservation collection OTPs are currently printed directly in the **backend terminal console** (`backend/config/mailer.js`).

> **Note on Startup Seeding**: On server startup, `backend/config/seed.js` clears the `Order`, `FoodItem`, and `Review` collections and seeds starter accounts if the `User` collection is empty. Use a dedicated local or test database rather than a production database.

---

## Seeded Demo Accounts

When running against an empty database, `backend/config/seed.js` creates these accounts automatically:

| Role | Email | Password | Notes |
| --- | --- | --- | --- |
| **Admin** | `admin@surplus.com` | `admin123` | Full platform access (shortcut route: `/auth#admin`) |
| **Customer** | `customer@surplus.com` | `customer123` | Pre-verified customer (`John Doe`) |
| **Restaurant (Verified)** | `restaurant@surplus.com` | `restaurant123` | `The Green Bakery` — seeded with an active Surprise Bag |
| **Restaurant (Pending)** | `unverified@surplus.com` | `restaurant123` | `Neon Coffee & Cafe` — appears in Admin Profile Audit |

---

## API Endpoints

### Auth (`/api/auth`)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/register` | Public | Register a customer or restaurant account & log OTP |
| `POST` | `/verify-otp` | Public | Verify registration OTP and sign in |
| `POST` | `/login` | Public | Sign in and receive a JWT |
| `GET` | `/profile` | Authenticated | Fetch current user profile |
| `PUT` | `/profile` | Authenticated | Update user/restaurant profile (supports image upload) |

### Customer (`/api/customer`)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/restaurants` | Customer | List verified restaurants |
| `GET` | `/listings` | Customer | Browse & filter available surplus listings |
| `POST` | `/reservations` | Customer | Reserve a surplus food item |
| `PUT` | `/reservations/:id/cancel` | Customer | Cancel an active reservation |
| `GET` | `/orders` | Customer | Fetch customer reservation history |
| `POST` | `/rate` | Customer | Rate & review a collected order |

### Restaurant (`/api/restaurant`)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/listings` | Restaurant | Fetch the restaurant's listings |
| `POST` | `/listings` | Restaurant | Create a new surplus listing (supports image upload) |
| `PUT` | `/listings/:id` | Restaurant | Update an existing listing (supports image upload) |
| `DELETE` | `/listings/:id` | Restaurant | Delete a listing |
| `GET` | `/reservations` | Restaurant | List customer reservations for the restaurant |
| `PUT` | `/reservations/:id` | Restaurant | Update reservation status |
| `POST` | `/reservations/:id/verify` | Restaurant | Verify pickup with 6-digit OTP token |
| `POST` | `/reservations/scan-qr` | Restaurant | Verify pickup via scanned QR payload |
| `GET` | `/analytics` | Restaurant | Fetch restaurant analytics metrics |

### Admin (`/api/admin`)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/pending-restaurants` | Admin | List restaurants awaiting verification |
| `PUT` | `/verify-restaurant/:id` | Admin | Approve or reject a restaurant profile |
| `GET` | `/users` | Admin | List all registered users |
| `GET` | `/listings` | Admin | List all platform food postings |
| `DELETE` | `/listings/expired` | Admin | Remove all expired listings |
| `GET` | `/analytics` | Admin | Fetch system-wide analytics metrics |

---

## Available Scripts

| Location | Command | Description |
| --- | --- | --- |
| `backend/` | `npm start` | Start production server (`node server.js`) |
| `backend/` | `npm run dev` | Start development server with `nodemon` |
| `frontend/` | `npm run dev` | Start Vite development server |
| `frontend/` | `npm run build` | Build production bundle to `frontend/dist` |
| `frontend/` | `npm run preview` | Preview the production build locally |
| `frontend/` | `npm run lint` | Run `oxlint` |
