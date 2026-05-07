// =============================================
// Product.js - Main JavaScript file
// Handles: loading products, cart, pagination, categories
// Uses: Local /api/products, Flask /Checkout page
// =============================================

// --- API URL (local Flask route) ---
const API_URL = "/api/products";

// --- State Variables ---
let products = [];            // All products from local API
let filteredProducts = [];    // Products after category filter
let cart = [];                // Items in the cart
let currentPage = 1;          // Current pagination page
const PER_PAGE = 8;           // How many products per page
let activeCategory = "all";   // Currently selected category


// =============================================
// Run when the page is fully loaded
// =============================================
document.addEventListener("DOMContentLoaded", loadProducts);


// =============================================
// Load products from local Flask API
// =============================================
async function loadProducts() {
    try {
        const response = await fetch(API_URL);

        // Check if the response is OK (status 200)
        if (!response.ok) {
            throw new Error("API request failed");
        }

        products = await response.json();
        filteredProducts = [...products];

        // Remove the loading message
        const loadingMsg = document.getElementById("loading-msg");
        if (loadingMsg) loadingMsg.remove();

        renderCategories();
        renderProducts();
        renderPagination();

    } catch (error) {
        console.error("Error loading products:", error);

        // Show a friendly error message to the user
        const container = document.getElementById("products");
        if (container) {
            container.innerHTML = `
                <p style="grid-column: 1/-1; text-align:center; color:#dc2626; padding:40px;">
                    ❌ Could not load products. Please check your internet connection.
                </p>
            `;
        }
    }
}


// =============================================
// Extract and render category filter buttons
// =============================================
function renderCategories() {
    const container = document.getElementById("categories");
    if (!container) return;

    container.innerHTML = "";

    // Get unique categories from products
    const categories = [...new Set(products.map(p => p.category))];

    // "All" button
    const allBtn = document.createElement("button");
    allBtn.className = "category-btn active";
    allBtn.textContent = "All";
    allBtn.onclick = () => filterByCategory("all");
    container.appendChild(allBtn);

    // Category buttons
    categories.forEach(cat => {
        const btn = document.createElement("button");
        btn.className = "category-btn";
        btn.textContent = cat;
        btn.onclick = () => filterByCategory(cat);
        container.appendChild(btn);
    });
}


// =============================================
// Filter products by category
// =============================================
function filterByCategory(category) {
    activeCategory = category;
    currentPage = 1;

    if (category === "all") {
        filteredProducts = [...products];
    } else {
        filteredProducts = products.filter(p => p.category === category);
    }

    // Update active button styling
    document.querySelectorAll(".category-btn").forEach(btn => {
        btn.classList.remove("active");
        if (
            (category === "all" && btn.textContent === "All") ||
            btn.textContent === category
        ) {
            btn.classList.add("active");
        }
    });

    renderProducts();
    renderPagination();
}


// =============================================
// Display products for the current page
// =============================================
function renderProducts() {
    const container = document.getElementById("products");
    if (!container) return;

    container.innerHTML = "";

    // Calculate which products to show on this page
    const start = (currentPage - 1) * PER_PAGE;
    const end = start + PER_PAGE;
    const pageProducts = filteredProducts.slice(start, end);

    if (pageProducts.length === 0) {
        container.innerHTML = `
            <p style="grid-column: 1/-1; text-align:center; color:#94a3b8; padding:40px;">
                No products found in this category.
            </p>
        `;
        return;
    }

    // Create a card for each product
    pageProducts.forEach((product, index) => {
        const card = document.createElement("div");
        card.className = "product-card";
        // Stagger the fade-in animation
        card.style.animationDelay = `${index * 0.06}s`;

        // Truncate long category text
        const category = product.category || "general";

        card.innerHTML = `
            <div class="product-img-wrap">
                <img src="${product.image}" alt="${product.title}" />
            </div>
            <span class="category">${category}</span>
            <h3>${product.title}</h3>
            <p class="price">$${product.price.toFixed(2)}</p>
            <button class="add-btn" onclick="addToCart(${product.id})">
                + Add to Cart
            </button>
        `;

        container.appendChild(card);
    });
}


