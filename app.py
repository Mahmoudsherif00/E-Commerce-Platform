from flask import Flask, request, redirect, url_for, render_template, session, jsonify
from datetime import datetime
import json
import os
import uuid
import requests

app = Flask(__name__)
app.secret_key = 'super_secret_key_for_js_train'


# -------------------------------------------------------
# Helper: Load JSON file safely
# -------------------------------------------------------
def load_json(path):
    """Read a JSON file and return the data as a Python list."""
    if os.path.exists(path):
        with open(path, 'r') as f:
            try:
                return json.load(f)
            except json.JSONDecodeError:
                return []
    return []


# Helper: Save data to a JSON file
def save_json(path, data):
    """Write a Python list to a JSON file."""
    with open(path, 'w') as f:
        json.dump(data, f, indent=4)


# Helper: Generate a unique transaction ID
def generate_tx_id():
    """Create a short unique transaction ID like TXN-A1B2C3D4."""
    return "TXN-" + uuid.uuid4().hex[:8].upper()


# -------------------------------------------------------
# Home / Sign Up page
# -------------------------------------------------------
@app.route('/')
def home():
    return render_template('Signup.html')


# -------------------------------------------------------
# Save new user (from Sign Up form)
# NOTE: Passwords are stored as plain text for simplicity.
# In a real application, we would use bcrypt to hash passwords.
# -------------------------------------------------------
@app.route('/save', methods=['POST'])
def save():
    username = request.form.get('username', '').strip()
    email    = request.form.get('email', '').strip()
    password = request.form.get('password', '').strip()
    role     = request.form.get('role', 'User')

    # Basic validation - make sure fields are not empty
    if not username or not email or not password:
        return "All fields are required.", 400

    # Password must be at least 6 characters
    if len(password) < 6:
        return "Password must be at least 6 characters.", 400

    # Load existing users
    data = load_json('Json/data.json')

    # Check if email already exists
    for user in data:
        if user.get('email') == email:
            return "Email already registered. Please sign in.", 400

    # Generate a new unique ID
    if data:
        new_id = max(user.get('id', -1) for user in data) + 1
    else:
        new_id = 0

    # Create the new user record
    new_user = {
        "id":           new_id,
        "username":     username,
        "email":        email,
        "password":     password,
        "role":         role,
        "credits":      0,
        "transactions": []
    }

    data.append(new_user)
    save_json('Json/data.json', data)

    return redirect(url_for('login'))


# -------------------------------------------------------
# Login
# -------------------------------------------------------
@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        email    = request.form.get('email', '').strip()
        password = request.form.get('password', '').strip()

        data = load_json('Json/data.json')

        for user in data:
            if user['email'] == email and user['password'] == password:
                # Support both 'role' and 'rule' keys for backwards compatibility
                user_role = user.get('role') or user.get('rule', 'User')
                session['user_id'] = user['id']
                session['username'] = user['username']
                session['role'] = user_role

                if user_role == 'Admin':
                    return redirect(url_for('Admin'))
                else:
                    return redirect(url_for('Products'))

        # No matching user found
        return render_template('Signin.html', error="Invalid email or password.")

    return render_template('Signin.html')


# -------------------------------------------------------
# Logout — clears the session
# -------------------------------------------------------
@app.route('/logout')
def logout():
    session.clear()
    return redirect(url_for('login'))


# -------------------------------------------------------
# Products page (users only)
# -------------------------------------------------------
@app.route('/Products')
def Products():
    if 'user_id' not in session:
        return redirect(url_for('login'))
    return render_template('Products.html')


# -------------------------------------------------------
# User Profile
# -------------------------------------------------------
@app.route('/Profile')
def Profile():
    if 'user_id' not in session:
        return redirect(url_for('login'))

    data = load_json('Json/data.json')
    user = next((u for u in data if u['id'] == session['user_id']), None)

    if not user:
        return redirect(url_for('login'))

    # Default credits to 0 if missing (old accounts)
    user.setdefault('credits', 0)

    # Load this user's transactions
    tx_data = load_json('Json/Transcation_History.json')
    tx_user = next((u for u in tx_data if u.get('id') == session['user_id']), None)
    user['transactions'] = tx_user.get('transactions', []) if tx_user else []

    # Load credit card info
    user['credit_card_number'] = 'No card linked'
    cc_data = load_json('Json/Credit_Number.json')
    cc_user = next((c for c in cc_data if c.get('id') == session['user_id']), None)
    if cc_user:
        last4 = str(cc_user.get('number', ''))[-4:]
        user['credit_card_number'] = f"**** **** **** {last4}"

    return render_template('Profile.html', user=user)


