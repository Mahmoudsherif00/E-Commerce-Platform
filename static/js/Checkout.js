// =============================================
// Checkout.js
// Handles: order summary display, payment, placing orders
// Reads cart from sessionStorage (set by Product.js)
// =============================================

// Run when the page loads
document.addEventListener("DOMContentLoaded", loadCheckout);


// =============================================
// Load cart from sessionStorage and display
// =============================================
function loadCheckout() {
    const raw = sessionStorage.getItem("checkout_cart");

    if (!raw) {
        showEmptyCart();
        return;
    }

    let cart;
    try {
        cart = JSON.parse(raw);
    } catch (e) {
        showEmptyCart();
        return;
    }

    if (!Array.isArray(cart) || cart.length === 0) {
        showEmptyCart();
        return;
    }

    renderOrderItems(cart);
}


// =============================================
// Show empty cart state
// =============================================
function showEmptyCart() {
    const container = document.getElementById("order-items");
    const totalEl   = document.getElementById("order-total");
    const btn       = document.getElementById("place-order-btn");

    if (container) {
        container.innerHTML = `
            <div class="empty-cart-state">
                <p>Your cart is empty.</p>
                <a href="/Products">← Browse Products</a>
            </div>
        `;
    }
    if (totalEl) totalEl.textContent = "$0.00";
    if (btn) btn.disabled = true;
}


// =============================================
// Render each cart item in the order summary
// =============================================
function renderOrderItems(cart) {
    const container = document.getElementById("order-items");
    const totalEl   = document.getElementById("order-total");

    if (!container) return;

    container.innerHTML = "";

    let total = 0;

    cart.forEach(item => {
        total += item.price;

        const row = document.createElement("div");
        row.className = "order-item";

        const shortTitle = item.title.length > 50
            ? item.title.substring(0, 50) + "..."
            : item.title;

        row.innerHTML = `
            <img src="${item.image}" alt="${shortTitle}" class="order-item-img">
            <div class="order-item-info">
                <h4>${shortTitle}</h4>
                <span class="order-item-category">${item.category || ''}</span>
            </div>
            <div class="order-item-price">$${item.price.toFixed(2)}</div>
        `;

        container.appendChild(row);
    });

    if (totalEl) totalEl.textContent = "$" + total.toFixed(2);
}


// =============================================
// Place Order — send to Flask /checkout
// =============================================
async function placeOrder() {
    const raw = sessionStorage.getItem("checkout_cart");
    if (!raw) {
        alert("Your cart is empty!");
        return;
    }

    let cart;
    try {
        cart = JSON.parse(raw);
    } catch (e) {
        alert("Invalid cart data.");
        return;
    }

    if (cart.length === 0) {
        alert("Your cart is empty!");
        return;
    }

    // Get selected payment method
    const paymentRadio = document.querySelector('input[name="payment"]:checked');
    const paymentMethod = paymentRadio ? paymentRadio.value : "wallet";

    const total = cart.reduce((sum, item) => sum + item.price, 0);

    // Disable button to prevent double-click
    const btn = document.getElementById("place-order-btn");
    if (btn) {
        btn.disabled = true;
        btn.textContent = "Processing...";
    }

    try {
        const response = await fetch("/checkout", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                items: cart,
                total: total,
                payment_method: paymentMethod
            })
        });

        const result = await response.json();

        if (result.success) {
            // Clear the cart
            sessionStorage.removeItem("checkout_cart");

            // Show success and redirect
            alert("✅ " + result.message);
            window.location.href = "/Profile";

        } else {
            alert("❌ " + result.message);
            if (btn) {
                btn.disabled = false;
                btn.textContent = "Place Order";
            }
        }

    } catch (error) {
        console.error("Checkout error:", error);
        alert("Something went wrong. Please try again.");
        if (btn) {
            btn.disabled = false;
            btn.textContent = "Place Order";
        }
    }
}
