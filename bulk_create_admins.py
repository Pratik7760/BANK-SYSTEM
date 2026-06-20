import urllib.request
import json

print("=" * 80)
print("🔑 BULK ADMIN CREATION TEST")
print("=" * 80)

# Read sample admins
with open("sample_admins.json", "r") as f:
    admins = json.load(f)

print(f"\n📋 Found {len(admins)} admin accounts to create:")
for i, admin in enumerate(admins, 1):
    print(f"  {i}. {admin['name']} ({admin['username']})")

# Create each admin
url = "http://localhost:5000/api/users"
created_count = 0
failed_count = 0

print("\n⏳ Creating admin accounts...\n")

for admin in admins:
    payload = {
        "name": admin["name"],
        "username": admin["username"],
        "password": admin["password"],
        "role": "Supervisor",
        "department": admin["department"],
        "email": admin.get("email", f"{admin['username']}@shinebank.npl")
    }
    
    try:
        data = json.dumps(payload).encode('utf-8')
        req = urllib.request.Request(url, data=data, headers={'Content-Type': 'application/json'}, method='POST')
        
        with urllib.request.urlopen(req) as response:
            response_data = json.loads(response.read().decode('utf-8'))
            if response_data.get('success'):
                print(f"✅ {admin['name']} ({admin['username']}) - Created as {response_data.get('user_id')}")
                created_count += 1
            else:
                print(f"❌ {admin['name']} ({admin['username']}) - {response_data.get('message')}")
                failed_count += 1
    except Exception as e:
        print(f"❌ {admin['name']} ({admin['username']}) - Error: {str(e)}")
        failed_count += 1

print("\n" + "=" * 80)
print(f"📊 RESULTS: {created_count} created, {failed_count} failed")
print("=" * 80)

# Show all supervisors
print("\n🔍 All Supervisors in System:\n")
url_get = "http://localhost:5000/api/users"
try:
    with urllib.request.urlopen(url_get) as response:
        users = json.loads(response.read().decode('utf-8'))
        supervisors = [u for u in users if u['role'] == 'Supervisor']
        for i, user in enumerate(supervisors, 1):
            print(f"  {i}. {user['name']} (@{user['username']}) - {user['department']}")
            print(f"     Email: {user.get('email', 'N/A')}")
except Exception as e:
    print(f"Error fetching users: {str(e)}")

print("\n" + "=" * 80)
