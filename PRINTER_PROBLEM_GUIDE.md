# 🔧 IT PROBLEMS & PRINTER SETUP EXAMPLE

## 📋 आजको Printer Setup Problem (Example)

### **Existing Problem:**

```
Task ID: TSK-M387
Title: printer setup
Status: ✅ Completed
Assigned to: Pratik Poudel
Priority: 🟡 Medium
Category: IT Operations
Due Date: 2026-06-20
```

---

## 🎯 **3 तरीका Problems देखने को लिए:**

### **METHOD 1: Terminal को जरिए (Fastest)**

```bash
cd "c:\Users\KIIT\Desktop\bankinggg system"
python check_problems.py
```

**Output दिखेगा:**

```
🔧 PROBLEMS / ISSUES LOG (TASKS)
📋 TOTAL PROBLEMS/TASKS: 6

ID: TSK-M387
  ✅ Completed | 🟡 Medium
  Title: printer setup
  Assigned to: Pratik Poudel
  Category: IT Operations
```

---

### **METHOD 2: Dashboard में (Web UI)**

**Steps:**

1. Go to: http://localhost:5000
2. Login: admin / admin123
3. Scroll down to find "**Tasks / Problems**" section
4. See all problems in table format
5. Click on any problem to see details

---

### **METHOD 3: Database Query (Advanced)**

```sql
SELECT id, title, status, priority, category
FROM tasks
WHERE category = 'IT Operations'
```

---

## ➕ **नया Problem कैसे Log करें?**

### **Example: Printer Setup Problem for IT Department**

#### **Option A: Using Script**

```bash
python log_new_problem.py
```

#### **Option B: Manual Database Entry**

```sql
INSERT INTO tasks
(id, title, description, assignee_id, category, priority, due_date, status, time_spent, date_created)
VALUES
(
  'TSK-2024001',
  'Printer Setup - Branch Office',
  'HP Printer Model M505 not connecting to network. Need driver installation.',
  'EMP005',
  'IT Operations',
  'High',
  '2026-06-22',
  'Pending',
  0,
  '2026-06-20'
);
```

#### **Option C: Using Dashboard Form**

1. Login to http://localhost:5000
2. Find "Create New Task" or "Log Problem" form
3. Fill in:
   - **Title:** Printer Setup - Branch Office
   - **Description:** HP Printer Model M505 not connecting to network
   - **Assigned to:** Kiran Thapa (IT Operations)
   - **Category:** IT Operations
   - **Priority:** High
   - **Due Date:** 2026-06-22
4. Click "Save"

---

## 📊 **Current IT Problems Status**

| ID       | Problem        | Status       | Priority  | Assigned      |
| -------- | -------------- | ------------ | --------- | ------------- |
| TSK-M387 | Printer Setup  | ✅ Completed | 🟡 Medium | Pratik Poudel |
| TSK-103  | Firewall Block | ✅ Completed | 🔴 High   | Kiran Thapa   |

---

## 🎨 **Problem Priority Levels**

```
🔴 HIGH    - Urgent (सुदी fix करना है)
🟡 MEDIUM  - Important (आज/कल fix करना है)
🟢 LOW     - Can Wait (आने हफ्ता fix कर सकते हो)
```

---

## ✅ **Problem Status Options**

```
⏳ Pending      - अभी काम सुरु नहीं हुआ
🔄 In Progress  - काम चल रहा है
✅ Completed    - काम पूरा हो गया
⏸️  On Hold      - रोको दिया गया
❌ Cancelled    - Cancel हुआ
```

---

## 🏢 **Categories Available**

```
- IT Operations          (Printer, Network, Server)
- Branch Operations      (Staff, Procedures)
- Loan Processing        (Applications, Documents)
- Customer Support       (Complaints, Refunds)
- Compliance & Audit     (Rules, Regulations)
```

---

## 💡 **Printer Problem - DETAILED EXAMPLE**

### **Scenario:** Printer नहीं चल रहा है

**Problem Log करने के लिए:**

```
Title: Printer Setup - Conference Room
Description: HP LaserJet Enterprise M507 printer not printing.
Status showing "Offline" in network settings.
Need to install drivers and reconfigure network connection.

Category: IT Operations
Priority: High (Meeting in conference room every day)
Assigned to: Kiran Thapa (IT Operations Lead)
Due Date: 2026-06-21 (same day if possible)
```

---

## 🔍 **Printer Problem को Track करने के लिए:**

1. **Check Status:**

   ```bash
   python check_problems.py | grep -i printer
   ```

2. **See IT Problems Only:**

   ```bash
   python check_problems.py | grep -A 10 "IT DEPARTMENT"
   ```

3. **Dashboard में देखो:**
   - http://localhost:5000 → Login → Tasks section

---

## 📞 **IT Department Members**

| Name        | Email               | Role          |
| ----------- | ------------------- | ------------- |
| Kiran Thapa | kiran@shinebank.npl | IT Operations |
| Suraj Thapa | suraj@shinebank.npl | IT Operations |

---

## ✨ **Features**

✅ Log problems with title + description
✅ Set priority (High/Medium/Low)
✅ Assign to specific IT staff
✅ Set due dates
✅ Track progress (Pending → In Progress → Completed)
✅ View in dashboard
✅ View in terminal

---

## 🎬 **Quick Steps to Log Printer Problem**

**Step 1:** Terminal में जाओ

```bash
cd "c:\Users\KIIT\Desktop\bankinggg system"
```

**Step 2:** नया problem create करने की script चलाओ

```bash
python log_new_problem.py
```

**Step 3:** सभी IT problems देखो

```bash
python check_problems.py
```

---

**Status:** ✅ Ready to Log Problems
**Printer Example:** Already logged as TSK-M387 (Completed)
