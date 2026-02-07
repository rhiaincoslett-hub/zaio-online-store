// cart.js
// Handles Firestore-backed cart functionality:
// - Add items to user cart
// - Listen to real-time cart updates for logged-in user
// - Update quantities, remove items
// - Calculate totals and render cart UI

import { db } from "./firebase-config.js";
import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  getDoc,
} from "https://www.gstatic.com/firebasejs/10.13.1/firebase-firestore.js";
import { getCurrentUser, requireAuth } from "./auth.js";

const cartItemsEl = document.getElementById("cart-items");
const cartLoadingEl = document.getElementById("cart-loading");
const cartErrorEl = document.getElementById("cart-error");
const cartEmptyEl = document.getElementById("cart-empty");
const summarySubtotalEl = document.getElementById("summary-subtotal");
const summaryTotalEl = document.getElementById("summary-total");
const checkoutBtn = document.getElementById("checkout-btn");

let unsubscribeCartListener = null;

// ------------- FIRESTORE HELPERS -------------

function getCartItemRef(userId, productId) {
  return doc(collection(doc(collection(db, "users"), userId), "cart"), productId);
}

export async function addItemToCart(product) {
  const user = getCurrentUser();
  if (!user) throw new Error("User must be logged in to add items to cart.");

  const cartItemRef = getCartItemRef(user.uid, product.id);
  const existingSnap = await getDoc(cartItemRef);

  const existingQty = existingSnap.exists() ? existingSnap.data().quantity || 0 : 0;

  await setDoc(
    cartItemRef,
    {
      productId: product.id,
      name: product.name,
      price: product.price,
      imageURL: product.imageURL || "",
      category: product.category || "",
      quantity: existingQty + 1,
    },
    { merge: true }
  );
}

async function updateCartItemQuantity(userId, productId, newQty) {
  const cartItemRef = getCartItemRef(userId, productId);
  if (newQty <= 0) {
    await deleteDoc(cartItemRef);
  } else {
    await setDoc(cartItemRef, { quantity: newQty }, { merge: true });
  }
}

async function removeCartItem(userId, productId) {
  const cartItemRef = getCartItemRef(userId, productId);
  await deleteDoc(cartItemRef);
}

// ------------- RENDERING -------------

function formatCurrency(amount) {
  return `R${amount.toFixed(2)}`;
}

function renderCartItems(items) {
  if (!cartItemsEl || !cartEmptyEl) return;

  cartItemsEl.innerHTML = "";

  if (!items.length) {
    cartEmptyEl.classList.remove("hidden");
    return;
  } else {
    cartEmptyEl.classList.add("hidden");
  }

  let subtotal = 0;

  items.forEach((item) => {
    const { productId, name, price, quantity } = item;
    const itemSubtotal = price * quantity;
    subtotal += itemSubtotal;

    const row = document.createElement("article");
    row.className = "cart-item";

    const main = document.createElement("div");
    main.className = "cart-item-main";

    const nameEl = document.createElement("h3");
    nameEl.className = "cart-item-name";
    nameEl.textContent = name;

    const metaEl = document.createElement("div");
    metaEl.className = "cart-item-meta";
    metaEl.textContent = `R${price.toFixed(2)} each`;

    const actions = document.createElement("div");
    actions.className = "cart-item-actions";

    const qtyControl = document.createElement("div");
    qtyControl.className = "qty-control";

    const minusBtn = document.createElement("button");
    minusBtn.className = "qty-btn";
    minusBtn.textContent = "−";

    const countEl = document.createElement("span");
    countEl.className = "qty-count";
    countEl.textContent = String(quantity);

    const plusBtn = document.createElement("button");
    plusBtn.className = "qty-btn";
    plusBtn.textContent = "+";

    qtyControl.appendChild(minusBtn);
    qtyControl.appendChild(countEl);
    qtyControl.appendChild(plusBtn);

    const removeBtn = document.createElement("button");
    removeBtn.className = "remove-btn";
    removeBtn.textContent = "Remove";

    actions.appendChild(qtyControl);
    actions.appendChild(removeBtn);

    main.appendChild(nameEl);
    main.appendChild(metaEl);
    main.appendChild(actions);

    const priceCol = document.createElement("div");
    priceCol.className = "cart-item-price";

    const unitPriceEl = document.createElement("span");
    unitPriceEl.textContent = formatCurrency(price);

    const subtotalEl = document.createElement("span");
    subtotalEl.className = "cart-item-subtotal";
    subtotalEl.textContent = formatCurrency(itemSubtotal);

    priceCol.appendChild(unitPriceEl);
    priceCol.appendChild(subtotalEl);

    row.appendChild(main);
    row.appendChild(priceCol);

    const user = getCurrentUser();
    minusBtn.addEventListener("click", async () => {
      if (!user) return;
      const newQty = quantity - 1;
      try {
        await updateCartItemQuantity(user.uid, productId, newQty);
      } catch (error) {
        console.error("Error updating quantity:", error);
        alert("Couldn't update quantity. Please try again.");
      }
    });

    plusBtn.addEventListener("click", async () => {
      if (!user) return;
      const newQty = quantity + 1;
      try {
        await updateCartItemQuantity(user.uid, productId, newQty);
      } catch (error) {
        console.error("Error updating quantity:", error);
        alert("Couldn't update quantity. Please try again.");
      }
    });

    removeBtn.addEventListener("click", async () => {
      if (!user) return;
      if (!confirm("Remove this item from your cart?")) return;
      try {
        await removeCartItem(user.uid, productId);
      } catch (error) {
        console.error("Error removing item:", error);
        alert("Couldn't remove item. Please try again.");
      }
    });

    cartItemsEl.appendChild(row);
  });

  if (summarySubtotalEl) summarySubtotalEl.textContent = formatCurrency(subtotal);
  if (summaryTotalEl) summaryTotalEl.textContent = formatCurrency(subtotal);
}

// ------------- REAL-TIME CART LISTENER -------------

function subscribeToCart(userId) {
  if (!cartItemsEl || !cartLoadingEl || !cartErrorEl) return;

  if (unsubscribeCartListener) {
    unsubscribeCartListener();
  }

  const cartCollectionRef = collection(doc(collection(db, "users"), userId), "cart");

  cartLoadingEl.classList.remove("hidden");
  cartErrorEl.textContent = "";

  unsubscribeCartListener = onSnapshot(
    cartCollectionRef,
    (snapshot) => {
      const items = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      renderCartItems(items);
      cartLoadingEl.classList.add("hidden");
    },
    (error) => {
      console.error("Error listening to cart:", error);
      cartErrorEl.textContent = "Couldn't load your cart. Please refresh.";
      cartLoadingEl.classList.add("hidden");
    }
  );
}

// ------------- CART PAGE INIT -------------

function initCartPage() {
  if (!cartItemsEl || !cartLoadingEl) return;

  requireAuth();

  const user = getCurrentUser();
  if (user) {
    subscribeToCart(user.uid);
  } else {
    const interval = setInterval(() => {
      const u = getCurrentUser();
      if (u) {
        clearInterval(interval);
        subscribeToCart(u.uid);
      }
    }, 200);
    setTimeout(() => clearInterval(interval), 5000);
  }

  if (checkoutBtn) {
    checkoutBtn.addEventListener("click", () => {
      alert(
        "Checkout is in demo mode for this project.\n\nIn a real app, this is where you would integrate a payment provider like Stripe."
      );
    });
  }
}

document.addEventListener("DOMContentLoaded", () => {
  if (cartItemsEl) {
    initCartPage();
  }
});