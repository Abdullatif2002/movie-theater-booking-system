# CINEMAX – Movie Theater Booking System

A full-stack web-based movie theater booking platform designed to provide customers with a seamless movie ticket reservation experience while offering administrators and staff tools to manage cinema operations.

CINEMAX allows customers to explore movies, view showtimes, select seats, make bookings, and complete payments. It also provides dedicated dashboards for administrators and staff to manage cinema halls, screening rooms, bookings, users, and other operational activities.

---

## Project Overview

CINEMAX is developed as a full-stack application using React, TypeScript, Node.js, Express.js, and PostgreSQL.

The system supports three main user roles:

- **Customer:** Browse movies, manage their profile, book tickets, select seats, and view booking history.
- **Staff:** Access staff functionality to support cinema operations and manage assigned activities.
- **Administrator:** Manage cinema halls, screening rooms, seats, showtimes, bookings, staff accounts, customer accounts, and system operations.

The project follows a structured frontend and backend architecture with a relational PostgreSQL database.

## Main Features

### 1. Customer Features

- Customer registration and login.
- Secure authentication using JWT.
- Browse available movies.
- View movie titles, descriptions, posters, and durations.
- Search movies by title.
- View available showtimes.
- Select seats using an interactive seating layout.
- View seat availability.
- Accessible seating support.
- Booking and reservation management.
- Online payment integration with Stripe.
- Booking confirmation and payment status handling.
- Customer profile management.
- Upload and update profile photos.
- Update personal information, including name, email, phone number, and address.
- View personal booking history.

### 2. Administrator Dashboard

- Admin authentication and role-based access.
- Dashboard overview with cinema, room, showtime, and user information.
- Create, update, and manage cinema halls.
- Manage screening rooms and room capacity.
- Manage individual seats and accessible seats.
- Create and manage movie showtimes.
- Edit, cancel, complete, and archive showtimes where permitted.
- View and manage customer bookings.
- Manage staff accounts.
- Manage customer accounts.
- Change user roles where authorized.
- Activate and deactivate accounts.
- Access corporate screening requests.
- Manage ticket pricing and related booking operations.

### 3. Staff Dashboard

- Dedicated staff login.
- Role-based access control.
- Staff-specific dashboard.
- Access to relevant cinema operations and booking information.

### 4. Booking and Payment System

- Movie and showtime selection.
- Interactive seat selection.
- Seat availability management.
- Prevention of conflicting seat reservations.
- Booking records and booking status management.
- Stripe payment integration.
- Payment status verification.
- Payment confirmation workflow.
- Preservation of booking and payment history.

### 5. Corporate Private Screening

- Dedicated corporate screening page.
- Submit private screening requests.
- Provide contact information and event details.
- Select preferred date and time.
- Specify expected attendees.
- Submit additional requirements.
- Admin-side corporate request management.

### 6. User Interface and Experience

- Modern dark cinema-inspired design.
- Red accent color scheme.
- Responsive navigation.
- Reusable React components.
- Responsive movie browsing interface.
- Dedicated customer, staff, and admin interfaces.
- Improved form controls and visual feedback.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| React | Frontend development |
| TypeScript | Type-safe application development |
| Vite | Frontend development and build tool |
| Tailwind CSS / CSS | Styling and responsive design |
| Node.js | Backend runtime |
| Express.js | REST API development |
| PostgreSQL | Relational database |
| JWT | Authentication |
| Stripe | Online payment processing |
| Git | Version control |
| GitHub | Source code hosting and collaboration |
| Azure | Planned deployment platform |
| Cypress | End-to-end testing technology listed in the project setup |

---

## System Architecture

The application is divided into two main parts:

### Frontend

The frontend is responsible for:

- User interface and navigation.
- Movie browsing and searching.
- Customer account management.
- Seat selection and booking interfaces.
- Payment and confirmation pages.
- Staff and administrator dashboards.
- Corporate screening request forms.

### Backend

The backend is responsible for:

- REST API endpoints.
- Authentication and authorization.
- User and role management.
- Movie, cinema, room, and seat management.
- Showtime scheduling.
- Booking management.
- Payment-related operations.
- Corporate screening request management.
- Database operations and business logic.

### Database

PostgreSQL stores the application's relational data, including:

- Users and account information.
- Movies.
- Cinemas.
- Screening rooms.
- Seats.
- Showtimes.
- Bookings.
- Ticket pricing information.
- Payment-related records.
- Corporate screening requests.

