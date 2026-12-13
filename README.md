# Small Shop Inventory Management System

A MERN-stack inventory system for a small shop. A React frontend connects to
an Express backend and a MongoDB database to manage products, stock,
categories, suppliers, purchases and sales.

## Features

- Admin login with JWT and bcrypt-hashed passwords
- Dashboard with total products, stock value, low-stock count, total sales,
  and recent sales and purchases
- Products: add, edit, delete, search by name/SKU, filter by category
- Categories and suppliers: add, edit and delete
- Purchases (stock-in) increase quantity automatically
- Sales (stock-out) decrease quantity automatically, and a sale is blocked
  when stock is not enough
- Low-stock report for products at or below their reorder level
- Demo seed data for a small shop

## Tech Stack

- **MongoDB** with Mongoose — database
- **Express.js** — backend API
- **React.js** with Vite — frontend
- **Node.js** — backend runtime
- **JWT** and **bcryptjs** — authentication

## How to Run

1. Install Node.js (LTS) and MongoDB, and make sure MongoDB is running
   locally (or use a MongoDB Atlas connection string).
2. Copy `backend/.env.example` to `backend/.env` and set your own
   `MONGO_URI` and a long random `JWT_SECRET`. Never commit a real `.env`.
3. Start the backend and seed the demo data:

   ```bash
   cd backend
   npm install
   npm run seed
   npm start
   ```

4. In a second terminal, start the frontend:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

5. Open http://localhost:5173 and log in with the demo admin account created
   by the seed script (`admin@shop.local` / `admin123` — demo only, change it
   before any real use). On Windows you can also double-click `run.bat`.

## Author

**Bilal Khaliq**
