# SlotSwapper - Peer-to-Peer Time-Slot Scheduling

SlotSwapper is a full-stack web application built with Next.js and TypeScript that allows users to swap time slots in their calendars. Users can mark their busy slots as "swappable" and request to exchange them with other users' swappable slots.

## 🏗️ Architecture & Tech Stack

### Frontend
- **Next.js 14** (Pages Router) with TypeScript
- **React 18** for UI components
- **Tailwind CSS** for styling
- **SWR** for data fetching and state management
- JWT-based authentication (stored in localStorage)

### Backend
- **Next.js API Routes** (serverless functions)
- **MongoDB** with Mongoose ODM
- **bcryptjs** for password hashing
- **jsonwebtoken** for JWT authentication
- MongoDB transactions for atomic swap operations

### Data Models
- **User**: name, email, passwordHash
- **Event**: title, startTime, endTime, status (BUSY/SWAPPABLE/SWAP_PENDING), owner
- **SwapRequest**: fromUser, toUser, mySlot, theirSlot, status (PENDING/ACCEPTED/REJECTED)

## 🚀 Setup Instructions

### Prerequisites
- Node.js 18+ installed
- MongoDB instance (local or cloud like MongoDB Atlas)

### Step 1: Clone and Install Dependencies

```powershell
cd d:\projects\assignment\servicehire
npm install
```

### Step 2: Configure Environment Variables

Copy `.env.example` to `.env` and fill in the values:

```powershell
Copy-Item .env.example .env
```

Edit `.env`:

```env
MONGODB_URI=mongodb://localhost:27017/slot-swapper
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production
PORT=3000
```

**For local MongoDB with transactions support**, you need to run MongoDB as a replica set:

```powershell
# If using MongoDB locally, start as replica set:
mongod --replSet rs0 --dbpath C:\data\db

# In another terminal, initialize the replica set:
mongosh
rs.initiate()
```

**For MongoDB Atlas** (recommended for quick setup):
1. Create a free cluster at https://www.mongodb.com/cloud/atlas
2. Get the connection string
3. Update `MONGODB_URI` in `.env`

### Step 3: Run the Development Server

```powershell
npm run dev
```

Open http://localhost:3000 in your browser.

## 📡 API Endpoints

All protected endpoints require an `Authorization: Bearer <token>` header.

### Authentication

| Method | Endpoint | Description | Body | Response |
|--------|----------|-------------|------|----------|
| POST | `/api/auth/signup` | Create new user | `{ name, email, password }` | `{ token, user }` |
| POST | `/api/auth/login` | Login user | `{ email, password }` | `{ token, user }` |

### Events (Protected)

| Method | Endpoint | Description | Body | Response |
|--------|----------|-------------|------|----------|
| GET | `/api/events` | Get user's events | - | `{ events: Event[] }` |
| POST | `/api/events` | Create event | `{ title, startTime, endTime, status? }` | `{ event: Event }` |
| PATCH | `/api/events/:id` | Update event | `{ title?, startTime?, endTime?, status? }` | `{ event: Event }` |
| DELETE | `/api/events/:id` | Delete event | - | `{ deleted: true }` |

### Swapping (Protected)

| Method | Endpoint | Description | Body | Response |
|--------|----------|-------------|------|----------|
| GET | `/api/swappable-slots` | Get all swappable slots from other users | - | `{ slots: Event[] }` |
| POST | `/api/swap-request` | Create swap request | `{ mySlotId, theirSlotId }` | `{ request: SwapRequest }` |
| POST | `/api/swap-response/:id` | Accept/reject swap | `{ accept: boolean }` | `{ ok: true, status: string }` |
| GET | `/api/requests` | Get incoming/outgoing requests | - | `{ incoming: [], outgoing: [] }` |

## 🔄 Swap Logic Flow

1. **User A** marks their event as `SWAPPABLE`
2. **User B** sees it in the marketplace and selects one of their own `SWAPPABLE` events to offer
3. System creates a `SwapRequest` and sets both events to `SWAP_PENDING` (atomic transaction)
4. **User A** receives the request and can:
   - **Accept**: Owners are swapped, both events become `BUSY`
   - **Reject**: Both events return to `SWAPPABLE`

All swap operations use MongoDB transactions to ensure atomicity.

## 🎨 Frontend Pages

- `/` - Landing page with signup/login links
- `/signup` - User registration
- `/login` - User authentication
- `/dashboard` - View and manage your events, mark slots as swappable
- `/marketplace` - Browse available swappable slots from other users
- `/requests` - View incoming requests (to accept/reject) and outgoing requests (pending)

