# 🛒 Flask E-Commerce Platform

![Project Status](https://img.shields.io/badge/status-active-success.svg)
![Python](https://img.shields.io/badge/python-3.x-blue.svg)
![Flask](https://img.shields.io/badge/flask-%23000.svg?logo=flask&logoColor=white)
![JavaScript](https://img.shields.io/badge/javascript-%23323330.svg?logo=javascript&logoColor=%23F7DF1E)

A lightweight, simulated e-commerce web application built to demonstrate full-stack web development principles. It provides a sandbox environment for user registration, wallet top-ups, dynamic product browsing, and simulated checkout flows.

## 📖 Overview

This platform is a fully functional prototype designed for educational and portfolio purposes. It integrates frontend UI/UX with backend logic, state management, and external APIs without the overhead of heavy databases or complex backend frameworks, making it a perfect foundation for showcasing full-stack capabilities.

## 🚀 Core Features

- **🔐 User Authentication:** Secure signup and login functionality.
- **🛡️ Role-Based Access Control:** Differentiated experiences for standard Users and Administrators.
- **🎛️ Admin Dashboard:** Comprehensive interface to view, add, and manage user records.
- **🛍️ Dynamic Product Catalog:** Products (titles, images, prices) fetched asynchronously from the Fake Store API.
- **🛒 Shopping Cart:** Client-side state management for adding/removing items with a responsive sidebar UI.
- **💳 Checkout System:** Seamless simulated checkout process with real-time credit validation.
- **💰 Virtual Wallet:** Link a simulated credit card, add virtual credits, and view current balances.
- **📜 Transaction History:** Detailed tracking of all credit top-ups and product purchases.
- **🔌 REST-like API:** Dedicated endpoints for smooth frontend-backend communication.

## 🏗️ Architecture

The project follows a localized MVC (Model-View-Controller) architectural pattern using Flask.

- **Backend:** Flask (Python)
- **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES6+)
- **Templating:** Jinja2
- **Storage:** Local JSON files (NoSQL-like, lightweight data persistence)
- **External API:** [Fake Store API](https://fakestoreapi.com/)

### 📂 Folder Structure

```text
├── app.py              # Main backend logic, routes, and session management
├── Json/               # Local data storage acting as the database
│   ├── data.json               # Users, roles, credentials, balances
│   ├── Credit_Number.json      # Simulated credit cards linked to user IDs
│   └── Transcation_History.json# Logs for purchases and top-ups
├── templates/          # Jinja2 HTML templates for UI views
└── static/             # Assets and frontend logic
    ├── css/            # Decoupled stylesheets for each view
    └── js/             # Vanilla JS modules for cart logic, fetch requests, etc.
```

## ⚙️ Key Technical Concepts Demonstrated

- **Flask Routing & Sessions:** Securely managing logged-in users and their roles via Flask's built-in session management.
- **RESTful API Communication:** Utilizing the Fetch API for asynchronous requests to both internal endpoints and external services.
- **Frontend State Management:** Dynamic manipulation of the DOM and client-side cart arrays using JavaScript.
- **MVC-like Architecture:** Clean separation of concerns between logic (`app.py`), presentation (`templates/`, `static/`), and data (`Json/`).
- **Async UI Updates:** Creating a modern, smooth user experience without full page reloads.

## 💻 Setup & Installation

Follow these steps to run the project locally on your machine.

### Prerequisites

- Python 3.x installed on your system.

### Instructions

1. **Clone the repository:**
   ```bash
   git clone <repository-url>
   cd <repository-directory>
   ```

2. **Create a Virtual Environment (Optional but recommended):**
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows use `venv\Scripts\activate`
   ```

3. **Install Dependencies:**
   ```bash
   pip install Flask
   ```

4. **Run the Application:**
   ```bash
   python app.py
   ```

5. **Access the App:**
   Open your web browser and navigate to `http://127.0.0.1:5000/`.

## 🔐 Security Considerations

*Note: This project is intended for educational purposes. For deployment to a production environment, the following security upgrades are necessary:*

- **Plain Text Passwords:** Passwords are currently stored in plain text.
- **Hardcoded Secrets:** The Flask `secret_key` is hardcoded in the source code.
- **Client-side Pricing Trust:** Cart totals are calculated on the frontend and should be moved to server-side validation.
- **Concurrency:** JSON storage lacks file locking, which can cause issues during simultaneous read/write operations.

## 🛠️ Future Improvements

To transform this project into a robust, production-ready application, the following enhancements are planned:

- [ ] **Password Hashing:** Implement `bcrypt` or `Werkzeug` security helpers to hash passwords before storing them.
- [ ] **Environment Variables:** Use `python-dotenv` to securely manage secret keys and configuration variables.
- [ ] **Database Migration:** Replace JSON file storage with a relational database like PostgreSQL or SQLite using SQLAlchemy.
- [ ] **Server-Side Validation:** Re-architect the checkout flow so the backend calculates prices independently based on product IDs.

---
*Built with ❤️ to demonstrate modern full-stack web development.*
