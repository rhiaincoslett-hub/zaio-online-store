// products.js
// Responsible for:
// - Fetching products from Firestore ("products" collection)
// - Rendering featured products on index.html
// - Rendering full product grid + filters on shop.html
// - Handling "Add to Cart" actions (delegated to cart.js via Firestore)

import { db } from "./firebase-config.js";
import {
  collection,
  getDocs,
  query,
  where,
  orderBy,
  limit,
} from "https://www.gstatic.com/firebasejs/10.13.1/firebase-firestore.js";
import { getCurrentUser } from "./auth.js";
import { addItemToCart } from "./cart.js";

const featuredContainer = document.getElementById("featured-products");
const featuredLoading = document.getElementById("featured-loading");
const featuredError = document.getElementById("featured-error");

const productsGrid = document.getElementById("products-grid");
const productsLoading = document.getElementById("products-loading");
const productsError = document.getElementById("products-error");
const filterButtons = document.querySelectorAll(".chip[data-category]");
const searchInput = document.getElementById("search-input");

let allProducts = [];

// ------------- FETCH HELPERS -------------

async function fetchAllProducts() {
  const productsRef = collection(db, "products");
  const q = query(productsRef, orderBy("name", "asc"));
  const snapshot = await getDocs(q);

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));
}

async function fetchFeaturedProducts() {
  const productsRef = collection(db, "products");
  const q = query(productsRef, orderBy("price", "desc"), limit(4));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));
}

// ------------- RENDER HELPERS -------------

function createProductCard(product) {
  const { id, name, price, category, description, imageURL, stock } = product;

  const card = document.createElement("article");
  card.className = "product-card";

  const imageWrapper = document.createElement("div");
  imageWrapper.className = "product-image-wrapper";

  const img = document.createElement("img");
  img.className = "product-image";
  img.src = imageURL || "https://via.placeholder.com/400x300?text=Urban+Threads";
  img.alt = name;

  const categoryBadge = document.createElement("span");
  categoryBadge.className = "product-category";
  categoryBadge.textContent = category;

  imageWrapper.appendChild(img);
  imageWrapper.appendChild(categoryBadge);

  const body = document.createElement("div");
  body.className = "product-body";

  const titleRow = document.createElement("div");
  titleRow.className = "product-title-row";

  const nameEl = document.createElement("h3");
  nameEl.className = "product-name";
  nameEl.textContent = name;

  const priceEl = document.createElement("span");
  priceEl.className = "product-price";
  priceEl.textContent = `R${price.toFixed(2)}`;

  titleRow.appendChild(nameEl);
  titleRow.appendChild(priceEl);

  const descEl = document.createElement("p");
  descEl.className = "product-description";
  descEl.textContent = description;

  const metaRow = document.createElement("div");
  metaRow.className = "product-meta-row";

  const stockPill = document.createElement("span");
  stockPill.className = "stock-pill";
  if (stock <= 0) {
    stockPill.classList.add("stock-out");
    stockPill.textContent = "Out of stock";
  } else if (stock <= 5) {
    stockPill.classList.add("stock-low");
    stockPill.textContent = `Low stock • ${stock} left`;
  } else {
    stockPill.textContent = `${stock} in stock`;
  }

  metaRow.appendChild(stockPill);

  body.appendChild(titleRow);
  body.appendChild(descEl);
  body.appendChild(metaRow);

  const actions = document.createElement("div");
  actions.className = "product-actions";

  const button = document.createElement("button");
  button.className = "card-btn";
  button.textContent = stock > 0 ? "Add to cart" : "Sold out";
  button.disabled = stock <= 0;

  button.addEventListener("click", async () => {
    const user = getCurrentUser();
    if (!user) {
      alert("Please log in to add items to your cart.");
      window.location.href = "login.html";
      return;
    }

    button.disabled = true;
    button.textContent = "Adding...";
    try {
      await addItemToCart(product);
      button.textContent = "Added!";
      setTimeout(() => {
        button.textContent = "Add to cart";
        button.disabled = stock <= 0;
      }, 1200);
    } catch (error) {
      console.error("Error adding to cart:", error);
      alert("Couldn't add to cart. Please try again.");
      button.textContent = "Add to cart";
      button.disabled = stock <= 0;
    }
  });

  actions.appendChild(button);

  card.appendChild(imageWrapper);
  card.appendChild(body);
  card.appendChild(actions);

  return card;
}

// ------------- FEATURED PRODUCTS (index.html) -------------

async function initFeaturedProducts() {
  if (!featuredContainer || !featuredLoading || !featuredError) return;

  featuredLoading.classList.remove("hidden");
  featuredError.textContent = "";

  try {
    const products = await fetchFeaturedProducts();
    featuredContainer.innerHTML = "";

    if (!products.length) {
      featuredContainer.innerHTML = "<p class='empty-state'>No featured products yet.</p>";
      return;
    }

    products.forEach((product) => {
      featuredContainer.appendChild(createProductCard(product));
    });
  } catch (error) {
    console.error("Error loading featured products:", error);
    featuredError.textContent = "Couldn't load featured products. Please refresh.";
  } finally {
    featuredLoading.classList.add("hidden");
  }
}

// ------------- SHOP PAGE (shop.html) -------------

function renderProductsGrid(products) {
  if (!productsGrid) return;
  productsGrid.innerHTML = "";

  if (!products.length) {
    productsGrid.innerHTML = "<p class='empty-state'>No products match your filters yet.</p>";
    return;
  }

  products.forEach((product) => {
    productsGrid.appendChild(createProductCard(product));
  });
}

function applyFilters() {
  if (!productsGrid) return;

  const activeButton = document.querySelector(".chip.active");
  const activeCategory = activeButton ? activeButton.getAttribute("data-category") : "all";
  const searchTerm = (searchInput?.value || "").toLowerCase().trim();

  let filtered = [...allProducts];

  if (activeCategory && activeCategory !== "all") {
    const normalizeCategory = (cat) => {
      if (!cat) return "";
      return cat.toLowerCase().replace(/-/g, "").replace(/\s+/g, "");
    };
    
    const normalizedActiveCategory = normalizeCategory(activeCategory);
    filtered = filtered.filter((p) => {
      const normalizedProductCategory = normalizeCategory(p.category);
      return normalizedProductCategory === normalizedActiveCategory;
    });
  }

  if (searchTerm) {
    filtered = filtered.filter((p) =>
      p.name.toLowerCase().includes(searchTerm)
    );
  }

  renderProductsGrid(filtered);
}

async function initShopPage() {
  if (!productsGrid || !productsLoading || !productsError) return;

  productsLoading.classList.remove("hidden");
  productsError.textContent = "";

  try {
    allProducts = await fetchAllProducts();
    applyFilters();
  } catch (error) {
    console.error("Error loading products:", error);
    productsError.textContent = "Couldn't load products. Please refresh.";
  } finally {
    productsLoading.classList.add("hidden");
  }
}

if (filterButtons && filterButtons.length) {
  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      applyFilters();
    });
  });
}

if (searchInput) {
  searchInput.addEventListener("input", () => {
    applyFilters();
  });
}

// ------------- INIT -------------

document.addEventListener("DOMContentLoaded", () => {
  if (featuredContainer) {
    initFeaturedProducts();
  }

  if (productsGrid) {
    initShopPage();
  }
});