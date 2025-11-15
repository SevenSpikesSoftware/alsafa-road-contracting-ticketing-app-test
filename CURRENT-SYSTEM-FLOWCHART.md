# AL-SAFA ROAD CONTRACTING - CURRENT TICKETING SYSTEM FLOWCHART

## 🎯 COMPLETE VISUAL WORKFLOW DOCUMENTATION

```
═══════════════════════════════════════════════════════════════════════════════════
                        AL-SAFA ROAD CONTRACTING TICKETING SYSTEM
                              CURRENT SYSTEM FLOWCHART
═══════════════════════════════════════════════════════════════════════════════════

                              📋 SYSTEM OVERVIEW

    ┌─────────────────────────────────────────────────────────────────────────────────┐
    │                              ROLE HIERARCHY                                     │
    ├─────────────────────────────────────────────────────────────────────────────────┤
    │        👤 USER              🔧 ENGINEER              ⚡ ADMIN                   │
    │        Level 1              Level 2                  Level 3                   │
    │                                                                                 │
    │   • Create own tickets      • View all tickets       • Full system access     │
    │   • View own tickets        • Update status/progress • View/edit all tickets  │
    │   • Edit own tickets        • Assign tickets         • Delete any ticket      │
    │   • Delete own drafts       • Cannot delete          • User management        │
    └─────────────────────────────────────────────────────────────────────────────────┘

                          🔐 AUTHENTICATION & AUTHORIZATION FLOW

                    ┌─────────────────────────────────┐
                    │       SYSTEM ACCESS             │
                    │                                 │
                    │  User attempts to access        │
                    │  protected resource             │
                    └─────────────┬───────────────────┘
                                  │
                                  ▼
                    ┌─────────────────────────────────┐
                    │     AUTHENTICATION CHECK        │
                    │                                 │
                    │  JWT Token in HTTP-only         │
                    │  cookie verified?               │
                    └─────────┬──────────┬────────────┘
                             │ NO       │ YES
                             ▼          ▼
                ┌─────────────────┐   ┌─────────────────────┐
                │   REDIRECT TO   │   │   ROLE-BASED        │
                │   LOGIN PAGE    │   │   AUTHORIZATION     │
                │                 │   │                     │
                │ /login          │   │ Check user.role     │
                └─────────────────┘   └─────────┬───────────┘
                                               │
                                               ▼
                ┌─────────────────────────────────────────────────────────────────┐
                │                    ROLE PERMISSION MATRIX                       │
                ├─────────────────┬─────────────────┬─────────────────┬───────────┤
                │    ACTION       │      USER       │    ENGINEER     │   ADMIN   │
                ├─────────────────┼─────────────────┼─────────────────┼───────────┤
                │ Create Ticket   │       ✅        │       ✅        │     ✅    │
                │ View Own        │       ✅        │       ✅        │     ✅    │
                │ View All        │       ❌        │       ✅        │     ✅    │
                │ Edit Own        │       ✅        │       ✅        │     ✅    │
                │ Edit All        │       ❌        │    Status/Prog  │     ✅    │
                │ Delete Own      │   Draft Only    │       ❌        │     ✅    │
                │ Delete All      │       ❌        │       ❌        │     ✅    │
                │ Assign Tickets  │       ❌        │       ✅        │     ✅    │
                └─────────────────┴─────────────────┴─────────────────┴───────────┘

                              📝 TICKET CREATION WORKFLOW

    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
    │   STEP 1    │    │   STEP 2    │    │   STEP 3    │    │   STEP 4    │
    │             │    │             │    │             │    │             │
    │ 🌐 ACCESS   │───▶│ 📝 FORM     │───▶│ ✅ CREATE   │───▶│ 📋 VIEW     │
    │  FORM       │    │ VALIDATION  │    │  TICKET     │    │ DASHBOARD   │
    │             │    │             │    │             │    │             │
    └─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
           │                   │                   │                   │
           ▼                   ▼                   ▼                   ▼
    • Navigate to       • Required Fields   • POST /api/Tickets • Redirect to
      /TicketPage/new     - Title            • Store in MongoDB   main dashboard
    • Check Auth          - Description      • Set createdBy     • Show new ticket
    • Load TicketForm     - Category         • Auto-timestamp    • Update UI
                          - Priority         • Generate ID
                          - Country/Location

                              🔄 TICKET MANAGEMENT LIFECYCLE

                                   ┌─────────────────┐
                                   │   NEW TICKET    │
                                   │    CREATED      │
                                   │                 │
                                   │ Status: Draft   │
                                   │ Progress: 0%    │
                                   └─────────┬───────┘
                                            │
                          ┌─────────────────┼─────────────────┐
                          │                 │                 │
                          ▼                 ▼                 ▼
                ┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
                │   👤 USER       │ │   🔧 ENGINEER   │ │   ⚡ ADMIN      │
                │   ACTIONS       │ │   ACTIONS       │ │   ACTIONS       │
                │                 │ │                 │ │                 │
                │ • Edit details  │ │ • View ticket   │ │ • Full control  │
                │ • Update info   │ │ • Update status │ │ • Edit anything │
                │ • Delete draft  │ │ • Set progress  │ │ • Delete ticket │
                │                 │ │ • Assign to     │ │ • Reassign      │
                └─────────────────┘ └─────────────────┘ └─────────────────┘
                          │                 │                 │
                          ▼                 ▼                 ▼
                ┌─────────────────────────────────────────────────────────────────┐
                │                     STATUS PROGRESSION                          │
                │                                                                 │
                │ Draft ──▶ Not Started ──▶ In Progress ──▶ Completed ──▶ Closed │
                │   ▲                          │                                  │
                │   └─────────── On Hold ──────┘                                  │
                └─────────────────────────────────────────────────────────────────┘

                            🔍 TICKET VIEWING & FILTERING WORKFLOW

                    ┌─────────────────────────────────┐
                    │       DASHBOARD ACCESS          │
                    │                                 │
                    │  User logs in and navigates     │
                    │  to main dashboard (/)          │
                    └─────────────┬───────────────────┘
                                  │
                                  ▼
                    ┌─────────────────────────────────┐
                    │       ROLE-BASED QUERY          │
                    │                                 │
                    │  GET /api/Tickets               │
                    │  Check user.role                │
                    └─────────────┬───────────────────┘
                                  │
                ┌─────────────────┼─────────────────┐
                │                 │                 │
                ▼                 ▼                 ▼
    ┌─────────────────┐ ┌─────────────────┐ ┌─────────────────┐
    │   👤 USER       │ │   🔧 ENGINEER   │ │   ⚡ ADMIN      │
    │   VIEW          │ │   VIEW          │ │   VIEW          │
    │                 │ │                 │ │                 │
    │ • Own tickets   │ │ • All tickets   │ │ • All tickets   │
    │   only          │ │ • Creator names │ │ • Full details  │
    │ • Full details  │ │ • No emails     │ │ • All emails    │
    │ • Email visible │ │                 │ │ • Admin panel   │
    └─────────────────┘ └─────────────────┘ └─────────────────┘
           │                   │                   │
           ▼                   ▼                   ▼
    ┌─────────────────────────────────────────────────────────┐
    │                TICKET DISPLAY GRID                      │
    │                                                         │
    │  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐       │
    │  │ TicketCard  │ │ TicketCard  │ │ TicketCard  │       │
    │  │             │ │             │ │             │       │
    │  │ • Title     │ │ • Priority  │ │ • Status    │       │
    │  │ • Category  │ │ • Progress  │ │ • Actions   │       │
    │  │ • Location  │ │ • Creator   │ │ • Edit/Del  │       │
    │  └─────────────┘ └─────────────┘ └─────────────┘       │
    └─────────────────────────────────────────────────────────┘

                           ✏️ TICKET EDITING WORKFLOW

                    ┌─────────────────────────────────┐
                    │       EDIT ATTEMPT              │
                    │                                 │
                    │  User clicks edit button       │
                    │  on TicketCard                  │
                    └─────────────┬───────────────────┘
                                  │
                                  ▼
                    ┌─────────────────────────────────┐
                    │       PERMISSION CHECK          │
                    │                                 │
                    │  canEditTicket() validation     │
                    │  in AuthContext                 │
                    └─────────┬──────────┬────────────┘
                             │ DENIED   │ ALLOWED
                             ▼          ▼
                ┌─────────────────┐   ┌─────────────────────┐
                │   ACCESS        │   │   LOAD EDIT         │
                │   DENIED        │   │   FORM              │
                │                 │   │                     │
                │ No edit button  │   │ /TicketPage/[id]    │
                │ shown           │   │ EDITMODE = true     │
                └─────────────────┘   └─────────┬───────────┘
                                               │
                                               ▼
                ┌─────────────────────────────────────────────────────────────────┐
                │                    ROLE-BASED FIELD ACCESS                      │
                ├─────────────────┬─────────────────┬─────────────────┬───────────┤
                │    FIELD        │      USER       │    ENGINEER     │   ADMIN   │
                ├─────────────────┼─────────────────┼─────────────────┼───────────┤
                │ Title           │    ✅ (Own)     │       ❌        │     ✅    │
                │ Description     │    ✅ (Own)     │       ❌        │     ✅    │
                │ Category        │    ✅ (Own)     │       ❌        │     ✅    │
                │ Priority        │       ❌        │       ❌        │     ✅    │
                │ Status          │       ❌        │       ✅        │     ✅    │
                │ Progress        │       ❌        │       ✅        │     ✅    │
                │ Country/Location│    ✅ (Own)     │       ❌        │     ✅    │
                │ Assignment      │       ❌        │       ✅        │     ✅    │
                └─────────────────┴─────────────────┴─────────────────┴───────────┘
                                               │
                                               ▼
                                ┌─────────────────────────┐
                                │    FORM SUBMISSION      │
                                │                         │
                                │ PUT /api/Tickets/[id]   │
                                │ Server-side validation  │
                                │ Role-based field check  │
                                └─────────────────────────┘

                           🗑️ TICKET DELETION WORKFLOW

                    ┌─────────────────────────────────┐
                    │       DELETE ATTEMPT            │
                    │                                 │
                    │  User clicks delete button     │
                    │  (trash icon)                   │
                    └─────────────┬───────────────────┘
                                  │
                                  ▼
                    ┌─────────────────────────────────┐
                    │       PERMISSION CHECK          │
                    │                                 │
                    │  canDeleteTicket() validation   │
                    │  in AuthContext                 │
                    └─────────┬──────────┬────────────┘
                             │ DENIED   │ ALLOWED
                             ▼          ▼
                ┌─────────────────┐   ┌─────────────────────┐
                │   NO DELETE     │   │   DELETE            │
                │   BUTTON        │   │   CONFIRMATION      │
                │                 │   │                     │
                │ Button hidden   │   │ Show DeleteBlock    │
                │ in TicketCard   │   │ component           │
                └─────────────────┘   └─────────┬───────────┘
                                               │
                                               ▼
                ┌─────────────────────────────────────────────────────────────────┐
                │                    DELETION CONDITIONS                          │
                │                                                                 │
                │  👤 USER: Can delete own tickets (if createdBy matches)        │
                │  🔧 ENGINEER: Cannot delete any tickets                        │
                │  ⚡ ADMIN: Can delete any ticket                               │
                │                                                                 │
                │  Server validates:                                             │
                │  • User authentication                                         │
                │  • Ownership or admin role                                     │
                │  • Ticket exists                                               │
                └─────────────────────────────────────────────────────────────────┘
                                               │
                                               ▼
                                ┌─────────────────────────┐
                                │    PERMANENT DELETE     │
                                │                         │
                                │ DELETE /api/Tickets/[id]│
                                │ Remove from MongoDB     │
                                │ Redirect to dashboard   │
                                └─────────────────────────┘

                            🏢 COUNTRY & LOCATION HANDLING

                    ┌─────────────────────────────────┐
                    │       LOCATION SELECTION        │
                    │                                 │
                    │  User creating/editing ticket   │
                    │  in TicketForm                  │
                    └─────────────┬───────────────────┘
                                  │
                                  ▼
                    ┌─────────────────────────────────┐
                    │       CASCADING DROPDOWNS       │
                    │                                 │
                    │  1. Select Country first        │
                    │  2. Location options filter     │
                    └─────────────┬───────────────────┘
                                  │
                                  ▼
                ┌─────────────────────────────────────────────────────────────────┐
                │                     COUNTRY OPTIONS                             │
                │                                                                 │
                │  UAE | Saudi Arabia | Qatar | Kuwait | Bahrain | Oman          │
                │  Jordan | Lebanon | Egypt | Other                              │
                └─────────────────────┬───────────────────────────────────────────┘
                                     │
                                     ▼
                ┌─────────────────────────────────────────────────────────────────┐
                │                   LOCATION BY COUNTRY                           │
                │                                                                 │
                │  UAE: Abu Dhabi, Dubai, Sharjah, Ajman, etc.                  │
                │  Saudi Arabia: Riyadh, Jeddah, Dammam, etc.                   │
                │  Qatar: Doha, Al Rayyan, Al Wakrah, etc.                      │
                │  [Dynamic filtering based on country selection]                │
                └─────────────────────────────────────────────────────────────────┘

                              🔄 API ENDPOINT FLOWS

    ┌─────────────────────────────────────────────────────────────────────────────────┐
    │                              API ROUTES OVERVIEW                                │
    ├─────────────────────────────────────────────────────────────────────────────────┤
    │                                                                                 │
    │  📝 TICKET OPERATIONS                                                          │
    │  ┌─────────────────────────────────────────────────────────────────────────┐   │
    │  │  POST /api/Tickets                                                      │   │
    │  │  • Create new ticket                                                    │   │
    │  │  • Requires authentication                                              │   │
    │  │  • Sets createdBy to current user                                       │   │
    │  │  • Validates required fields                                            │   │
    │  └─────────────────────────────────────────────────────────────────────────┘   │
    │                                                                                 │
    │  ┌─────────────────────────────────────────────────────────────────────────┐   │
    │  │  GET /api/Tickets                                                       │   │
    │  │  • Fetch tickets based on user role                                     │   │
    │  │  • USER: Only own tickets                                               │   │
    │  │  • ENGINEER: All tickets (limited fields)                               │   │
    │  │  • ADMIN: All tickets (full access)                                     │   │
    │  └─────────────────────────────────────────────────────────────────────────┘   │
    │                                                                                 │
    │  ┌─────────────────────────────────────────────────────────────────────────┐   │
    │  │  GET /api/Tickets/[id]                                                  │   │
    │  │  • Fetch specific ticket                                                │   │
    │  │  • Role-based access control                                            │   │
    │  │  • Population of user references                                        │   │
    │  └─────────────────────────────────────────────────────────────────────────┘   │
    │                                                                                 │
    │  ┌─────────────────────────────────────────────────────────────────────────┐   │
    │  │  PUT /api/Tickets/[id]                                                  │   │
    │  │  • Update ticket with role restrictions                                 │   │
    │  │  • Field-level permissions enforced                                     │   │
    │  │  • Validation and error handling                                        │   │
    │  └─────────────────────────────────────────────────────────────────────────┘   │
    │                                                                                 │
    │  ┌─────────────────────────────────────────────────────────────────────────┐   │
    │  │  DELETE /api/Tickets/[id]                                               │   │
    │  │  • Delete ticket with ownership check                                   │   │
    │  │  • ADMIN: Can delete any                                                │   │
    │  │  • USER: Only own tickets                                               │   │
    │  └─────────────────────────────────────────────────────────────────────────┘   │
    │                                                                                 │
    │  🔐 AUTHENTICATION OPERATIONS                                                  │
    │  ┌─────────────────────────────────────────────────────────────────────────┐   │
    │  │  POST /api/auth/login                                                   │   │
    │  │  • Email/password authentication                                        │   │
    │  │  • JWT token generation                                                 │   │
    │  │  • HTTP-only cookie setting                                             │   │
    │  └─────────────────────────────────────────────────────────────────────────┘   │
    │                                                                                 │
    │  ┌─────────────────────────────────────────────────────────────────────────┐   │
    │  │  POST /api/auth/register                                                │   │
    │  │  • New user creation                                                    │   │
    │  │  • Password hashing                                                     │   │
    │  │  • Role assignment                                                      │   │
    │  └─────────────────────────────────────────────────────────────────────────┘   │
    │                                                                                 │
    │  ┌─────────────────────────────────────────────────────────────────────────┐   │
    │  │  GET /api/auth/me                                                       │   │
    │  │  • Current user info                                                    │   │
    │  │  • Token validation                                                     │   │
    │  └─────────────────────────────────────────────────────────────────────────┘   │
    │                                                                                 │
    │  ┌─────────────────────────────────────────────────────────────────────────┐   │
    │  │  POST /api/auth/logout                                                  │   │
    │  │  • Clear authentication cookie                                          │   │
    │  │  • Session termination                                                  │   │
    │  └─────────────────────────────────────────────────────────────────────────┘   │
    └─────────────────────────────────────────────────────────────────────────────────┘

                           🎨 UI COMPONENT INTERACTION FLOW

                    ┌────────────────────────────────────────────────────────────┐
                    │                    COMPONENT HIERARCHY                     │
                    │                                                            │
                    │  📱 App Layout (layout.js)                                │
                    │  ├── 🧭 Nav Component                                     │
                    │  │   ├── User Info Display                               │
                    │  │   ├── Role Badge                                       │
                    │  │   └── Logout Button                                    │
                    │  └── 📄 Page Content                                      │
                    │      ├── 📋 Dashboard (page.js)                          │
                    │      │   └── 🎯 DashboardContent                          │
                    │      │       └── Multiple TicketCard                      │
                    │      ├── 📝 TicketForm (TicketPage/new or [id])          │
                    │      └── 🔍 Individual Ticket View (TicketPage/[id])      │
                    └────────────────────────────────────────────────────────────┘
                                               │
                                               ▼
                    ┌────────────────────────────────────────────────────────────┐
                    │                   STATE MANAGEMENT                        │
                    │                                                            │
                    │  🔐 AuthContext                                           │
                    │  ├── User authentication state                            │
                    │  ├── Role-based permissions                               │
                    │  ├── Login/logout functions                               │
                    │  └── Permission check methods                             │
                    │                                                            │
                    │  🎫 TicketService                                         │
                    │  ├── API call abstractions                                │
                    │  ├── Error handling                                       │
                    │  └── CRUD operations                                       │
                    └────────────────────────────────────────────────────────────┘

                          🔍 DETAILED PERMISSION DECISION TREE

                                ┌─────────────────┐
                                │   USER ACTION   │
                                │    REQUEST      │
                                └─────────┬───────┘
                                         │
                                         ▼
                            ┌─────────────────────────┐
                            │   AUTHENTICATION        │
                            │       CHECK             │
                            │                         │
                            │  JWT Token Valid?       │
                            └─────────┬──────┬────────┘
                                     │ NO   │ YES
                                     ▼      ▼
                        ┌─────────────┐    ┌─────────────────┐
                        │  REDIRECT   │    │   GET USER      │
                        │  TO LOGIN   │    │     ROLE        │
                        └─────────────┘    └─────────┬───────┘
                                                    │
                                          ┌─────────┼─────────┐
                                          │         │         │
                                          ▼         ▼         ▼
                                    ┌─────────┐ ┌─────────┐ ┌─────────┐
                                    │  USER   │ │ENGINEER │ │ ADMIN   │
                                    │ Level 1 │ │ Level 2 │ │ Level 3 │
                                    └─────────┘ └─────────┘ └─────────┘
                                          │         │         │
                                          ▼         ▼         ▼
                          ┌─────────────────────────────────────────────────────┐
                          │              ACTION AUTHORIZATION                   │
                          │                                                     │
                          │  VIEW TICKETS:                                      │
                          │  • USER: Own tickets only (createdBy check)        │
                          │  • ENGINEER: All tickets                           │
                          │  • ADMIN: All tickets                              │
                          │                                                     │
                          │  EDIT TICKETS:                                      │
                          │  • USER: Own tickets, limited fields               │
                          │  • ENGINEER: All tickets, status/progress only     │
                          │  • ADMIN: All tickets, all fields                  │
                          │                                                     │
                          │  DELETE TICKETS:                                    │
                          │  • USER: Own tickets only                          │
                          │  • ENGINEER: No delete permission                  │
                          │  • ADMIN: Any ticket                               │
                          └─────────────────────────────────────────────────────┘

                              📊 CURRENT SYSTEM DATA FLOW

    Client Side                    Server Side                    Database
    ┌─────────────┐               ┌─────────────┐               ┌─────────────┐
    │             │               │             │               │             │
    │ 🌐 Browser  │◀─────────────▶│ 🚀 Next.js  │◀─────────────▶│ 🍃 MongoDB  │
    │             │   HTTP/JSON   │   API       │   Mongoose    │   Atlas     │
    │             │               │             │               │             │
    └─────────────┘               └─────────────┘               └─────────────┘
           │                             │                             │
           ▼                             ▼                             ▼
    • React Components          • Route Handlers           • users collection
    • AuthContext State         • Authentication           • tickets collection
    • Form Submissions          • Authorization            • Relationships
    • User Interactions         • Data Validation          • Indexes
    • Local State              • Error Handling           • Queries

                                   🔄 Request Flow:

    1. User Interaction ──▶ 2. API Call ──▶ 3. Auth Check ──▶ 4. Role Check
           ▲                        │              │               │
           │                        ▼              ▼               ▼
    8. UI Update ◀── 7. JSON Response ◀── 6. Send Response ◀── 5. DB Operation

                            🎯 SYSTEM STRENGTHS & FEATURES

    ✅ AUTHENTICATION & SECURITY
    • JWT tokens with HTTP-only cookies (XSS protection)
    • Bcrypt password hashing (14 rounds)
    • Role-based access control (RBAC)
    • Server-side authorization on all endpoints
    • CORS middleware for cross-origin requests

    ✅ USER EXPERIENCE
    • Responsive design with Tailwind CSS
    • Real-time form validation
    • Progressive loading states
    • Intuitive role-based UI
    • Clean, professional interface

    ✅ DATA INTEGRITY
    • MongoDB with Mongoose ODM
    • Schema validation
    • Referential integrity with populate()
    • Proper error handling
    • Data sanitization

    ✅ SCALABILITY FEATURES
    • Next.js App Router architecture
    • API route organization
    • Modular component structure
    • Context-based state management
    • Service layer abstraction

                              🔮 SYSTEM ARCHITECTURE

    ┌─────────────────────────────────────────────────────────────────────────────────┐
    │                            FRONTEND LAYER                                       │
    │                                                                                 │
    │  📱 Next.js App Router                                                         │
    │  ├── app/                                                                      │
    │  │   ├── layout.js (Global layout with Nav)                                   │
    │  │   ├── page.js (Dashboard with DashboardContent)                            │
    │  │   ├── login/page.js (LoginForm)                                            │
    │  │   ├── register/page.js (Registration)                                      │
    │  │   └── TicketPage/                                                          │
    │  │       ├── new/page.js (Create ticket)                                      │
    │  │       └── [id]/page.js (View/edit ticket)                                  │
    │  ├── (component)/                                                              │
    │  │   ├── Nav.jsx (Navigation with role display)                               │
    │  │   ├── TicketCard.jsx (Individual ticket display)                           │
    │  │   ├── TicketForm.jsx (Create/edit form)                                    │
    │  │   ├── DashboardContent.jsx (Ticket grid)                                   │
    │  │   └── DeleteBlock.jsx (Delete confirmation)                                │
    │  └── contexts/                                                                 │
    │      └── AuthContext.js (Global auth state)                                   │
    └─────────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────────────────────────────────────┐
    │                             API LAYER                                          │
    │                                                                                 │
    │  🚀 Next.js API Routes                                                         │
    │  ├── app/api/                                                                  │
    │  │   ├── auth/                                                                 │
    │  │   │   ├── login/route.js (Authentication)                                   │
    │  │   │   ├── register/route.js (User creation)                                 │
    │  │   │   ├── logout/route.js (Session cleanup)                                 │
    │  │   │   └── me/route.js (Current user info)                                   │
    │  │   └── Tickets/                                                              │
    │  │       ├── route.js (GET all, POST create)                                   │
    │  │       └── [id]/route.js (GET, PUT, DELETE by ID)                           │
    │  ├── services/                                                                 │
    │  │   └── ticketService.js (API call abstraction)                               │
    │  └── libs/                                                                     │
    │      ├── authMiddleware.js (JWT validation)                                    │
    │      └── mongodb.js (Database connection)                                      │
    └─────────────────────────────────────────────────────────────────────────────────┘

    ┌─────────────────────────────────────────────────────────────────────────────────┐
    │                           DATA LAYER                                           │
    │                                                                                 │
    │  🍃 MongoDB Atlas                                                              │
    │  ├── users collection                                                          │
    │  │   ├── _id (ObjectId)                                                        │
    │  │   ├── name (String)                                                         │
    │  │   ├── email (String, unique)                                                │
    │  │   ├── password (String, hashed)                                             │
    │  │   ├── role (enum: user/engineer/admin)                                      │
    │  │   ├── active (Boolean)                                                      │
    │  │   └── timestamps                                                            │
    │  └── tickets collection                                                        │
    │      ├── _id (ObjectId)                                                        │
    │      ├── title, description, category                                          │
    │      ├── priority, progress, status                                            │
    │      ├── country, location                                                     │
    │      ├── createdBy (ref: User)                                                 │
    │      ├── assignedTo (ref: User)                                                │
    │      ├── active (Boolean)                                                      │
    │      └── timestamps                                                            │
    └─────────────────────────────────────────────────────────────────────────────────┘

═══════════════════════════════════════════════════════════════════════════════════
                            🎯 CURRENT SYSTEM SUMMARY
═══════════════════════════════════════════════════════════════════════════════════

IMPLEMENTED FEATURES:
✅ Three-tier role system (User, Engineer, Admin)
✅ JWT-based authentication with HTTP-only cookies
✅ Role-based API access control
✅ Complete CRUD operations for tickets
✅ Cascading country/location dropdowns
✅ Responsive UI with Tailwind CSS
✅ MongoDB integration with Mongoose
✅ Client-side route protection
✅ Form validation and error handling
✅ User-friendly dashboard interface

CURRENT USER ACCOUNTS:
• admin@alsafa.com / password123 (Admin)
• Emmanuel.Lim@alsafa.com / password123 (Admin)
• Sam.Carter@alsafa.com / password123 (Admin)
• engineer@alsafa.com / password123 (Engineer)
• user@alsafa.com / password123 (User)

TECHNOLOGY STACK:
• Frontend: Next.js 16, React, Tailwind CSS
• Backend: Next.js API Routes, Node.js
• Database: MongoDB Atlas with Mongoose
• Authentication: JWT, bcryptjs
• Icons: FontAwesome
• Deployment: Vercel-ready

═══════════════════════════════════════════════════════════════════════════════════
                   AL-SAFA ROAD CONTRACTING TICKETING SYSTEM
                            CURRENT SYSTEM FLOWCHART v2.0
═══════════════════════════════════════════════════════════════════════════════════
```
