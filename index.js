
// 1. Products Data

const products = [
    {
        id: 1,
        name: "District Court",
        category: "Lifestyle",
        color: "White / Navy",
        price: 1450,
        photo: "0% 0%"
    },
    {
        id: 2,
        name: "Cloud Pace",
        category: "Running",
        color: "Cream / Sage",
        price: 1890,
        photo: "50% 0%"
    },
    {
        id: 3,
        name: "Night Runner",
        category: "Running",
        color: "Charcoal / Black",
        price: 2150,
        photo: "100% 0%"
    },
    {
        id: 4,
        name: "Sand Street",
        category: "Lifestyle",
        color: "Sand / Beige",
        price: 1590,
        photo: "0% 100%"
    },
    {
        id: 5,
        name: "Baseline High",
        category: "Lifestyle",
        color: "White / Burgundy",
        price: 1990,
        photo: "50% 100%"
    },
    {
        id: 6,
        name: "Terra Trek",
        category: "Trail",
        color: "Olive / Gray",
        price: 2350,
        photo: "100% 100%"
    }
];

const $ = id => document.getElementById(id);

const price = amount =>
    "EGP " + amount.toLocaleString("en-EG", {
        maximumFractionDigits: 2
    });

let selectedCategory = "All";

let savedOnly = false;

let couponApplied = false;

let toastTimeout;

// 2. Local Storage

function loadData(key, fallback) {
    try {
        return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
        return fallback;
    }
}

function saveData(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch {
        // Continue without storage.
    }
}

let cart = {};

const storedCart = loadData("sole-cart", {});

if (storedCart && typeof storedCart === "object") {

    products.forEach(product => {

        const qty = storedCart[product.id];

        if (Number.isInteger(qty) && qty > 0) {

            cart[product.id] = Math.min(qty, 10);

        }

    });

}

const storedSaved = loadData("sole-saved", []);

let favorites = Array.isArray(storedSaved)
    ? [...new Set(storedSaved.filter(id =>
        products.some(product => product.id === id)
    ))]
    : [];

// 3. Search and Filter

function filterProducts() {

    const search = $("search").value
        .toLowerCase()
        .trim();

    let list = products.filter(product => {

        const matchesSearch =
            (
                product.name + " " +
                product.category + " " +
                product.color
            ).toLowerCase().includes(search);

        const matchesCategory =
            selectedCategory === "All" ||
            product.category === selectedCategory;

        const matchesSaved =
            !savedOnly || favorites.includes(product.id);

        return matchesCategory &&
               matchesSearch &&
               matchesSaved;

    });

    const sort = $("sort").value;

    if (sort === "low") {
        list.sort((a, b) => a.price - b.price);
    }

    if (sort === "high") {
        list.sort((a, b) => b.price - a.price);
    }

    if (sort === "name") {
        list.sort((a, b) => a.name.localeCompare(b.name));
    }

    return list;

}

// 4. Display Products

function renderProducts() {

    const list = filterProducts();

    $("productGrid").innerHTML = list.map(product => `

        <div class="product-card">

            <div class="product-image"
                 style="background-position: ${product.photo}">

                <button
                    class="favorite ${favorites.includes(product.id) ? "selected" : ""}"
                    data-favorite="${product.id}"
                    aria-label="Save ${product.name}"
                    aria-pressed="${favorites.includes(product.id)}">

                    ${favorites.includes(product.id) ? "♥" : "♡"}

                </button>

            </div>

            <div class="product-info">

                <p>${product.category}</p>

                <h3>${product.name}</h3>

                <p>${product.color}</p>

                <div class="product-bottom">

                    <span class="price">
                        ${price(product.price)}
                    </span>

                    <button data-add="${product.id}">
                        Add to Bag +
                    </button>

                </div>

            </div>

        </div>

    `).join("");

    $("productCount").textContent =
        list.length + " products";

    $("emptyProducts").hidden =
        list.length !== 0;

    $("savedCount").textContent =
        favorites.length;

    $("wishlistBtn").setAttribute(
        "aria-pressed",
        String(savedOnly)
    );

}

// 5. Categories

function selectCategory(category) {

    selectedCategory = category;

    document.querySelectorAll(".filter")
        .forEach(button => {

            const active =
                button.dataset.category === category;

            button.classList.toggle("active", active);

            button.setAttribute(
                "aria-pressed",
                String(active)
            );

        });

    renderProducts();

}

// 6. Favorites

function toggleFavorite(id) {

    if (favorites.includes(id)) {

        favorites = favorites.filter(item => item !== id);

        showToast("Removed from favorites");

    } else {

        favorites.push(id);

        showToast("Saved to favorites");

    }

    saveData("sole-saved", favorites);

    renderProducts();

}

// 7. Add to Shopping Cart

function addToCart(id) {

    if ((cart[id] || 0) >= 10) {

        showToast("Maximum quantity is 10");

        return;

    }

    cart[id] = (cart[id] || 0) + 1;

    updateCart();

    showToast("Product added to bag");

}

// 8. Update Quantity

function changeQuantity(id, amount) {

    if (!cart[id]) return;

    const quantity = cart[id] + amount;

    if (quantity <= 0) {

        delete cart[id];

    } else {

        cart[id] = Math.min(quantity, 10);

    }

    updateCart();

}

// 9. Remove Product

function removeProduct(id) {

    delete cart[id];

    updateCart();

}

function updateCart() {

    if (!Object.keys(cart).length) {

        couponApplied = false;

        $("couponMessage").textContent = "";

        $("couponInput").value = "";

    }

    saveData("sole-cart", cart);

    renderCart();

}

