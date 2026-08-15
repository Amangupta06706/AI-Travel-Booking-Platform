# TravelEase Backend API Documentation

All API requests should connect to the base URL: `http://localhost:5000/api`.
Authentication tokens must be supplied in headers: `Authorization: Bearer <JWT_TOKEN>`.

---

## 1. Authentication Routes (`/api/auth`)

### Register User
* **URL**: `/register`
* **Method**: `POST`
* **Body**:
  ```json
  { "name": "John Doe", "email": "john@example.com", "password": "password123" }
  ```
* **Response**: Returns token and user metadata.

### Login User
* **URL**: `/login`
* **Method**: `POST`
* **Body**:
  ```json
  { "email": "john@example.com", "password": "password123" }
  ```
* **Response**: Returns token and role.

### Get Profile
* **URL**: `/me`
* **Method**: `GET`
* **Headers**: `Authorization: Bearer <token>`
* **Response**: Returns current user details.

---

## 2. Travel Search Routes (`/api/flights`, `/api/hotels`, `/api/buses`)

### Search Flights
* **URL**: `/flights/search`
* **Method**: `GET`
* **Query Params**: `from`, `to`, `departureDate`, `classType`, `passengers`, `sortBy` (price_low/price_high/duration), `airline`, `stops`, `departureTimeRange`.

### Search Hotels
* **URL**: `/hotels/search`
* **Method**: `GET`
* **Query Params**: `location`, `rating`, `minPrice`, `maxPrice`, `amenities` (comma separated list), `sortBy`.

### Search Buses
* **URL**: `/buses/search`
* **Method**: `GET`
* **Query Params**: `from`, `to`, `departureDate`, `passengers`, `sortBy`, `operator`, `acType` (ac/nonac), `seatingType` (sleeper/seater).

---

## 3. Booking Routes (`/api/bookings`)

### Create Booking
* **URL**: `/`
* **Method**: `POST`
* **Headers**: `Authorization: Bearer <token>`
* **Body**: Specifies `bookingType` (FLIGHT/HOTEL/BUS), details, and `totalAmount`.
* **Response**: Returns booking document in `PENDING` state.

### Get User Bookings
* **URL**: `/`
* **Method**: `GET`
* **Headers**: `Authorization: Bearer <token>`
* **Response**: Returns list of all bookings for the logged-in user.

### Cancel Booking
* **URL**: `/:id/cancel`
* **Method**: `POST`
* **Headers**: `Authorization: Bearer <token>`
* **Response**: Cancels booking, releases seats/rooms, and initiates a Refund.

### Download PDF Ticket
* **URL**: `/:id/ticket`
* **Method**: `GET`
* **Headers**: `Authorization: Bearer <token>` (or passed in query string `?Authorization=Bearer <token>`)
* **Response**: Returns a downloadable PDF document with a generated verification QR code.

---

## 4. Payment Routes (`/api/payments`)

### Create Razorpay Order
* **URL**: `/create-order`
* **Method**: `POST`
* **Body**: `{ "amount": 4500, "bookingId": "65ab..." }`
* **Response**: Returns Razorpay Order JSON (or mock order structure).

### Verify Payment
* **URL**: `/verify`
* **Method**: `POST`
* **Body**:
  ```json
  {
    "razorpay_order_id": "order_...",
    "razorpay_payment_id": "pay_...",
    "razorpay_signature": "...",
    "bookingId": "65ab..."
  }
  ```
* **Response**: Crytographically validates payment, updates booking to `CONFIRMED`, and issues in-app notification.

---

## 5. AI Assistant Routes (`/api/ai`)

### AI Assistant Chat
* **URL**: `/chat`
* **Method**: `POST`
* **Body**: `{ "message": "Delhi to Mumbai flight tomorrow", "history": [...] }`
* **Response**: Returns text answer and action parameters (e.g. `action: "SEARCH_FLIGHTS"`).

### AI Trip Planner Itinerary
* **URL**: `/trip-plan`
* **Method**: `POST`
* **Body**: `{ "destination": "Goa", "days": 3, "budget": 15000 }`
* **Response**: Returns day-by-day sightseeing activities, recommended transits, and accommodation tips.