# -------------------------------------------------------
# Save Credit Card
# -------------------------------------------------------
@app.route('/save_card', methods=['POST'])
def save_card():
    if 'user_id' not in session:
        return redirect(url_for('login'))

    card_number = request.form.get('card_number', '').strip()
    expiry      = request.form.get('expiry', '').strip()
    cvv         = request.form.get('cvv', '').strip()

    # Get the username for the card record
    data = load_json('Json/data.json')
    user_info = next((u for u in data if u['id'] == session['user_id']), {})
    name = user_info.get('username', 'Unknown')

    cc_data = load_json('Json/Credit_Number.json')
    cc_user = next((c for c in cc_data if c.get('id') == session['user_id']), None)

    if cc_user:
        cc_user['number'] = card_number
        cc_user['expiry'] = expiry
        cc_user['cvv']    = cvv
        cc_user['name']   = name
    else:
        cc_data.append({
            "id":     session['user_id'],
            "name":   name,
            "number": card_number,
            "expiry": expiry,
            "cvv":    cvv
        })

    save_json('Json/Credit_Number.json', cc_data)
    return redirect(url_for('Profile'))


# -------------------------------------------------------
# API: Get transactions (used by Transcation.js)
# -------------------------------------------------------
@app.route('/api/transactions')
def api_transactions():
    if 'user_id' not in session:
        return jsonify([]), 401
    tx_data = load_json('Json/Transcation_History.json')
    return jsonify(tx_data)


# -------------------------------------------------------
# API: Get products from local storage (used by Product.js)
# -------------------------------------------------------
@app.route('/api/products')
def api_products():
    products_path = 'Json/Products.json'
    products = load_json(products_path)
    
    # Map 'name' to 'title' so frontend doesn't break since the JSON uses 'name'
    for p in products:
        if 'name' in p and 'title' not in p:
            p['title'] = p['name']
            
    return jsonify(products)


# -------------------------------------------------------
# API: Get user list (Admin only — for credit dropdown)
# -------------------------------------------------------
@app.route('/api/users')
def api_users():
    if 'user_id' not in session or session.get('role') != 'Admin':
        return jsonify([]), 403
    data = load_json('Json/data.json')
    # Return only id and username for the dropdown
    user_list = [{"id": u["id"], "username": u["username"]} for u in data]
    return jsonify(user_list)


# -------------------------------------------------------
# Admin Dashboard (Admin only)
# -------------------------------------------------------
@app.route('/Admin')
def Admin():
    # Check if user is logged in
    if 'user_id' not in session:
        return redirect(url_for('login'))

    # Check if user is actually an Admin
    if session.get('role') != 'Admin':
        return redirect(url_for('Products'))

    data = load_json('Json/data.json')
    return render_template('admin.html', users=data)


# -------------------------------------------------------
# Add User page (Admin only)
# -------------------------------------------------------
@app.route('/add_user')
def add_user():
    if 'user_id' not in session or session.get('role') != 'Admin':
        return redirect(url_for('login'))
    return render_template('Admin_Add_User.html')


# -------------------------------------------------------
# Edit User
# -------------------------------------------------------
@app.route('/edit/<int:user_id>', methods=['GET', 'POST'])
def edit_user(user_id):
    if 'user_id' not in session or session.get('role') != 'Admin':
        return redirect(url_for('login'))

    data = load_json('Json/data.json')

    if request.method == 'POST':
        username = request.form.get('username', '').strip()
        email    = request.form.get('email', '').strip()
        role     = request.form.get('role', 'User')

        for user in data:
            if user['id'] == user_id:
                user['username'] = username
                user['email']    = email
                user['role']     = role
                break

        save_json('Json/data.json', data)
        return redirect(url_for('Admin'))

    user = next((u for u in data if u['id'] == user_id), None)
    return render_template('edit.html', user=user)


# -------------------------------------------------------
# Delete User
# -------------------------------------------------------
@app.route('/delete/<int:user_id>', methods=['POST'])
def delete_user(user_id):
    if 'user_id' not in session or session.get('role') != 'Admin':
        return redirect(url_for('login'))

    data = load_json('Json/data.json')
    data = [u for u in data if u['id'] != user_id]
    save_json('Json/data.json', data)

    return redirect(url_for('Admin'))