// 10. Calculate Totals

function calculateTotals() {

    const subtotal = Object.entries(cart)
        .reduce((sum, [id, quantity]) => {

            const product = products.find(
                item => item.id === Number(id)
            );

            return sum + product.price * quantity;

        }, 0);

    const discount =
        couponApplied ? subtotal * 0.1 : 0;

    const delivery =
        subtotal === 0 || subtotal >= 2500 ? 0 : 60;

    const total = subtotal - discount + delivery;

    return {
        subtotal,
        discount,
        delivery,
        total
    };

}

// 11. Display Shopping Cart

function renderCart() {

    const count = Object.values(cart)
        .reduce((sum, qty) => sum + qty, 0);

    $("cartCount").textContent = count;

    $("cartItems").innerHTML =
        Object.entries(cart).map(([id, quantity]) => {

            const product = products.find(
                item => item.id === Number(id)
            );

            return `

                <div class="cart-row">

                    <div class="thumb"
                         style="background-position: ${product.photo}">
                    </div>

                    <div>

                        <h4>${product.name}</h4>

                        <p>${price(product.price)}</p>

                        <div class="quantity">

                            <button data-id="${id}"
                                    data-change="-1">
                                −
                            </button>

                            <span>${quantity}</span>

                            <button data-id="${id}"
                                    data-change="1"
                                    ${quantity >= 10 ? "disabled" : ""}>
                                +
                            </button>

                        </div>

                    </div>

                    <div>

                        <strong>
                            ${price(product.price * quantity)}
                        </strong>

                        <button class="remove"
                                data-remove="${id}">
                            Remove
                        </button>

                    </div>

                </div>

            `;

        }).join("");

    if (count === 0) {

        $("cartItems").innerHTML =
            "<p>Your shopping bag is empty.</p>";

    }

    const totals = calculateTotals();

    $("subtotal").textContent =
        price(totals.subtotal);

    $("discount").textContent =
        price(totals.discount);

    $("delivery").textContent =
        totals.delivery === 0
            ? "Free"
            : price(totals.delivery);

    $("total").textContent =
        price(totals.total);

    $("checkoutBtn").disabled =
        count === 0;

    $("couponInput").disabled =
        count === 0;

    $("couponForm").querySelector("button").disabled =
        count === 0;

}

// 12. Discount Code

$("couponForm").addEventListener("submit", event => {

    event.preventDefault();

    if (!Object.keys(cart).length) return;

    const code = $("couponInput").value
        .trim()
        .toUpperCase();

    couponApplied = code === "SOLE10";

    $("couponMessage").textContent =
        couponApplied

        ? "10% discount applied successfully!"

        : "Invalid discount code.";

    renderCart();

});

// 13. Checkout

$("checkoutBtn").addEventListener("click", () => {

    if (!Object.keys(cart).length) return;

    $("cartDialog").close();

    $("checkoutTitle").textContent =
        "Order Summary";

    $("checkoutMessage").textContent =
        "This is a demo store. No real payment is required.";

    $("checkoutTotal").textContent =
        "Total: " + price(calculateTotals().total);

    $("placeOrder").hidden = false;

    $("checkoutDialog").showModal();

});

$("placeOrder").addEventListener("click", () => {

    if (!Object.keys(cart).length) return;

    const orderTotal = calculateTotals().total;

    cart = {};

    couponApplied = false;

    updateCart();

    $("checkoutTitle").textContent =
        "Demo Order Completed!";

    $("checkoutMessage").textContent =
        "Thank you for shopping. No money was charged.";

    $("checkoutTotal").textContent =
        "Order Total: " + price(orderTotal);

    $("placeOrder").hidden = true;

});

// 14. Notifications

function showToast(message) {

    $("toast").textContent = message;

    $("toast").classList.add("show");

    clearTimeout(toastTimeout);

    toastTimeout = setTimeout(() => {

        $("toast").classList.remove("show");

    }, 2000);

}

// 15. Event Listeners

$("search").addEventListener("input", renderProducts);

$("sort").addEventListener("change", renderProducts);

$("categories").addEventListener("click", event => {

    const button =
        event.target.closest("[data-category]");

    if (button) {

        selectCategory(button.dataset.category);

    }

});

$("productGrid").addEventListener("click", event => {

    const add = event.target.closest("[data-add]");

    const favorite =
        event.target.closest("[data-favorite]");

    if (add) {

        addToCart(Number(add.dataset.add));

    }

    if (favorite) {

        toggleFavorite(Number(favorite.dataset.favorite));

    }

});

$("cartItems").addEventListener("click", event => {

    const quantity =
        event.target.closest("[data-change]");

    const remove =
        event.target.closest("[data-remove]");

    if (quantity) {

        changeQuantity(
            Number(quantity.dataset.id),
            Number(quantity.dataset.change)
        );

    }

    if (remove) {

        removeProduct(Number(remove.dataset.remove));

    }

});

$("wishlistBtn").addEventListener("click", () => {

    savedOnly = !savedOnly;

    $("search").value = "";

    selectCategory("All");

    $("shop").scrollIntoView();

});

$("resetBtn").addEventListener("click", () => {

    savedOnly = false;

    $("search").value = "";

    $("sort").value = "featured";

    selectCategory("All");

});

$("cartBtn").addEventListener("click", () => {

    renderCart();

    $("cartDialog").showModal();

});

$("closeCart").addEventListener("click", () => {

    $("cartDialog").close();

});

$("closeCheckout").addEventListener("click", () => {

    $("checkoutDialog").close();

});

// 16. Initialize

renderProducts();

renderCart();
