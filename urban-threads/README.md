## Urban Threads – Firebase E‑Commerce Demo

Urban Threads is a small, modern e‑commerce web app for a streetwear brand.  
It uses **HTML, CSS, JavaScript** and **Firebase (Auth + Firestore)** 

### Features

- **Authentication**
  - Email/password **sign up** and **log in**
  - **Logout** from any page
  - Auth state **persists across pages** using Firebase `onAuthStateChanged`
  - Cart page is **protected** – redirects to login if not authenticated
- **Products**
  - Products loaded from Firestore `products` collection
  - **Featured products** on the home page
  - Full **shop page** with:
    - Category filter buttons (Hoodies, T‑shirts, Sneakers, Accessories)
    - Search by product name
    - Responsive grid of product cards
    - “Add to cart” button (requires login)
- **Cart**
  - Per‑user cart stored in `users/{userId}/cart` subcollection
  - Real‑time updates with Firestore `onSnapshot`
  - Update quantity (+/−), remove items
  - Show per‑item subtotal and full cart total
- **UI / Styling**
  - Modern, minimalist aesthetic 
  - Responsive layout (mobile‑first)
  - Smooth hover states and card‑based design