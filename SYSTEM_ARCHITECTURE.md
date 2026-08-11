# RestaurantOS: Complete System Architecture & Design Documentation

**Version 1.0** | Built with Next.js 16 + React 19 + Better Auth + SUPABASE + Framer Motion

---

## Table of Contents

1. [System Overview](#system-overview)
2. [Problems Solved & Solutions](#problems-solved--solutions)
3. [Frontend Architecture](#frontend-architecture)
4. [Backend Architecture](#backend-architecture)
5. [Authentication Flow](#authentication-flow)
6. [Data Flow Patterns](#data-flow-patterns)
7. [Frontend Wireframes](#frontend-wireframes)
8. [Backend Specifications](#backend-specifications)
9. [Deployment & Scaling](#deployment--scaling)
10. [Technology Stack Summary](#technology-stack-summary)

---

## System Overview

### What is RestaurantOS?

RestaurantOS is a full-stack restaurant management and CRM system designed for luxury hospitality establishments. It provides integrated operations management with role-based access, real-time data synchronization, and predictive analytics powered by AI.

### Core Value Proposition

- **Unified System**: Single platform for all restaurant operations
- **Role-Based Workspaces**: Separate interfaces for Managers, Hosts, Servers, Chefs, and AI Copilots
- **Live Data**: Zero mock data - production-ready from day one
- **Multi-Tenant**: Supports multiple restaurant locations under one organization
- **Luxury-Focused**: Built for high-end hospitality with attention to detail

### Target Users

- Restaurant Owners & Managers (strategic operations)
- Hosts (seating & reservations)
- Servers (POS & order management)
- Kitchen Staff (order tracking)
- Executive Teams (analytics & forecasting)

---

## Problems Solved & Solutions

### Problem 1: Fragmented Restaurant Operations

**Challenge**: Traditional restaurants use 5-10 different disconnected software systems:
- Reservation system (Resy, OpenTable)
- POS system (Square, Toast)
- Kitchen Display System (manual or separate app)
- Staff scheduling (separate tool)
- Customer CRM (different platform)
- Inventory management (spreadsheets)
- Accounting (QuickBooks)

**Impact**: 
- Data silos and inconsistencies
- Expensive integrations and maintenance
- Staff context switching
- Poor decision-making due to incomplete data

**Solution - Integrated Platform**:
```
RestaurantOS = Reservations + POS + KDS + CRM + Inventory + Analytics
  ├─ Single database of truth
  ├─ Unified authentication
  ├─ Real-time data sync across all modules
  ├─ No switching between tools
  └─ Complete operational visibility
```

### Problem 2: Information Access Without Authentication

**Challenge**: Competitors had no route protection - anyone could access admin dashboards and customer data

**Impact**:
- Security risks and data breaches
- Compliance violations
- Unauthorized access to sensitive information

**Solution - Complete Authentication Wall**:
```
Middleware (middleware.ts)
├─ Protects: /dashboard, /admin/*, /onboarding/*
├─ Public: /, /sign-in, /sign-up
├─ Checks: Auth token in cookies
├─ Redirects: Unauthenticated → /sign-in
└─ Enforces: Zero access without login
```

### Problem 3: Complex User Journey & Onboarding

**Challenge**: Getting new restaurants set up was manual and error-prone

**Impact**:
- Slow time-to-value
- High customer support burden
- Lost customers during setup

**Solution - Guided Onboarding Flow**:
```
Sign Up → Restaurant Setup → Menu Configuration → Dashboard Ready
   ↓            ↓                    ↓                    ↓
Create     Basic Info +         Add Dishes +         Full System
Account    Location Info        Pricing & Cost       Access
```

### Problem 4: Poor User Experience with Stiff Interfaces

**Challenge**: Traditional SaaS feels corporate and lacks polish

**Impact**:
- Lower user adoption
- Negative first impression
- Staff resistance to adoption

**Solution - Minimal Animations & Polish**:
```
Animation Strategy (Framer Motion):
├─ Page Load: Staggered slide-up of content (300ms + stagger)
├─ Forms: Fade-in fields with stagger for visual flow
├─ Landing: Slide-in tagline on scroll trigger
├─ Hover: Subtle scale and color transitions
└─ Principle: Enhance, don't distract - motion that serves purpose
```

### Problem 5: Multi-Role Complexity

**Challenge**: A restaurant needs different views/workflows for different roles, but maintaining separate apps is expensive

**Impact**:
- High development costs
- Inconsistent workflows
- Expensive hosting for multiple apps

**Solution - Role-Based Component System**:
```
Base User Account
├─ Managers: Full Dashboard + Analytics + Staff Management
├─ Hosts: Reservation Management + Floor Plan + Waitlist
├─ Servers: POS Interface + Order Management + Customer Info
├─ Chefs: Kitchen Display System + Inventory + Prep Planning
└─ AI Copilot: Predictive Analytics + Recommendations
```

### Problem 6: Real-Time Data Inconsistency

**Challenge**: Orders created on one terminal not visible to kitchen immediately

**Impact**:
- Order delays and mistakes
- Customer dissatisfaction
- Kitchen chaos

**Solution - Database-First Architecture**:
```
Every action saves to Supabase immediately:
Customer Order → Server App (React) → Server Action → Database → 
  ↓
  Kitchen Display (queries DB)
  ↓
  Real-time updates (WebSockets/polling)
```

---

## Frontend Architecture

### Architecture Diagram

```
┌────────────────────────────────────────────────────────────────┐
│                     NextJS 16 App Router                       │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ┌─────────────────┬──────────────────┬──────────────────────┐ │
│  │  Landing Page   │  Auth Pages      │  Protected Routes   │ │
│  │  (Public)       │  (/sign-in,      │  (/dashboard,       │ │
│  │                 │   /sign-up)      │   /admin/*)         │ │
│  └─────────────────┴──────────────────┴──────────────────────┘ │
│                           ↓                                    │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │  Middleware (middleware.ts)                               │ │
│  │  - Validates authentication                              │ │
│  │  - Redirects unauthenticated users                       │ │
│  │  - Enforces route protection                             │ │
│  └────────────────────────────────────────────────────────────┘ │
│                           ↓                                    │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │  Component Layer                                           │ │
│  │  ┌──────────────┬──────────────┬──────────────────────┐   │ │
│  │  │ Auth Form    │ Dashboard    │ Admin Views          │   │ │
│  │  │ Components   │ Components   │ (Role-Specific)      │   │ │
│  │  └──────────────┴──────────────┴──────────────────────┘   │ │
│  └────────────────────────────────────────────────────────────┘ │
│                           ↓                                    │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │  State Management Layer                                   │ │
│  │  ├─ useSession() - Auth state from Better Auth          │ │
│  │  ├─ useRouter() - Navigation                            │ │
│  │  ├─ useCRM() - Context for role/notifications           │ │
│  │  └─ Server Actions - Direct DB mutations               │ │
│  └────────────────────────────────────────────────────────────┘ │
│                           ↓                                    │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │  API & Server Actions                                    │ │
│  │  /app/actions/*.ts - Server-only functions             │ │
│  │  ├─ restaurants.ts - Restaurant CRUD                   │ │
│  │  ├─ customers.ts - Customer management                 │ │
│  │  ├─ menu.ts - Menu items                               │ │
│  │  ├─ orders.ts - Order processing                       │ │
│  │  └─ reservations.ts - Booking system                   │ │
│  └────────────────────────────────────────────────────────────┘ │
│                           ↓                                    │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │  Backend Integration                                      │ │
│  │  ├─ Supabase Database                            │ │
│  │  ├─ Paystack Secret                    │ │
│  │  └─ Gemini API                  │ │
│  └────────────────────────────────────────────────────────────┘ │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

### Directory Structure

```
/vercel/share/v0-project/
├── app/
│   ├── layout.tsx                 # Root layout with providers
│   ├── page.tsx                   # Public landing page
│   ├── sign-in/page.tsx          # Auth - Sign In
│   ├── sign-up/page.tsx          # Auth - Sign Up
│   ├── dashboard/
│   │   ├── layout.tsx            # Dashboard layout wrapper
│   │   └── page.tsx              # Main dashboard (protected)
│   ├── admin/
│   │   ├── layout.tsx            # Admin layout
│   │   ├── page.tsx              # Main admin dashboard
│   │   ├── pos/page.tsx          # Point of Sale interface
│   │   ├── kds/page.tsx          # Kitchen Display System
│   │   ├── floorplan/page.tsx   # Floor Plan & Seating
│   │   ├── menu/page.tsx         # Menu management
│   │   └── analytics/page.tsx    # Reports & Analytics
│   ├── onboarding/
│   │   ├── setup/page.tsx        # Restaurant setup form
│   │   └── menu/page.tsx         # Menu configuration
│   ├── api/auth/[...auth]/        # Auth endpoints (Better Auth)
│   └── actions/
│       ├── restaurants.ts         # Restaurant operations
│       ├── customers.ts           # Customer operations
│       ├── menu.ts               # Menu operations
│       ├── orders.ts             # Order operations
│       └── reservations.ts       # Reservation operations
│
├── components/
│   ├── auth-form.tsx              # Reusable auth form
│   ├── animated-container.tsx     # Animation wrappers
│   ├── ai-assistant-modal.tsx    # AI copilot interface
│   └── ui/                        # shadcn/ui components
│
├── lib/
│   ├── auth.ts                    # Better Auth config
│   ├── auth-client.ts            # Auth client-side utilities
│   ├── animations.ts             # Framer Motion variants
│   ├── crm-store.tsx             # CRM context (notifications)
│   └── demo-data.ts              # Type definitions
│
├── middleware.ts                  # Route protection middleware
├── next.config.ts                # Next.js configuration
├── tailwind.config.ts            # Tailwind CSS config
└── package.json                  # Dependencies
```

### Component Hierarchy

```
RootLayout
├── CRMProvider (context)
├── AuthLayout (wrapper)
├── Page Routes
│   ├── PublicPages
│   │   ├── Landing Page
│   │   │   ├── Hero Section (with slideInTextVariants)
│   │   │   ├── User Roles Grid
│   │   │   └── Features Section
│   │   ├── SignIn Page
│   │   │   └── AuthForm (sign-in mode)
│   │   └── SignUp Page
│   │       └── AuthForm (sign-up mode)
│   │
│   └── ProtectedPages
│       ├── Dashboard
│       │   ├── Header
│       │   ├── Welcome Card (animated)
│       │   ├── Quick Actions Grid
│       │   ├── Modules Grid
│       │   └── Daily Summary Stats
│       │
│       ├── Admin Root
│       │   ├── Navigation Sidebar
│       │   └── Main Content
│       │
│       ├── Admin - POS (Servers)
│       │   ├── Table Selection
│       │   ├── Item Selection
│       │   ├── Order Review
│       │   └── Payment Processing
│       │
│       ├── Admin - KDS (Kitchen)
│       │   ├── Pending Orders
│       │   ├── Cooking Progress
│       │   └── Ready for Pickup
│       │
│       ├── Admin - FloorPlan (Hosts)
│       │   ├── Table Grid
│       │   ├── Reservation Modal
│       │   └── Waitlist Queue
│       │
│       └── Onboarding
│           ├── Restaurant Setup (Step 1)
│           └── Menu Configuration (Step 2)
```

### State Management Strategy

```
┌─────────────────────────────────────────────────────────┐
│             Frontend State Management                   │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  1. Authentication State (useSession)                  │
│     ├─ Source: Auth cookie                      │
│     ├─ Updated: On sign-in/sign-up/sign-out           │
│     └─ Used: Route protection, user display           │
│                                                         │
│  2. UI State (Component useState)                      │
│     ├─ Form inputs (email, password, name)            │
│     ├─ Loading states (form submission)               │
│     ├─ Modal/drawer visibility                        │
│     └─ Temporary UI state (no persistence)            │
│                                                         │
│  3. Context State (useCRM)                            │
│     ├─ Active user role (Manager, Server, etc)        │
│     ├─ Notifications (system alerts)                  │
│     ├─ Active location context                        │
│     └─ Persisted in CRM Provider                       │
│                                                         │
│  4. Server State (Database)                           │
│     ├─ All persistent data lives here                 │
│     ├─ Accessed via Server Actions                    │      
│     └─ Real source of truth                           │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### Animation Strategy

```
Animation Framework: Framer Motion (motion/react)

Purpose: Enhance UX with subtle, purposeful motion

1. Page Load Animations
   └─ pageLoadVariants + pageLoadItemVariants
      ├─ Container: Opacity fade-in
      ├─ Items: Staggered slide-up from bottom
      ├─ Duration: 500ms per item
      ├─ Delay: 80ms between items
      └─ Used: Dashboard, admin pages

2. Form Animations
   └─ staggerContainerVariants + staggerItemVariants
      ├─ Form: Container orchestrates stagger
      ├─ Fields: Individual fade-in + slide-up
      ├─ Sequence: Name → Email → Password
      ├─ Used: Sign-in/Sign-up forms

3. Landing Page Animations
   └─ slideInTextVariants
      ├─ Tagline: Slide-in from left
      ├─ Duration: 800ms with bounce easing
      ├─ Trigger: On page load
      ├─ Used: Hero heading and description

4. Component Animations
   └─ fadeInVariants + slideUpVariants
      ├─ Fade-in: Simple opacity transition
      ├─ Slide-up: Combined opacity + position
      ├─ Duration: 600ms with easing function
      └─ Used: Card reveals, modal opens

Principles:
├─ Never excessive - motion supports, doesn't distract
├─ Purposeful - every animation has a reason
├─ Performant - uses GPU acceleration (transform, opacity)
├─ Accessible - respects prefers-reduced-motion
└─ Consistent - same animation patterns across app
```

---

## Backend Architecture

### Database Schema (Neon PostgreSQL)

```sql
-- Core Tables
users
├─ id (uuid, PK)
├─ name (string)
├─ email (string, unique)
├─ emailVerified (boolean)
├─ image (string, nullable)
├─ createdAt (timestamp)
└─ updatedAt (timestamp)

accounts (OAuth/Provider accounts)
├─ id (uuid, PK)
├─ userId (uuid, FK → users)
├─ accountId (string)
├─ provider (string)
├─ providerAccountId (string)
└─ ...provider_specific_fields

sessions
├─ id (uuid, PK)
├─ userId (uuid, FK → users)
├─ expiresAt (timestamp)
├─ token (string, unique)
└─ ipAddress (string, nullable)

-- Restaurant Management
restaurants
├─ id (uuid, PK)
├─ ownerId (uuid, FK → users)
├─ name (string)
├─ phone (string)
├─ email (string)
├─ address (string)
├─ city (string)
├─ state (string)
├─ zipCode (string)
├─ country (string)
├─ cuisine (string)
├─ capacity (integer)
├─ timezone (string)
├─ createdAt (timestamp)
└─ updatedAt (timestamp)

-- Menu Management
menu_items
├─ id (uuid, PK)
├─ restaurantId (uuid, FK → restaurants)
├─ name (string)
├─ description (string, nullable)
├─ category (string) -- Appetizers, Mains, Desserts, etc
├─ price (decimal)
├─ cost (decimal)
├─ prepTimeMinutes (integer)
├─ calories (integer, nullable)
├─ isAvailable (boolean)
├─ allergens (text[], nullable)
├─ popularBadge (boolean)
├─ createdAt (timestamp)
└─ updatedAt (timestamp)

-- Customer Relationship Management
customers
├─ id (uuid, PK)
├─ restaurantId (uuid, FK → restaurants)
├─ firstName (string)
├─ lastName (string)
├─ email (string)
├─ phone (string)
├─ status (string) -- VIP, Regular, Occasional
├─ lifetimeValue (decimal)
├─ totalVisits (integer)
├─ lastVisit (date)
├─ allergies (text[], nullable)
├─ dietaryRestrictions (text[], nullable)
├─ favoriteDish (string, nullable)
├─ notes (text, nullable)
├─ sentimentScore (decimal) -- 0.0 to 1.0
├─ createdAt (timestamp)
└─ updatedAt (timestamp)

-- Orders & Order Items
orders
├─ id (uuid, PK)
├─ restaurantId (uuid, FK → restaurants)
├─ orderNumber (string, unique)
├─ tableId (uuid, FK → tables, nullable)
├─ customerId (uuid, FK → customers, nullable)
├─ serverName (string, nullable)
├─ status (enum) -- pending, kitchen, ready, completed, cancelled
├─ paymentStatus (enum) -- unpaid, paid, refunded
├─ paymentMethod (string, nullable) -- cash, card, apple_pay
├─ subtotal (decimal)
├─ tax (decimal)
├─ total (decimal)
├─ createdAt (timestamp)
└─ updatedAt (timestamp)

order_items
├─ id (uuid, PK)
├─ orderId (uuid, FK → orders)
├─ menuItemId (uuid, FK → menu_items)
├─ quantity (integer)
├─ price (decimal) -- snapshot at order time
├─ specialInstructions (text, nullable)
├─ seatNumber (integer, nullable)
├─ status (enum) -- pending, cooking, ready, served
├─ createdAt (timestamp)
└─ updatedAt (timestamp)

-- Table Management
tables
├─ id (uuid, PK)
├─ restaurantId (uuid, FK → restaurants)
├─ tableNumber (string)
├─ capacity (integer)
├─ location (string) -- Patio, Main, Bar
├─ status (enum) -- available, occupied, cleaning, reserved
├─ currentOrderId (uuid, FK → orders, nullable)
├─ assignedServer (string, nullable)
├─ seatedTime (timestamp, nullable)
└─ createdAt (timestamp)

-- Reservations
reservations
├─ id (uuid, PK)
├─ restaurantId (uuid, FK → restaurants)
├─ customerId (uuid, FK → customers)
├─ tableId (uuid, FK → tables, nullable)
├─ reservationDate (date)
├─ timeSlot (time)
├─ partySize (integer)
├─ status (enum) -- pending, confirmed, seated, completed, cancelled, noshow
├─ notes (text, nullable)
├─ aiNoShowRisk (enum) -- Low, Medium, High
├─ aiRiskPercentage (integer)
├─ createdAt (timestamp)
└─ updatedAt (timestamp)

-- Waitlist Management
waitlist
├─ id (uuid, PK)
├─ restaurantId (uuid, FK → restaurants)
├─ customerId (uuid, FK → customers, nullable)
├─ customerName (string)
├─ phone (string)
├─ partySize (integer)
├─ position (integer)
├─ quotedWaitMinutes (integer)
├─ status (enum) -- waiting, called, seated, cancelled
├─ notes (text, nullable)
├─ createdAt (timestamp)
└─ updatedAt (timestamp)

-- Inventory Management
inventory
├─ id (uuid, PK)
├─ restaurantId (uuid, FK → restaurants)
├─ itemName (string)
├─ category (string) -- Proteins, Produce, Dairy, Pantry
├─ quantity (decimal)
├─ unit (string) -- lbs, oz, portions, bottles
├─ reorderLevel (decimal)
├─ cost (decimal)
├─ supplier (string)
├─ status (enum) -- In Stock, Low Stock, Critical
├─ lastRestocked (date)
├─ createdAt (timestamp)
└─ updatedAt (timestamp)

-- Staff Management
staff
├─ id (uuid, PK)
├─ restaurantId (uuid, FK → restaurants)
├─ userId (uuid, FK → users, nullable)
├─ firstName (string)
├─ lastName (string)
├─ email (string)
├─ phone (string)
├─ role (enum) -- Manager, Server, Chef, Host, Bartender
├─ status (enum) -- Active, Inactive, On Leave
├─ hireDateDate (date)
├─ hourlyRate (decimal)
├─ createdAt (timestamp)
└─ updatedAt (timestamp)
```

### Server Actions (Data Mutations)

```typescript
// app/actions/restaurants.ts
createRestaurant(data: RestaurantInput): Promise<Restaurant>
  └─ Validates owner authentication
  └─ Creates restaurant entry
  └─ Returns new restaurant with ID

updateRestaurant(id: string, data: Partial<Restaurant>): Promise<Restaurant>
  └─ Authorizes restaurant access
  └─ Updates fields selectively
  └─ Returns updated record

getRestaurantByOwner(ownerId: string): Promise<Restaurant[]>
  └─ Fetches all restaurants for owner
  └─ Multi-tenant isolation

// app/actions/orders.ts
createOrder(data: CreateOrderInput): Promise<Order>
  └─ Validates order items exist
  └─ Calculates totals and tax
  └─ Creates order + order items
  └─ Updates table status
  └─ Returns complete order

updateOrderStatus(orderId: string, status: OrderStatus): Promise<Order>
  └─ Validates order exists
  └─ Updates order status
  └─ Triggers notifications
  └─ Returns updated order

payOrder(orderId: string, method: PaymentMethod): Promise<Order>
  └─ Validates order unpaid
  └─ Processes payment
  └─ Updates customer lifetime value
  └─ Marks table available
  └─ Returns updated order

// app/actions/customers.ts
createCustomer(data: CreateCustomerInput): Promise<Customer>
  └─ Validates email uniqueness
  └─ Creates customer record
  └─ Initializes metrics

updateCustomerLifetimeValue(customerId: string, amount: decimal): Promise<Customer>
  └─ Atomically updates LTV
  └─ Increments visit count
  └─ Updates lastVisit date

getCustomersBySentiment(restaurantId: string, minScore: decimal): Promise<Customer[]>
  └─ Returns high-value customers
  └─ Used for VIP targeting

// app/actions/reservations.ts
createReservation(data: ReservationInput): Promise<Reservation>
  └─ Checks table availability
  └─ Validates party size
  └─ Runs AI no-show predictor
  └─ Stores risk assessment
  └─ Returns reservation

updateReservationStatus(id: string, status: ReservationStatus): Promise<Reservation>
  └─ Seat customer if confirmed
  └─ Update table status
  └─ Create order if needed
```

### API Authentication Flow

```
Client Request
    ↓
[Middleware] Checks for auth-token cookie
    ├─ If present → Verify JWT signature
    ├─ If valid → Allow request, attach user context
    └─ If missing/invalid → Redirect to /sign-in
    ↓
[Server Action] Executes with auth context
    ├─ Receives userId from middleware
    ├─ Validates user owns/can access resource
    ├─ Performs operation
    └─ Returns result or error
    ↓
Client receives response
    ├─ Success → Update UI
    └─ Unauthorized → Redirect to /sign-in
```

### Data Integrity & Validation

```typescript
// Zod schemas for validation
CreateCustomerSchema = z.object({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  email: z.string().email(),
  phone: z.string().regex(/^\+?1?\d{9,15}$/),
  status: z.enum(['VIP', 'Regular', 'Occasional']),
  // ... other fields
})

// Server action validation pattern
export async function createCustomer(data: unknown) {
  const session = await auth.api.getSession()
  if (!session) throw new Error('Unauthorized')
  
  const validated = CreateCustomerSchema.parse(data)
  
  const customer = await db.insert(customers)
    .values({ ...validated, restaurantId: session.user.restaurantId })
    .returning()
  
  return customer[0]
}
```

---

## Authentication Flow

### Sign-Up Flow Diagram

```
┌─────────────────────────────────────────────────────┐
│  User visits /sign-up                              │
└─────────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────────┐
│  AuthForm component (mode='sign-up')               │
│  ├─ Name input (required)                          │
│  ├─ Email input                                    │
│  └─ Password (with strength meter)                 │
└─────────────────────────────────────────────────────┘
                    ↓ [User fills form]
┌─────────────────────────────────────────────────────┐
│  Client-side validation                            │
│  ├─ Name: Not empty                               │
│  ├─ Email: Valid format                           │
│  ├─ Password: 8+ chars, uppercase, number,        │
│  │             special character                  │
│  └─ Real-time feedback (checkmarks)               │
└─────────────────────────────────────────────────────┘
                    ↓ [All valid, submit]
┌─────────────────────────────────────────────────────┐
│  authClient.signUp.email({                         │
│    name, email, password                           │
│  })                                                │
└─────────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────────┐
│  Better Auth Backend                              │
│  ├─ Hash password (Argon2)                        │
│  ├─ Create user record in DB                      │
│  ├─ Generate session token                        │
│  └─ Set secure, HTTP-only cookie                  │
└─────────────────────────────────────────────────────┘
                    ↓ [Success]
┌─────────────────────────────────────────────────────┐
│  Frontend received success response                │
│  ├─ Show success message                          │
│  ├─ 1.5s delay for visual feedback               │
│  └─ router.push('/onboarding/setup')             │
└─────────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────────┐
│  Restaurant Setup Onboarding (Step 1)             │
│  ├─ Restaurant name                              │
│  ├─ Location info                                │
│  ├─ Contact details                              │
│  └─ Submit to create restaurant                  │
└─────────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────────┐
│  Menu Configuration Onboarding (Step 2)           │
│  ├─ Add menu items                               │
│  ├─ Set prices & costs                           │
│  └─ Save menu to database                        │
└─────────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────────┐
│  Redirect to /dashboard                           │
│  └─ Full system access granted                    │
└─────────────────────────────────────────────────────┘
```

### Sign-In Flow Diagram

```
┌─────────────────────────────────────────────────────┐
│  User visits /sign-in                              │
│  Middleware checks for auth token                  │
│  ├─ If found → Redirect to /dashboard             │
│  └─ If not → Show login form                      │
└─────────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────────┐
│  AuthForm component (mode='sign-in')               │
│  ├─ Email input                                   │
│  └─ Password input (masked with show/hide toggle) │
└─────────────────────────────────────────────────────┘
                    ↓ [User submits]
┌─────────────────────────────────────────────────────┐
│  authClient.signIn.email({ email, password })     │
└─────────────────────────────────────────────────────┘
                    ↓
┌─────────────────────────────────────────────────────┐
│  Better Auth Backend                              │
│  ├─ Find user by email                           │
│  ├─ Verify password hash                         │
│  ├─ Generate/renew session                       │
│  └─ Set HTTP-only cookie (14 days)               │
└─────────────────────────────────────────────────────┘
                    ↓ [Success/Fail]
┌─────────────────────────────────────────────────────┐
│  If Success:                  If Fail:            │
│  ├─ Show success message      ├─ Show error      │
│  ├─ 1s delay               │  ├─ No redirect    │
│  └─ router.push('/dashboard') │  └─ User retries │
│                              │                    │
└─────────────────────────────────────────────────────┘
```

### Session Validation

```typescript
// Helper function used throughout app
async function getSession() {
  const { data: session } = await authClient.getSession()
  
  if (!session) {
    redirect('/sign-in')
  }
  
  return session.user
}

// Used in protected pages
export default async function DashboardPage() {
  const user = await getSession() // Throws if not authenticated
  
  // Page only renders if user is authenticated
  return (...)
}
```

---

## Data Flow Patterns

### Order Creation Data Flow

```
┌───────────────────────────────────────────────────────────┐
│ User (Server) selects table & items in POS Interface    │
└───────────────────────────────────────────────────────────┘
                        ↓
                   Form Data
        {tableId, items: [{menuItemId, quantity, notes}]}
                        ↓
┌───────────────────────────────────────────────────────────┐
│ Client: Form Submission (with optimistic update)         │
│  ├─ Store loading state                                 │
│  └─ Show pending UI feedback                            │
└───────────────────────────────────────────────────────────┘
                        ↓
          authClient validates auth token in cookie
                        ↓
┌───────────────────────────────────────────────────────────┐
│ Server Action: createOrder()                             │
│  ├─ Verify session & ownership                          │
│  ├─ Validate items exist & prices                       │
│  ├─ Calculate subtotal, tax, total                      │
│  ├─ Create order record                                 │
│  ├─ Create order_items records                          │
│  ├─ Update table status → 'occupied'                    │
│  └─ Return complete order with items                    │
└───────────────────────────────────────────────────────────┘
                        ↓
         Data committed to Neon PostgreSQL
                        ↓
┌───────────────────────────────────────────────────────────┐
│ Multiple readers query DB:                               │
│  ├─ Kitchen Display (queries orders)                    │
│  ├─ Server UI (shows order confirmation)                │
│  ├─ Floor Plan (shows table as occupied)               │
│  └─ Manager Dashboard (updates order count)             │
└───────────────────────────────────────────────────────────┘
                        ↓
┌───────────────────────────────────────────────────────────┐
│ Kitchen receives order ticket                            │
│  ├─ Real-time via polling/WebSocket                     │
│  ├─ Items marked 'pending'                              │
│  └─ Chef begins preparation                             │
└───────────────────────────────────────────────────────────┘
                        ↓
      Server updates order status via updateOrderItemStatus()
                        ↓
┌───────────────────────────────────────────────────────────┐
│ Order item status updates:                               │
│  cooking → ready → served                               │
│                                                           │
│  Each update:                                            │
│  ├─ Mutations server action in DB                       │
│  ├─ Server UI refreshes to show "Ready"                │
│  ├─ Kitchen display updates                            │
│  └─ Notifications sent to staff                        │
└───────────────────────────────────────────────────────────┘
                        ↓
            When all items served → payOrder()
                        ↓
┌───────────────────────────────────────────────────────────┐
│ Order Payment Processing                                 │
│  ├─ Validate order exists & status                     │
│  ├─ Process payment (method: cash/card)                │
│  ├─ Update order.paymentStatus → 'paid'               │
│  ├─ Update customer LTV + visit count                  │
│  └─ Update table status → 'cleaning'                   │
└───────────────────────────────────────────────────────────┘
                        ↓
       Table available for next guests (cleaning staff notified)
```

### Real-Time Data Sync

```
┌──────────────────────────────────────────────┐
│ Multi-Client Scenario: 3 POS Terminals      │
│ (All serving same restaurant)                │
└──────────────────────────────────────────────┘

Terminal 1                  Shared DB                Terminal 2
(Server Alice)        [PostgreSQL / Neon]          (Server Bob)
    ↓                          ↑                          ↓
Creates Order for              ↓                   Queries Table Status
Table 5              → INSERT order               Gets: Table 5
    ↓                → INSERT order_items         Status: Available
    ↓                → UPDATE tables              ↓
    ↓                  status='occupied'          [Bob doesn't know!]
    ↓                          ↑                          ↓
    └──────────────────────────┘                  Would get stale
                                                  data without refresh

SOLUTION: Frontend Polling/Revalidation
├─ Each terminal polls DB every 5-10s
├─ Or uses real-time subscriptions (WebSocket)
├─ Updates UI with latest data
└─ Prevents double-seating and conflicts

Implementation:
export async function refreshTableStatus(tableId) {
  const table = await db.query.tables.findFirst({
    where: eq(tables.id, tableId)
  })
  return table
}

// Called on interval or when relevant event occurs
useEffect(() => {
  const interval = setInterval(() => refreshTableStatus(), 5000)
  return () => clearInterval(interval)
}, [])
```

---

## Frontend Wireframes

### Landing Page Wireframe

```
┌────────────────────────────────────────────────────────────────┐
│                                                                │
│                      RestaurantOS Logo                         │
│                   (Dark theme - amber accents)                 │
│                                                                │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  Hero Section:                                                 │
│  ┌────────────────────────────────────────────────────────┐   │
│  │  Integrated Restaurant Operations                      │   │
│  │  & Predictive CRM                                      │   │
│  │  (Tagline slides in from left)                        │   │
│  │                                                        │   │
│  │  A unified system built for luxury hospitality.       │   │
│  │  Purpose-built views for Managers, Hosts, Servers,    │   │
│  │  Chefs, and AI Operations Copilots. Seamlessly       │   │
│  │  handles live user data with zero mock restrictions. │   │
│  │                                                        │   │
│  │  [Enter Manager Console]  [Host Floor Plan] [POS]    │   │
│  └────────────────────────────────────────────────────────┘   │
│                                                                │
│  Telemetry Card (Right):                                       │
│  ┌─────────────────────────┐                                   │
│  │ Live Operational Metrics│                                   │
│  ├─────────────────────────┤                                   │
│  │ Customer Database: 0    │                                   │
│  │ Reservations: 0 Booked  │                                   │
│  │ Order Queue: 0 Orders   │                                   │
│  │ Waitlist: 0 Waiting     │                                   │
│  └─────────────────────────┘                                   │
│                                                                │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  System Users & Role Workspaces:                              │
│                                                                │
│  ┌──────────────────┐  ┌──────────────────┐                   │
│  │ Manager/Owner    │  │ Host             │                   │
│  │ Real-time sales  │  │ Reservation Mgmt │                   │
│  │ Staff labor      │  │ Floor plan       │                   │
│  │ Analytics        │  │ Waitlist         │                   │
│  └──────────────────┘  └──────────────────┘                   │
│                                                                │
│  ┌──────────────────┐  ┌──────────────────┐                   │
│  │ Server           │  │ Chef             │                   │
│  │ POS Interface    │  │ Kitchen tickets  │                   │
│  │ Order Mgmt       │  │ Prep planning    │                   │
│  │ Customer Data    │  │ Inventory check  │                   │
│  └──────────────────┘  └──────────────────┘                   │
│                                                                │
│  ┌──────────────────────────────────────┐                     │
│  │ AI Operations Copilot                │                     │
│  │ Predictive analytics, recommendations│                     │
│  └──────────────────────────────────────┘                     │
│                                                                │
├────────────────────────────────────────────────────────────────┤
│              [Sign In] / [Create Account]                      │
└────────────────────────────────────────────────────────────────┘
```

### Sign-Up Page Wireframe

```
┌────────────────────────────────────────────┐
│                                            │
│            RestaurantOS Logo              │
│           (Small, top-left)               │
│                                            │
├────────────────────────────────────────────┤
│                                            │
│  ┌──────────────────────────────────────┐ │
│  │         Create an Account             │ │
│  │  Start managing your restaurant ops  │ │
│  └──────────────────────────────────────┘ │
│                                            │
│  Full Name                                 │
│  [____________________________]            │
│                                            │
│  Email Address                             │
│  [____________________________]            │
│                                            │
│  Password                     [Show/Hide] │
│  [____________________________]            │
│                                            │
│  Password Requirements:                   │
│  ✓ At least 8 characters                 │
│  ✗ One uppercase letter                  │
│  ✓ One number                            │
│  ✗ One special character                 │
│                                            │
│  [Create Account & Continue]              │
│                                            │
│  Already have an account? Sign In         │
│                                            │
├────────────────────────────────────────────┤
│ Your data is encrypted and secure.        │
│ We never share your information.          │
└────────────────────────────────────────────┘
```

### Dashboard Wireframe

```
┌────────────────────────────────────────────────────────────────┐
│ RestaurantOS  Dashboard  [⚙️Settings] [🚪Sign Out]           │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │ Welcome, John!                    [+ Add Restaurant]    │ │
│  │ Ready to manage your restaurant operations              │ │
│  └──────────────────────────────────────────────────────────┘ │
│                                                                │
│  Quick Actions:                                                │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌────────┐ │
│  │ New Customer│ │ New Order   │ │ Reservation │ │ Waitlist│ │
│  └─────────────┘ └─────────────┘ └─────────────┘ └────────┘ │
│                                                                │
│  Modules:                                                      │
│  ┌──────────────────┐ ┌──────────────────┐ ┌────────────────┐ │
│  │ Reservations     │ │ POS System       │ │ Kitchen Display│ │
│  │ Manage bookings  │ │ Order processing │ │ Live tickets   │ │
│  └──────────────────┘ └──────────────────┘ └────────────────┘ │
│                                                                │
│  ┌──────────────────┐ ┌──────────────────┐ ┌────────────────┐ │
│  │ Floor Plan       │ │ Menu Management  │ │ Reports        │ │
│  │ Table seating    │ │ Food costs       │ │ Sales & stats  │ │
│  └──────────────────┘ └──────────────────┘ └────────────────┘ │
│                                                                │
│  Today's Summary:                                              │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌────────┐ │
│  │ 0 Orders     │ │ 0 Resvs      │ │ 0 Customers  │ │ $0 Rev │ │
│  └──────────────┘ └──────────────┘ └──────────────┘ └────────┘ │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

### Admin - POS Interface Wireframe

```
┌────────────────────────────────────────────────────────────────┐
│ RestaurantOS  POS - Table 5              [⚙️Settings]         │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  ┌─────────────────────┐  ┌──────────────────────────────────┐ │
│  │ Active Table:       │  │ Order Items:                     │ │
│  │ [Dropdown]          │  │ ┌──────────────────────────────┐ │ │
│  │ Party Size: 4       │  │ │ Item | Qty | Price | Special │ │ │
│  │ Server: Sarah       │  │ ├──────────────────────────────┤ │ │
│  └─────────────────────┘  │ │ Rib Eye 10oz │ 1 │ $45 │ Med │ │ │
│                           │ │ Caesar Salad │ 2 │ $16 │ -NC │ │ │
│  Available Items:         │ │ Fries       │ 1 │ $8  │ -Salt│ │ │
│  ┌─────────────────────┐  │ └──────────────────────────────┘ │ │
│  │ Appetizers:         │  │                                  │ │
│  │ [House Salad] $12   │  │ Subtotal: $69.00                │ │
│  │ [Soup] $8           │  │ Tax (8.875%): $6.13             │ │
│  │ [Calamari] $14      │  │ Total: $75.13                   │ │
│  │                     │  │                                  │ │
│  │ Mains:              │  │ [Send Order to Kitchen]         │ │
│  │ [Rib Eye] $45       │  │ [Add Item] [Void Item]          │ │
│  │ [Salmon] $38        │  │ [Print Check] [Payment]         │ │
│  │ [Pasta] $22         │  │                                  │ │
│  └─────────────────────┘  └──────────────────────────────────┘ │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

### Admin - Kitchen Display System Wireframe

```
┌────────────────────────────────────────────────────────────────┐
│ RestaurantOS  KDS                        [Refresh] [⚙️Settings]│
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  PENDING ORDERS          COOKING              READY PICKUP    │
│  ┌─────────────────────┐┌────────────────┐ ┌──────────────────┐
│  │ #1254 (01:23)      ││ #1251 (04:12)  │ │ #1249 (Ready)    │
│  │ Table 5, 4 ppl     ││ Table 3, 2 ppl │ │ Table 2, Party 2 │
│  │ ┌────────────────┐ ││ ┌────────────┐ │ │ ┌──────────────┐  │
│  │ │Rib Eye 10oz MD │ ││ │Pasta - 1  │ │ │ │Caesar Salad  │  │
│  │ │ Special: None  │ ││ │Special: WD│ │ │ │[✓ Ready]     │  │
│  │ │ [Mark Ready]   │ ││ │ [15:32s]  │ │ │ │              │  │
│  │ └────────────────┘ ││ │[Mark Ready]│ │ │ └──────────────┘  │
│  │ ┌────────────────┐ ││ └────────────┘ │ │                  │
│  │ │Caesar Salad - 2│ ││                │ │ #1244 (Ready)    │
│  │ │No Croutons     │ ││ #1250 (02:45) │ │ Table 8, Party 3 │
│  │ │[Mark Ready]    │ ││ ┌────────────┐ │ │ ┌──────────────┐  │
│  │ └────────────────┘ ││ │Salmon Fillet││ │ │Grilled Fish  │  │
│  │ [✓ Mark All]       ││ │Medium Rare  │ │ │ [✓ Ready]    │  │
│  └─────────────────────┘│ │[20:15s]    │ │ │              │  │
│                         │ │[Mark Ready]│ │ │ └──────────────┘  │
│  New Orders: 1          │ └────────────┘ │ │                  │
│  Total Pending: 4       │                │ │ Served: 12       │
│                         │ [Clear Cooking]│ └──────────────────┘
│                         │ Avg Time: 4:32 │
│                         └────────────────┘
└────────────────────────────────────────────────────────────────┘
```

### Admin - Floor Plan Wireframe

```
┌────────────────────────────────────────────────────────────────┐
│ RestaurantOS  Floor Plan                [⚙️Settings]          │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│  Restaurant: Main Dining Room         [Edit Floor]           │
│                                                                │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │                        PATIO AREA                        │ │
│  │                                                          │ │
│  │  ╔═════╗         ╔═════╗                                │ │
│  │  ║ T1  ║         ║ T2  ║  (Occupied - Party of 2)     │ │
│  │  ║ 2   ║ (Avail) ║ 2   ║  Seated: 15 mins             │ │
│  │  ╚═════╝         ╚═════╝  Server: Bob                  │ │
│  │                           [View Order]                  │ │
│  │     ╔═════╗     ╔═════╗     ╔═════╗                   │ │
│  │     ║ T3  ║     ║ T4  ║     ║ T5  ║                   │ │
│  │     ║ 4   ║     ║ 6   ║     ║ 4   ║                   │ │
│  │     ╚═════╝     ╚═════╝     ╚═════╝                   │ │
│  │    (Cleaning)   (Occupied)  (Occupied)                │ │
│  │                                                          │ │
│  │                      MAIN DINING                         │ │
│  │                                                          │ │
│  │  ╔═╗ ╔═╗ ╔═╗         ╔═╗ ╔═╗                          │ │
│  │  ║6║ ║7║ ║8║         ║9║ ║10║                         │ │
│  │  ╚═╝ ╚═╝ ╚═╝         ╚═╝ ╚═╝                          │ │
│  │                                                          │ │
│  │  ╔═╗       ╔════╗       ╔═╗                            │ │
│  │  ║11║      ║BAR ║       ║12║                           │ │
│  │  ╚═╝       ╚════╝       ╚═╝                            │ │
│  │                                                          │ │
│  └──────────────────────────────────────────────────────────┘ │
│                                                                │
│  Waitlist: [+ Add to Waitlist]                               │
│  ┌───────────────────────────────────────────────────────┐   │
│  │ #1 Smith, Party of 4 (Est. wait: 20 mins)            │   │
│  │ #2 Johnson, Party of 2 (Est. wait: 35 mins)          │   │
│  └───────────────────────────────────────────────────────┘   │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

---

## Backend Specifications

### Server Action Error Handling

```typescript
// Error hierarchy
class RestaurantOSError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number
  ) {
    super(message)
    this.name = 'RestaurantOSError'
  }
}

// Specific errors
class UnauthorizedError extends RestaurantOSError {
  constructor(msg = 'Not authenticated') {
    super(msg, 'UNAUTHORIZED', 401)
  }
}

class ValidationError extends RestaurantOSError {
  constructor(msg: string) {
    super(msg, 'VALIDATION_ERROR', 400)
  }
}

class NotFoundError extends RestaurantOSError {
  constructor(resource: string) {
    super(`${resource} not found`, 'NOT_FOUND', 404)
  }
}

// Usage in server actions
export async function createOrder(data: unknown) {
  try {
    const session = await getSession()
    if (!session) throw new UnauthorizedError()
    
    const validated = CreateOrderSchema.parse(data)
    
    // ... business logic
  } catch (error) {
    if (error instanceof RestaurantOSError) {
      return { error: error.message, code: error.code }
    }
    console.error('Unexpected error:', error)
    return { error: 'Internal server error', code: 'INTERNAL_ERROR' }
  }
}
```

### Rate Limiting Strategy

```typescript
// Using Upstash Redis (optional enhancement)
import { Ratelimit } from '@upstash/ratelimit'

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(100, '1 h'),
})

// Apply to sensitive operations
export async function createOrder(data: unknown) {
  const { success } = await ratelimit.limit(session.user.id)
  
  if (!success) {
    throw new Error('Rate limit exceeded')
  }
  
  // Proceed...
}
```

### Database Query Performance

```typescript
// Efficient queries with indexes
// Index: restaurants(ownerId) - for quick owner lookups
// Index: orders(restaurantId, createdAt) - for filtering by date
// Index: customers(restaurantId, status) - for VIP queries

// Query with relation loading
const ordersWithItems = await db.query.orders.findMany({
  where: eq(orders.restaurantId, restaurantId),
  with: {
    items: {
      with: {
        menuItem: true,
      },
    },
  },
  orderBy: desc(orders.createdAt),
  limit: 50,
})
```

---

## Deployment & Scaling

### Environment Variables

```env
# Database (Neon)
DATABASE_URL=postgresql://user:pass@neon.tech/db

# Authentication (Better Auth)
BETTER_AUTH_SECRET=<generated-via-openssl>
BETTER_AUTH_URL=https://restaurantos.example.com

# Node Environment
NODE_ENV=production
VERCEL_ENV=production

# Optional: Redis (Upstash) for caching/rate limiting
UPSTASH_REDIS_REST_URL=https://...
UPSTASH_REDIS_REST_TOKEN=...

# Analytics (optional)
NEXT_PUBLIC_ANALYTICS_ID=...
```

### Deployment Checklist

```
Pre-Deployment:
├─ [ ] Environment variables configured
├─ [ ] Database migrations ran
├─ [ ] SSL certificates installed
├─ [ ] Backup system tested
├─ [ ] Rate limiting configured
├─ [ ] Error logging (Sentry) setup
└─ [ ] Security headers configured

Vercel Deployment:
├─ [ ] GitHub repo connected
├─ [ ] Automatic deployments enabled
├─ [ ] Preview environments working
├─ [ ] Production domain configured
├─ [ ] Edge middleware deployed
└─ [ ] Auto-scaling enabled

Post-Deployment:
├─ [ ] Smoke tests passed
├─ [ ] Database connections stable
├─ [ ] Authentication flows tested
├─ [ ] Real-time features verified
├─ [ ] Monitoring dashboards active
└─ [ ] Team notified
```

### Scaling Strategy

```
Vertical Scaling (Database):
├─ Neon scales automatically
├─ Connection pooling enabled
└─ Caching layer (Redis) for hot data

Horizontal Scaling (App):
├─ Vercel handles auto-scaling
├─ Edge middleware cached globally
├─ Static assets on Vercel Edge Network
└─ Database queries optimized with indexes

Monitoring:
├─ Vercel Analytics
├─ PostgreSQL metrics (Neon dashboard)
├─ Sentry error tracking
└─ Custom application metrics
```

---

## Technology Stack Summary

```
Frontend:
├─ Runtime: Node.js 18+ / V8 Engine
├─ Framework: Next.js 16 (App Router)
├─ UI: React 19.2 (with Concurrency)
├─ Styling: Tailwind CSS v4
├─ Components: shadcn/ui (Radix UI + Tailwind)
├─ Animations: Framer Motion
├─ Forms: React Hook Form + Zod
├─ HTTP: Fetch API + Server Actions
└─ Auth Client: Better Auth (hooks)

Backend:
├─ Runtime: Node.js 18+ (Vercel Functions)
├─ Framework: Next.js 16 API Routes & Server Actions
├─ Database: Neon PostgreSQL (Serverless)
├─ ORM: Drizzle ORM (Type-safe)
├─ Auth: Better Auth (Session-based)
├─ Validation: Zod
└─ Error Handling: Custom error classes

DevOps:
├─ Deployment: Vercel
├─ Git: GitHub (main branch)
├─ Database: Neon PostgreSQL
├─ Monitoring: Vercel Analytics + Custom
├─ CI/CD: GitHub Actions (if needed)
└─ Environment: Production + Preview

Development:
├─ Package Manager: npm/pnpm
├─ Build Tool: Turbopack (Next.js 16)
├─ TypeScript: v5.x
├─ ESLint: TypeScript support
├─ Testing: Jest + React Testing Library (optional)
└─ Code Style: Prettier
```

---

## Summary

RestaurantOS represents a complete, production-ready solution for luxury restaurant management. By unifying operations into a single platform with role-based interfaces, it solves critical pain points in the hospitality industry:

- Eliminates data silos through integrated database
- Enforces security with complete authentication walls
- Provides polished UX with purposeful animations
- Scales efficiently on modern infrastructure
- Enables real-time operations with live data

The architecture prioritizes developer experience, type safety, and operational reliability while maintaining a focus on end-user usability for diverse restaurant roles.

---

**Document Version**: 1.0 | **Last Updated**: 2026-07-30 | **Maintained by**: RestaurantOS Team
