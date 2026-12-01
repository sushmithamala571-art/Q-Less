import { categories, foods } from '../data/food.js';
import { foodCard } from '../components/foodcard.js';

// The homepage: hero + categories + popular food cards.
export function homePage() {
  const categoryCards = categories
    .map(
      (category) => `
        <a class="category-card" href="#menu">
          <span class="category-icon" aria-hidden="true">${category.icon}</span>
          <h3>${category.name}</h3>
          <p>${category.description}</p>
        </a>
      `
    )
    .join('');

  const foodCards = foods.slice(0, 6).map(foodCard).join('');

  return `
    <section class="hero" id="home">
      <div class="container hero-grid">
        <div class="hero-content">
          <span class="eyebrow">Smart College Canteen</span>
          <h1>Welcome to <span>QueueLess</span></h1>
          <p class="hero-lead">Skip the queue, not the flavour.</p>
          <p class="hero-text">
            Order your favourite canteen food from your phone, track your token,
            and pick it up hot — no more standing in long lines between classes.
          </p>
          <div class="hero-buttons">
            <a class="btn btn-primary btn-lg" href="#menu">Order Now &rarr;</a>
            <a class="btn btn-ghost btn-lg" href="#categories">Browse Menu</a>
          </div>
          <div class="stats">
            <div class="stat"><strong>12+</strong><span>Stalls</span></div>
            <div class="stat"><strong>5 min</strong><span>Avg. pickup</span></div>
            <div class="stat"><strong>100%</strong><span>Fresh &amp; clean</span></div>
          </div>
        </div>

        <div class="hero-visual">
          <img
            class="hero-image"
            src="https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=900&q=80"
            alt="A freshly baked pizza topped with cheese and vegetables"
          />
          <div class="floating-card">
            <span class="status-dot" aria-hidden="true"></span>
            <div>
              <strong>Order is ready!</strong>
              <small>Pick up in about 5 min</small>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Simple live search over the popular food cards -->
    <section class="search-section" id="search">
      <div class="container">
        <label class="search-bar" for="food-search">
          <span class="search-icon" aria-hidden="true">🔍</span>
          <input
            id="food-search"
            type="search"
            placeholder="Search for food..."
            autocomplete="off"
            aria-label="Search food"
          />
        </label>
        <p class="search-hint">Try “idli”, “dosa” or “burger”</p>
      </div>
    </section>

    <section class="section" id="categories">
      <div class="container">
        <div class="section-heading">
          <span class="eyebrow">What are you craving?</span>
          <h2>Explore by category</h2>
          <p>Pick a category and find something delicious in seconds.</p>
        </div>
        <div class="category-grid">${categoryCards}</div>
      </div>
    </section>

    <section class="section section-tinted" id="popular">
      <div class="container">
        <div class="section-heading">
          <span class="eyebrow">Student favourites</span>
          <h2>Popular right now</h2>
          <p>Freshly made, fairly priced, and ready when you are.</p>
        </div>
        <div class="food-grid">${foodCards}</div>
        <p class="no-results" id="search-empty" hidden>No items found. Try another search.</p>
      </div>
    </section>
  `;
}

// Called after the homepage HTML is added to the page.
// It hides food cards that do not match what the user typed.
export function initHome() {
  const input = document.getElementById('food-search');
  const emptyMessage = document.getElementById('search-empty');
  if (!input || !emptyMessage) return;

  input.addEventListener('input', () => {
    const term = input.value.trim().toLowerCase();
    let matches = 0;

    document.querySelectorAll('#popular .food-card').forEach((card) => {
      const isMatch = card.dataset.name.toLowerCase().includes(term);
      card.hidden = !isMatch;
      if (isMatch) matches += 1;
    });

    emptyMessage.hidden = matches !== 0;
  });
}