---

## Project Structure

The project is organized into separate frontend and backend applications.

```text
movie-theater-booking-system/
│
├── backend/
│   ├── database/
│   │   └── migrations/
│   │
│   ├── src/
│   │   ├── middleware/
│   │   ├── routes/
│   │   └── server.ts
│   │
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── public/
│   │
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── data/
│   │   ├── pages/
│   │   ├── App.tsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.tsx
│   │
│   ├── package.json
│   └── vite.config.ts
│
├── .gitignore
└── README.md
```

*The structure above is a simplified overview. Additional files and modules may exist in the actual project.*

---

## Prerequisites

Before running the project, make sure you have installed:

- Node.js and npm.
- PostgreSQL.
- Git.
- A code editor such as Visual Studio Code.
- A Stripe account and API credentials for payment integration.

---

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/Abdullatif2002/movie-theater-booking-system.git
```

### 2. Navigate to the Project

```bash
cd movie-theater-booking-system
```

### 3. Backend Setup

Open the backend directory:

```bash
cd backend
```

Install dependencies:

```bash
npm install
```

Configure the backend environment variables according to the project's configuration.

Make sure PostgreSQL is running and create the project database:

```sql
CREATE DATABASE movie_theater_db;
```

Apply the database migrations included in the project before running features that depend on the newly introduced database tables or columns.

Start the backend using the development script:

```bash
npm run dev
```

The backend development server runs at:

```text
http://localhost:3000
```

### 4. Frontend Setup

Open another terminal:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the frontend development server:

```bash
npm run dev
```

The frontend development server usually runs at:

```text
http://localhost:5173
```

Open the displayed local URL in your browser.

---

## Environment Configuration

The backend requires environment configuration for database connectivity, authentication, and payment integration.

Configure the required values according to the backend source code.

Typical configuration categories include:

- PostgreSQL connection settings.
- JWT authentication secret.
- Stripe secret API key.
- Stripe webhook configuration.
- Frontend/backend API configuration.

**Security:** Never commit `.env` files, API secrets, JWT secrets, or private credentials to GitHub.

---

## Payment Integration

CINEMAX uses Stripe for online payment processing.

The payment workflow includes:

1. Customer selects a movie and showtime.
2. Customer selects available seats.
3. The application creates the relevant booking/payment workflow.
4. Stripe processes the payment.
5. The backend verifies payment updates through the configured payment integration.
6. The customer receives the appropriate booking/payment status.

For local webhook testing, Stripe CLI can be used to forward Stripe events to the local backend.

---

## Testing and Build Verification

Frontend production build:

```bash
cd frontend
npm run build
```

Backend TypeScript verification:

```bash
cd backend
npm run build
```

The project also includes testing-related tooling and workflows as development progresses.

---

## Version Control and Collaboration

Git and GitHub are used for version control and team collaboration.

The project uses feature branches for development.

Example:

```bash
git switch -c feature/your-feature-name
```

After implementing a feature:

```bash
git add .
git commit -m "feat: describe your changes"
git push origin feature/your-feature-name
```

Changes can then be submitted through a GitHub Pull Request for review and merging into the main branch.

---

## Current Development Status

**Project Status: Under Development**

The application has progressed beyond the initial movie browsing interface and now includes several integrated frontend, backend, and database features.

| Module | Development |
|---|---|
| Movie browsing and search | Implemented |
| Customer registration and login | Implemented |
| JWT authentication | Implemented |
| Customer profile management | Implemented |
| Cinema and room management | Implemented |
| Seat management | Implemented |
| Showtime management | Implemented |
| Booking management | Implemented |
| Stripe payment integration | Implemented |
| Corporate screening requests | Implemented |
| Admin dashboard | Implemented |
| Staff dashboard | In development |
| Deployment | Planned |

*Feature status may change as the team continues development, testing, and integration.*

---

## Team

**Team K – Movie Theater Booking System**

- Abdul Latif Khan
- Samir Dahal
- MD Hridoy

---

## Academic Context

This project is developed as part of a group project at Oulu University of Applied Sciences (Oamk).

The development process involves requirements analysis, database design, application development, testing, version control, and collaborative software development practices.

---

## License

This project is developed for educational purposes as part of an academic group project.

All rights reserved by the project team unless otherwise specified.
