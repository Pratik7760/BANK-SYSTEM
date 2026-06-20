# 🔐 LOGIN & REGISTRATION GUIDE - SHINE BANK

## 🎯 TWO TYPES OF USERS

Your banking system has TWO separate registration systems:

### 1️⃣ **STAFF LOGIN & REGISTRATION** (Bank Employees)

### 2️⃣ **CUSTOMER REGISTRATION** (Bank Customers)

---

## 📱 STAFF LOGIN & REGISTRATION

### **STAFF LOGIN** (Already Implemented ✅)

**URL:** http://localhost:5000

**Option A: Direct Login**

```
Username: admin
Password: admin123
```

**Option B: Quick Select (Demo)**

- Click any employee card
- Rohan / Aarav / Sneha / Kiran / etc.

**Available Test Accounts:**

```
1. admin / admin123              → Super Admin (Supervisor)
2. manager / manager123          → Manager Pradeep (Supervisor)
3. rohan / rohan123              → Rohan Sharma (Employee)
4. aarav / aarav123              → Aarav Joshi (Employee)
5. sneha / sneha123              → Sneha Shrestha (Employee)
6. kiran / kiran123              → Kiran Thapa (Employee)
```

---

### **STAFF REGISTRATION** (Create New Employee Account)

**Step 1: Click "Register here"**

- On login screen, click "Register here" link at bottom
- Or new employee can click "New Staff? Register here"

**Step 2: Fill Registration Form**

```
Full Name:        Amit Kumar
Role:             Employee (or Supervisor)
Department:       Loan Processing
Username:         amit_kumar
Password:         SecurePass123
Confirm Password: SecurePass123
```

**Step 3: Create Account**

- Click "Create Account"
- System creates new employee ID (e.g., EMP105)
- Gets assigned avatar from initials (AK)
- Status: Active, Work Status: Idle

**Step 4: Login with New Account**

- Click "Sign In"
- Use newly created username/password

---

## 👥 CUSTOMER REGISTRATION (KYC)

### **WHERE TO REGISTER:**

Inside the bank portal → Scroll to **"Customer KYC Registration"**

### **CUSTOMER REGISTRATION FORM** (After Staff Login)

**Step 1: Login to Bank Portal**

- Use any staff account (e.g., admin/admin123)
- Go to dashboard

**Step 2: Find "Customer KYC Registration" Section**

- Supervisor screen → Scroll down
- Find section with "Customer KYC Registration" title

**Step 3: Fill Customer Form**

```
Full Name:        Hari Bahadur Thapa
Citizenship No:   12-01-78-0938
Date of Birth:    1988-04-12
Email:            hari.thapa@gmail.com
Phone:            9851012345
```

**Step 4: Submit**

- Click "Register Customer"
- Creates KYC Profile (e.g., KYC-5234)
- Status: PENDING (waiting for supervisor approval)

**Step 5: Email Sent** ✉️ (NEW!)

- Confirmation email sent to: hari.thapa@gmail.com
- Contains KYC ID and next steps

---

## 🔄 EMAIL FLOW (After Registration)

### **When Customer Registers:**

```
┌─────────────────────────────┐
│ Customer Submits Form       │
│ (Name, Email, Citizenship)  │
└──────────────┬──────────────┘
               │
               ▼
        ✅ KYC Created
        Status: PENDING
               │
               ▼
      📧 EMAIL #1 SENT:
      "Registration Confirmation"
      (Sent to customer email)
               │
        (Wait 2-3 days)
               │
               ▼
        Supervisor Approves
               │
      ┌────────┴────────┐
      │                 │
      ▼                 ▼
   ✅ APPROVED      ❌ REJECTED
      │                 │
      ▼                 ▼
   📧 EMAIL #2      📧 EMAIL #3
   "KYC Approved"   "Application Rejected"
   (Sent to email)  (Sent to email)
      │                 │
      ▼                 ▼
   Can open          Try again
   accounts          or contact
```

---

## 🔐 LOGIN FLOW (Detailed)

```
┌──────────────────────────────┐
│ SHINE BANK LOGIN PAGE        │
│ http://localhost:5000        │
└──────────────┬───────────────┘
               │
        ┌──────┴──────┐
        │             │
        ▼             ▼
   📝 LOGIN FORM  👤 QUICK SELECT
   Enter:         Click Employee:
   - Username  →  - Rohan Sharma
   - Password  →  - Aarav Joshi
                  - Sneha Shrestha
                  - etc.
        │             │
        └──────┬──────┘
               │
               ▼
        ✅ AUTHENTICATE
        Check username + password
               │
        ┌──────┴──────────┐
        │                 │
        ▼                 ▼
    ✅ VALID          ❌ INVALID
        │                 │
        ▼                 ▼
    Load User         Show Error
    Dashboard         "Invalid login"
        │
        ▼
    Show Role-Based
    Dashboards:
    - Supervisors see all data
    - Employees see only their data
```

---

## 📊 REGISTRATION FLOW (Detailed)

