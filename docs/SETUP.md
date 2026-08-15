# SETUP Guide - TravelEase Travel Booking Platform

Follow these steps to run the TravelEase project locally on your machine.

## Prerequisites
- **Node.js**: Version 18 or above
- **MongoDB**: Local MongoDB community server running on port `27017`

---

## Step 1: Clone and Set Up Environments

Create a `.env` file in the `backend/` directory:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/travelease
JWT_SECRET=supersecretjwtkey123456!@#
JWT_EXPIRE=30d

# Toggle to false to integrate real APIs (e.g. Amadeus/Booking etc.)
MOCK_MODE=true

# Payments (Razorpay Key Credentials)
# Input test credentials to test actual checkout popups.
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=

# AI (Google Gemini API Key)
# Create a free key at Google AI Studio: https://aistudio.google.com/
# If left blank, TravelEase will use rule-based NLP fallback for chat and planning.
AI_API_KEY=
```

---

## Step 2: Seed the Database

Run the database seed command to clear previous listings and populate the database with dynamic flights, hotels, and buses:

```bash
npm run seed --prefix backend
```

---

## Step 3: Run the Servers

Start the backend Express server:
```bash
npm run start --prefix backend
```

In another terminal, start the frontend Vite React server:
```bash
npm run dev --prefix frontend
```

Open your browser to `http://localhost:5173` to test the application!

---

## Step 4: Login Testing Credentials
- **Standard User account**:
  - Email: `user@travelease.com`
  - Password: `userpassword`
- **Admin account**:
  - Email: `admin@travelease.com`
  - Password: `adminpassword`