## 🧪 Testing the Application

### Manual Testing Flow

1. **Create two users**:
   - Sign up as User A (e.g., alice@test.com)
   - Log out, sign up as User B (e.g., bob@test.com)

2. **Create events** (both users):
   - Go to Dashboard
   - Create an event (e.g., "Team Meeting" on Tuesday 10:00-11:00)
   - Mark it as "Swappable"

3. **Request a swap** (as User B):
   - Go to Marketplace
   - See User A's slot
   - Click "Request Swap"
   - Select your swappable slot to offer

4. **Accept/Reject** (as User A):
   - Go to Requests
   - See incoming request from User B
   - Accept or Reject

5. **Verify** (both users):
   - Check Dashboard to see ownership updated if accepted

## 🔒 Security Considerations

- Passwords are hashed with bcryptjs (10 rounds)
- JWT tokens expire after 7 days
- Protected routes validate JWT on every request
- MongoDB transactions prevent race conditions in swap logic
- Input validation on all API endpoints

## 📝 Design Choices

### Why MongoDB?
- Flexible schema for rapid iteration
- Built-in support for transactions (needed for atomic swaps)
- Easy local setup and cloud hosting (Atlas)

### Why SWR?
- Automatic revalidation and caching
- Optimistic UI updates
- Minimal boilerplate compared to Redux

### Why Next.js Pages Router (not App Router)?
- Simpler API routes setup
- More mature ecosystem
- Easier for beginners to understand

### Transaction Handling
Both `swap-request` and `swap-response` endpoints use MongoDB sessions to ensure:
- Both slots are updated atomically
- No race conditions if multiple users request the same slot
- Data consistency is maintained

## 🚧 Known Limitations & Future Improvements

### Current Limitations
- No email notifications
- No real-time updates (need to refresh to see incoming requests)
- Basic UI (no calendar grid view)
- Token stored in localStorage (vulnerable to XSS)

### Potential Improvements
- [ ] WebSocket for real-time notifications
- [ ] Email notifications via SendGrid/Nodemailer
- [ ] Calendar grid view with date picker
- [ ] Move JWT to HttpOnly cookies
- [ ] Add unit/integration tests (Jest + Supertest)
- [ ] Add pagination for events/requests
- [ ] Docker Compose for local development
- [ ] Deploy to Vercel (frontend) + MongoDB Atlas (backend)

## 📦 Project Structure

```
servicehire/
├── lib/
│   ├── mongoose.ts       # MongoDB connection with caching
│   └── auth.ts           # JWT helpers (sign, verify, extract user)
├── models/
│   ├── User.ts           # User schema
│   ├── Event.ts          # Event schema
│   └── SwapRequest.ts    # SwapRequest schema
├── pages/
│   ├── api/
│   │   ├── auth/
│   │   │   ├── signup.ts
│   │   │   └── login.ts
│   │   ├── events/
│   │   │   ├── index.ts
│   │   │   └── [id].ts
│   │   ├── swappable-slots.ts
│   │   ├── swap-request.ts
│   │   ├── swap-response/[id].ts
│   │   └── requests.ts
│   ├── _app.tsx
│   ├── _document.tsx
│   ├── index.tsx         # Landing page
│   ├── signup.tsx
│   ├── login.tsx
│   ├── dashboard.tsx
│   ├── marketplace.tsx
│   └── requests.tsx
├── styles/
│   └── globals.css
├── package.json
├── tsconfig.json
├── next.config.js
├── tailwind.config.js
└── README.md
```

## 🐛 Troubleshooting

### MongoDB connection fails
- Ensure MongoDB is running: `mongod --version`
- Check `MONGODB_URI` in `.env`
- For local MongoDB, ensure replica set is initialized (see Setup Step 2)

### JWT errors or "Unauthorized"
- Check `JWT_SECRET` is set in `.env`
- Verify token is being sent in `Authorization: Bearer <token>` header
- Try logging out and logging in again

### Transactions fail
- MongoDB standalone instances don't support transactions
- Use MongoDB Atlas or run local MongoDB as a replica set

### TypeScript errors
- Run `npm install` to ensure all type definitions are installed
- Delete `node_modules` and `.next` folders, then reinstall

## 👨‍💻 Development

### Build for Production
```powershell
npm run build
npm start
```

### Linting
```powershell
npm run lint
```

## 📄 License

MIT

## 🙋 Questions or Issues?

This project was built as a technical challenge for ServiceHive's Full Stack Intern position. For questions, please contact the repository owner.

---

**Happy swapping! 🔄**