# -------------------------------------------------------
# Admin: Add Credits to a User (Admin only)
# -------------------------------------------------------
@app.route('/admin/add_credits', methods=['POST'])
def admin_add_credits():
    if 'user_id' not in session or session.get('role') != 'Admin':
        return jsonify({"success": False, "message": "Unauthorized"}), 403

    try:
        req_data = request.get_json()
        target_user_id = int(req_data.get('user_id', -1))
        amount = float(req_data.get('amount', 0))
    except (ValueError, TypeError):
        return jsonify({"success": False, "message": "Invalid data."}), 400

    if amount <= 0:
        return jsonify({"success": False, "message": "Amount must be positive."}), 400

    # Load users and find the target user
    data = load_json('Json/data.json')
    target_user = next((u for u in data if u['id'] == target_user_id), None)

    if not target_user:
        return jsonify({"success": False, "message": "User not found."}), 404

    # Add credits
    target_user.setdefault('credits', 0)
    target_user['credits'] += amount
    save_json('Json/data.json', data)

    # Record enriched transaction
    now = datetime.now()
    tx_data = load_json('Json/Transaction_History.json')
    tx_user = next((u for u in tx_data if u.get('id') == target_user_id), None)

    new_tx = {
        "tx_id":          generate_tx_id(),
        "date":           now.strftime("%Y-%m-%d"),
        "time":           now.strftime("%H:%M:%S"),
        "username":       target_user['username'],
        "admin":          session.get('username', 'Admin'),
        "payment_method": "Admin Credit",
        "type":           "Credit Added",
        "amount":         amount,
        "products":       []
    }

    if tx_user:
        tx_user.setdefault('transactions', [])
        tx_user['transactions'].insert(0, new_tx)
    else:
        tx_data.append({
            "id":           target_user_id,
            "transactions": [new_tx]
        })

    save_json('Json/Transaction_History.json', tx_data)

    return jsonify({
        "success": True,
        "message": f"${amount:.2f} credits added to {target_user['username']}.",
        "new_balance": target_user['credits']
    })


# -------------------------------------------------------
# Admin: Sync Products from Fake Store API
# -------------------------------------------------------
@app.route('/admin/sync_products', methods=['POST'])
def sync_products():
    if 'user_id' not in session or session.get('role') != 'Admin':
        return jsonify({"success": False, "message": "Unauthorized"}), 403

    return jsonify({
        "success": True,
        "message": "Products are now loaded directly from local JSON file. No sync needed."
    })


# -------------------------------------------------------
# Checkout Page
# -------------------------------------------------------
@app.route('/Checkout')
def Checkout():
    if 'user_id' not in session:
        return redirect(url_for('login'))

    # Load user credits for the template
    data = load_json('Json/data.json')
    user = next((u for u in data if u['id'] == session['user_id']), None)
    credits = user.get('credits', 0) if user else 0

    return render_template('Checkout.html', credits=credits)


# -------------------------------------------------------
# Checkout (called from Checkout.js)
# Supports Wallet Credit and Cash On Delivery
# -------------------------------------------------------
@app.route('/checkout', methods=['POST'])
def checkout():
    if 'user_id' not in session:
        return jsonify({"success": False, "message": "Please log in first."}), 401

    try:
        req_data       = request.get_json()
        total          = float(req_data.get('total', 0))
        items          = req_data.get('items', [])
        payment_method = req_data.get('payment_method', 'wallet')

        if total <= 0 or not items:
            return jsonify({"success": False, "message": "Cart is empty or invalid."}), 400

        # Load users and find the current user
        data = load_json('Json/data.json')
        user = next((u for u in data if u['id'] == session['user_id']), None)

        if not user:
            return jsonify({"success": False, "message": "User not found."}), 404

        user.setdefault('credits', 0)

        # --- Wallet Payment: check balance and deduct ---
        if payment_method == 'wallet':
            if user['credits'] < total:
                remaining = total - user['credits']
                return jsonify({
                    "success": False,
                    "message": f"Not enough credits. You need ${remaining:.2f} more."
                }), 400

            user['credits'] -= total
            save_json('Json/data.json', data)
            tx_type = "Wallet Payment"

        # --- Cash On Delivery: no balance check needed ---
        elif payment_method == 'cod':
            tx_type = "Cash On Delivery"

        else:
            return jsonify({"success": False, "message": "Invalid payment method."}), 400

        # Build product details for transaction record
        product_details = []
        for item in items:
            product_details.append({
                "title": item.get('title', 'Unknown'),
                "price": item.get('price', 0)
            })

        # Record the enriched purchase transaction
        now = datetime.now()
        tx_data = load_json('Json/Transaction_History.json')
        tx_user = next((u for u in tx_data if u.get('id') == session['user_id']), None)

        new_tx = {
            "tx_id":          generate_tx_id(),
            "date":           now.strftime("%Y-%m-%d"),
            "time":           now.strftime("%H:%M:%S"),
            "username":       user['username'],
            "payment_method": "Wallet Credit" if payment_method == 'wallet' else "Cash On Delivery",
            "type":           tx_type,
            "amount":         -total,
            "products":       product_details
        }

        if tx_user:
            tx_user.setdefault('transactions', [])
            tx_user['transactions'].insert(0, new_tx)
        else:
            tx_data.append({
                "id":           session['user_id'],
                "transactions": [new_tx]
            })

        save_json('Json/Transaction_History.json', tx_data)

        return jsonify({"success": True, "message": "Order placed successfully!"})

    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500


# -------------------------------------------------------
# Run the app
# -------------------------------------------------------
if __name__ == '__main__':
    app.run(debug=True)
