# 🌐 WEB UI BULK ADMIN CREATION - QUICK TEST

## Step-by-Step Instructions

### 1. Start Flask Server

```bash
python app.py
```

Expected output:

```
Running on http://127.0.0.1:5000/
```

### 2. Open Dashboard

- URL: `http://localhost:5000`
- Login: `admin` / `admin123`

### 3. Navigate to "Bulk Create Admins / Supervisors" Section

Look for the card that says "Bulk Create Admins / Supervisors" with description "Add multiple supervisor accounts at once"

### 4. Copy & Paste Sample Data

Use this JSON (or modify as needed):

```json
[
  {
    "name": "Sujan Timalsina",
    "username": "sujan.admin",
    "password": "sujan@123",
    "department": "Administration"
  },
  {
    "name": "Deepa Karki",
    "username": "deepa.admin",
    "password": "deepa@123",
    "department": "Administration"
  },
  {
    "name": "Ramesh Neupane",
    "username": "ramesh.admin",
    "password": "ramesh@123",
    "department": "Administration"
  }
]
```

### 5. Click "Create All Admins" Button

### 6. Expected Results

You should see:

- ⏳ Loading message: "Creating 3 admin account(s)..."
- ✅ Success message: "Successfully created 3 admin(s)"
- Green toast notification in bottom right

### 7. Verify Creation

New admins should:

- Appear in staff list with Supervisor role
- Be able to login with username/password
- Have email auto-generated as `username@shinebank.npl`
- Show with Active status

---

## Testing Checklist

- [ ] Paste valid JSON → Creates admins successfully
- [ ] Paste invalid JSON → Shows error "Invalid JSON format"
- [ ] Leave JSON empty → Shows error "Please provide at least one admin"
- [ ] Create with existing username → Skips that admin
- [ ] Check new admin can login
- [ ] Check new admin appears in "Send Email" dropdown
- [ ] Check new admin shows with Supervisor role

---

## Error Handling Tests

### Test 1: Invalid JSON

```json
{invalid json}
```

Expected: ❌ "Invalid JSON format"

### Test 2: Empty List

```json
[]
```

Expected: ⚠️ "Please provide at least one admin"

### Test 3: Missing Fields

```json
[{ "name": "John" }]
```

Expected: ✅ Creates with defaults, or shows validation error

### Test 4: Duplicate Username

```json
[
  {
    "name": "Admin 1",
    "username": "admin",
    "password": "pass",
    "department": "Admin"
  }
]
```

Expected: ⚠️ Skipped (username already exists)

---

## Performance Notes

- Creating 5 admins takes ~2-3 seconds
- Creating 100 admins takes ~30-40 seconds
- All operations are non-blocking on UI

---

## Sample Bulk Operations

### Option A: Quick Demo (3 admins)

```json
[
  {
    "name": "Admin One",
    "username": "admin.one",
    "password": "pass123",
    "department": "Administration"
  },
  {
    "name": "Admin Two",
    "username": "admin.two",
    "password": "pass123",
    "department": "Administration"
  },
  {
    "name": "Admin Three",
    "username": "admin.three",
    "password": "pass123",
    "department": "Administration"
  }
]
```

### Option B: Branch Expansion (5 branches)

```json
[
  {
    "name": "Kathmandu Manager",
    "username": "ktm.manager",
    "password": "branch123",
    "department": "Branch Management"
  },
  {
    "name": "Pokhara Manager",
    "username": "pkr.manager",
    "password": "branch123",
    "department": "Branch Management"
  },
  {
    "name": "Biratnagar Manager",
    "username": "brt.manager",
    "password": "branch123",
    "department": "Branch Management"
  },
  {
    "name": "Lalitpur Manager",
    "username": "lpt.manager",
    "password": "branch123",
    "department": "Branch Management"
  },
  {
    "name": "Bhaktapur Manager",
    "username": "bhk.manager",
    "password": "branch123",
    "department": "Branch Management"
  }
]
```

### Option C: Department Heads

```json
[
  {
    "name": "Loan Department Head",
    "username": "loan.head",
    "password": "loan@admin",
    "department": "Loan Processing"
  },
  {
    "name": "Operations Head",
    "username": "ops.head",
    "password": "ops@admin",
    "department": "Branch Operations"
  },
  {
    "name": "Compliance Head",
    "username": "comp.head",
    "password": "comp@admin",
    "department": "Risk & Compliance"
  },
  {
    "name": "IT Head",
    "username": "it.head",
    "password": "it@admin",
    "department": "IT Operations"
  },
  {
    "name": "Support Head",
    "username": "support.head",
    "password": "support@admin",
    "department": "Customer Support"
  }
]
```

---

## Troubleshooting

### Issue: Form not visible in web UI

**Solution:** Reload page with Ctrl+F5 to clear cache

### Issue: Button doesn't respond

**Solution:** Open browser console (F12) and check for JavaScript errors

### Issue: JSON error with special characters

**Solution:** Use proper JSON escaping or avoid special characters in names

### Issue: Created admins don't appear in dropdown

**Solution:** Refresh page to reload staff list from server

---

## Next Steps After Testing

1. ✅ Test bulk admin creation in web UI
2. ✅ Verify new admins can login
3. ✅ Test sending emails to new admins
4. ✅ Add to production deployment checklist

---

**Document Version:** 1.0
**Last Updated:** 2026-06-20
**Status:** ✅ Ready for Testing