// =============================================
// Create pagination buttons
// =============================================
function renderPagination() {
    const pagination = document.getElementById("pagination");
    if (!pagination) return;

    pagination.innerHTML = "";

    const totalPages = Math.ceil(filteredProducts.length / PER_PAGE);

    for (let i = 1; i <= totalPages; i++) {
        const btn = document.createElement("button");
        btn.textContent = i;

        // Highlight the active page
        if (i === currentPage) {
            btn.classList.add("active");
        }

        // Go to the clicked page
        btn.onclick = function () {
            currentPage = i;
            renderProducts();
            renderPagination();

            // Scroll back to the top of the products
            window.scrollTo({ top: 0, behavior: "smooth" });
        };

        pagination.appendChild(btn);
    }
}


// =============================================
// Add a product to the cart
// =============================================
function addToCart(productId) {
    // Find the product by ID
    const product = products.find(p => p.id === productId);

    if (!product) {
        alert("Product not found.");
        return;
    }

    // Add the product to the cart array
    cart.push(product);

    // Update the cart display
    renderCart();

    // Open the sidebar automatically
    openCart();
}


// =============================================
// Remove an item from the cart
// =============================================
function removeFromCart(index) {
    // Make sure the index is valid
    if (index < 0 || index >= cart.length) return;

    cart.splice(index, 1);
    renderCart();
}


// =============================================
// Open the cart sidebar
// =============================================
function openCart() {
    const sidebar = document.getElementById("cart-sidebar");
    const overlay = document.getElementById("cart-overlay");

    if (sidebar) sidebar.classList.add("open");
    if (overlay) overlay.classList.add("visible");
}


// =============================================
// Toggle (open or close) the cart sidebar
// =============================================
function toggleCart() {
    const sidebar = document.getElementById("cart-sidebar");
    const overlay = document.getElementById("cart-overlay");

    if (!sidebar) return;

    const isOpen = sidebar.classList.contains("open");

    if (isOpen) {
        // Close the cart
        sidebar.classList.remove("open");
        if (overlay) overlay.classList.remove("visible");
    } else {
        // Open the cart
        sidebar.classList.add("open");
        if (overlay) overlay.classList.add("visible");
    }
}


// =============================================
// Render (display) all items in the cart
// =============================================
function renderCart() {
    const cartItems = document.getElementById("cart-items");
    const cartTotal = document.getElementById("cart-total");
    const cartCount = document.getElementById("cart-count");

    if (!cartItems) return;

    cartItems.innerHTML = "";

    // If cart is empty, show a message
    if (cart.length === 0) {
        cartItems.innerHTML = `
            <p class="empty-cart-msg">Your cart is empty.<br>Start adding products! 🛍️</p>
        `;

        if (cartTotal) cartTotal.textContent = "$0.00";
        if (cartCount) cartCount.textContent = "0";
        return;
    }

    let total = 0;

    // Create a row for each item in the cart
    cart.forEach((item, index) => {
        total += item.price;

        const div = document.createElement("div");
        div.className = "cart-item";

        // Shorten product name to avoid overflow
        const shortName = item.title.length > 30
            ? item.title.substring(0, 30) + "..."
            : item.title;

        div.innerHTML = `
            <div class="cart-item-info">
                <h4>${shortName}</h4>
                <p>$${item.price.toFixed(2)}</p>
            </div>
            <button class="remove-btn" onclick="removeFromCart(${index})">Remove</button>
        `;

        cartItems.appendChild(div);
    });

    // Update total and count
    if (cartTotal) cartTotal.textContent = "$" + total.toFixed(2);
    if (cartCount) cartCount.textContent = cart.length;
}


// =============================================
// Proceed to Checkout page
// Saves cart to sessionStorage, navigates to /Checkout
// =============================================
function goToCheckout() {
    // Don't proceed if cart is empty
    if (cart.length === 0) {
        alert("Your cart is empty!");
        return;
    }

    // Save cart to sessionStorage for the Checkout page
    sessionStorage.setItem("checkout_cart", JSON.stringify(cart));

    // Navigate to checkout page
    window.location.href = "/Checkout";
}