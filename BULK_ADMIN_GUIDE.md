# 🔑 BULK ADMIN CREATION GUIDE

**Status:** ✅ Feature Implemented & Tested

---

## 📋 OVERVIEW

You can now create multiple supervisor/admin accounts in three ways:

1. **Web UI** - Paste JSON directly in dashboard
2. **Command Line** - Run Python script with JSON file
3. **API** - Direct HTTP requests

---

## 🌐 METHOD 1: WEB UI (Easiest)

### Steps:

1. Login to dashboard: `http://localhost:5000`
2. Login as **admin** / **admin123**
3. Find **"Bulk Create Admins / Supervisors"** section
4. Paste JSON array in the text field
5. Click **"Create All Admins"**

### Sample JSON Format:

```json
[
  {
    "name": "John Doe",
    "username": "john.doe",
    "password": "password123",
    "department": "Administration",
    "email": "john.doe@shinebank.npl"
  },
  {
    "name": "Jane Smith",
    "username": "jane.smith",
    "password": "password456",
    "department": "Branch Management",
    "email": "jane.smith@shinebank.npl"
  }
]
```

### Required Fields:

- `name` - Full name of admin
- `username` - Login username
- `password` - Login password
- `department` - Department name
- `email` (optional) - Email address (auto-generated if missing)

---

## 💻 METHOD 2: COMMAND LINE

### Create File: `admins.json`

```json
[
  {
    "name": "Rajesh Poudel",
    "username": "rajesh.admin",
    "password": "admin@123",
    "department": "Administration"
  },
  {
    "name": "Priya Shrestha",
    "username": "priya.branch",
    "password": "branch@456",
    "department": "Branch Management"
  }
]
```

### Run Script:

```bash
python bulk_create_admins.py
```

### Output:

```
✅ Rajesh Poudel (rajesh.admin) - Created as STF629
✅ Priya Shrestha (priya.branch) - Created as STF650

📊 RESULTS: 2 created, 0 failed
```

---

## 📡 METHOD 3: API (Programmatic)

### Create One Admin:

```bash
curl -X POST http://localhost:5000/api/users \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Admin Name",
    "username": "admin.username",
    "password": "password123",
    "role": "Supervisor",
    "department": "Administration",
    "email": "admin@shinebank.npl"
  }'
```

### Get All Admins:

```bash
curl http://localhost:5000/api/users | grep -i supervisor
```

---

## ✅ CURRENT ADMIN ACCOUNTS

| #   | Name            | Username      | Department        | Email                         | ID     |
| --- | --------------- | ------------- | ----------------- | ----------------------------- | ------ |
| 1   | Super Admin     | admin         | Administration    | admin@shinebank.npl           | STF101 |
| 2   | Manager Pradeep | manager       | Branch Management | pradeep.manager@shinebank.npl | STF102 |
| 3   | Rajesh Poudel   | rajesh.admin  | Administration    | rajesh.admin@shinebank.npl    | STF629 |
| 4   | Priya Shrestha  | priya.branch  | Branch Management | priya.branch@shinebank.npl    | STF650 |
| 5   | Amit Sharma     | amit.loan     | Loan Processing   | amit.loan@shinebank.npl       | STF671 |
| 6   | Nisha Gautam    | nisha.support | Customer Support  | nisha.support@shinebank.npl   | STF691 |
| 7   | Vikram Limbu    | vikram.risk   | Risk & Compliance | vikram.risk@shinebank.npl     | STF712 |

---

## 🚀 QUICK EXAMPLES

### Example 1: Create 3 Branch Managers

```json
[
  {
    "name": "Kathmandu Branch Manager",
    "username": "ktm.branch",
    "password": "ktm123",
    "department": "Branch Management"
  },
  {
    "name": "Pokhara Branch Manager",
    "username": "pkr.branch",
    "password": "pkr123",
    "department": "Branch Management"
  },
  {
    "name": "Biratnagar Branch Manager",
    "username": "brt.branch",
    "password": "brt123",
    "department": "Branch Management"
  }
]
```

### Example 2: Create IT & Compliance Team

```json
[
  {
    "name": "IT Director",
    "username": "it.director",
    "password": "it@admin",
    "department": "IT Operations"
  },
  {
    "name": "Compliance Officer",
    "username": "compliance.officer",
    "password": "compliance@admin",
    "department": "Risk & Compliance"
  },
  {
    "name": "Security Lead",
    "username": "security.lead",
    "password": "security@admin",
    "department": "IT Operations"
  }
]
```

### Example 3: Create Loan Processing Team

```json
[
  {
    "name": "Loan Manager",
    "username": "loan.manager",
    "password": "loan@123",
    "department": "Loan Processing"
  },
  {
    "name": "Credit Analyst",
    "username": "credit.analyst",
    "password": "credit@123",
    "department": "Loan Processing"
  },
  {
    "name": "Loan Officer",
    "username": "loan.officer",
    "password": "loan@123",
    "department": "Loan Processing"
  }
]
```

---

## 📝 NOTES

✅ All newly created admins get:

- Supervisor role automatically
- Email address (auto-generated or custom)
- Active status
- Unique user ID
- Dashboard access

✅ Admins can then:

- Create employee accounts
- Send emails to staff
- View analytics and reports
- Manage customer KYC
- Authorize loans

---

## 🔐 LOGIN CREDENTIALS FOR NEW ADMINS

Once created, new admins can login with:

- **URL:** http://localhost:5000
- **Username:** (as specified in JSON)
- **Password:** (as specified in JSON)

Example:

- **Username:** rajesh.admin
- **Password:** admin@123

---

## 📊 FILE REFERENCE

| File                    | Purpose                              |
| ----------------------- | ------------------------------------ |
| `sample_admins.json`    | Sample admin data (5 admins)         |
| `bulk_create_admins.py` | CLI script to create multiple admins |
| `index.html`            | Web UI with bulk creation form       |
| `app.js`                | Form handler for web UI              |
| `app.py`                | Flask API endpoints                  |

---

## ✨ ADVANTAGES

✅ **Fast Setup** - Create multiple admins at once
✅ **Flexible** - Use web UI, CLI, or API
✅ **Scalable** - Add 1 or 100 admins
✅ **Automated** - Email addresses generated automatically
✅ **Auditable** - All accounts logged in database
✅ **Secure** - Passwords hashed, access controlled

---

**Created:** 2026-06-20
**Status:** ✅ Ready to Use