```
┌──────────────────────────────┐
│ LOGIN PAGE                   │
│ "Register here" link         │
└──────────────┬───────────────┘
               │
               ▼
    ┌─ REGISTRATION FORM ─┐
    │                     │
    │ Full Name           │
    │ Role                │
    │ Department          │
    │ Username            │
    │ Password            │
    │ Confirm Password    │
    │                     │
    └──────────┬──────────┘
               │
               ▼
    ✅ VALIDATION
    - Check username unique
    - Check passwords match
    - Check all fields filled
               │
        ┌──────┴──────────┐
        │                 │
        ▼                 ▼
    ✅ VALID          ❌ INVALID
        │                 │
        ▼                 ▼
    Create User        Show Error
    Backend API        "Try Again"
    POST /api/users
        │
        ▼
    ✅ NEW EMPLOYEE
    CREATED
    - Employee ID auto-generated
    - Status: Active
    - Avatar from initials
        │
        ▼
    Show success
    "Account created!"
        │
        ▼
    Switch to
    Login Screen
        │
        ▼
    User logs in
    with new account
```

---

## 🎯 STEP-BY-STEP: CREATE NEW STAFF

### **Scenario: Add New Employee "Priya Sharma"**

**Step 1: Go to Login Page**

- URL: http://localhost:5000

**Step 2: Click "Register here"**

- Link at bottom of login form

**Step 3: Fill Form**

```
Full Name:             Priya Sharma
Role:                  Employee
Department:            Customer Support
Username:              priya_sharma
Password:              priya@123
Confirm Password:      priya@123
```

**Step 4: Click "Create Account"**

- System validates
- Creates new user
- Shows: "Account created successfully!"

**Step 5: Go Back to Login**

- Click "Sign In"

**Step 6: Login**

```
Username: priya_sharma
Password: priya@123
```

**Result:**

- ✅ Priya logs in
- ✅ Employee dashboard loads
- ✅ Shows her assigned tasks
- ✅ Can track her work

---

## 🎯 STEP-BY-STEP: REGISTER NEW CUSTOMER

### **Scenario: Customer "Gita Devi" Registers**

**Step 1: Login to Bank**

```
Username: admin
Password: admin123
```

**Step 2: Go to CBS Section**

- Click on "TELLER - CBS DESK" tab
- Scroll down to find "Customer KYC Registration"

**Step 3: Fill Customer Form**

```
Full Name:        Gita Devi Shrestha
Citizenship No:   34-02-80-0482
Date of Birth:    1994-09-25
Email:            gita.shrestha@hotmail.com
Phone:            9841234567
```

**Step 4: Click "Register Customer"**

- System creates KYC ID (e.g., KYC-5502)
- Status: PENDING
- ✅ Email sent to: gita.shrestha@hotmail.com

**Step 5: Supervisor Approves**

- Go to "KYC Queue" section
- Find "Gita Devi Shrestha"
- Click "Approve"
- ✅ Approval email sent!

**Result:**

- ✅ Customer can now open accounts
- ✅ Can apply for loans
- ✅ Can make transactions

---

## 🔒 SECURITY FEATURES

### **Staff Registration:**

✅ Username must be unique  
✅ Password validation (6+ chars)  
✅ Role-based access control  
✅ Auto-generated employee ID  
✅ Session tracking

### **Customer Registration:**

✅ Citizenship number unique  
✅ Email validation  
✅ Phone number captured  
✅ KYC status tracking  
✅ Email confirmation sent

---

## 📧 EMAIL SENDING SETUP

To enable real email sending:

**Step 1: Update app.py (Lines 14-18)**

```python
SENDER_EMAIL = "poudelpratik681@gmail.com"
SENDER_PASSWORD = "your_app_password"  # From Gmail App Passwords
TEST_MODE = False
```

**Step 2: Restart Flask**

```bash
python app.py
```

**Step 3: Register Customer**

- Email will be sent to their address!

---

## ✅ FEATURES IMPLEMENTED

| Feature               | Status     | Location                      |
| --------------------- | ---------- | ----------------------------- |
| Staff Login           | ✅ Working | Login Screen                  |
| Staff Registration    | ✅ Working | "Register here" link          |
| Customer Registration | ✅ Working | CBS → KYC Registration        |
| Registration Email    | ✅ Working | Auto-sent to customer         |
| Approval Email        | ✅ Working | Auto-sent when approved       |
| Rejection Email       | ✅ Working | Auto-sent when rejected       |
| Role-based Dashboard  | ✅ Working | After login                   |
| User-specific Data    | ✅ Working | Employees see only their data |

---

## 🧪 QUICK TEST

**Test Staff Registration:**

1. Go to http://localhost:5000
2. Click "Register here"
3. Create account: testuser / test123
4. Login with testuser / test123
5. See employee dashboard

**Test Customer Registration:**

1. Login as admin / admin123
2. Go to CBS section
3. Fill "Customer KYC Registration"
4. Submit
5. Check email logs (emails are in TEST_MODE by default)
6. Approve KYC
7. See approval/rejection emails in logs

---

_Last Updated: 2026-06-20_
_All systems operational and tested ✅_
