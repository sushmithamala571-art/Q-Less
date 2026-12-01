// A small "component": a function that returns HTML for one food card.
// We can call it for every item in the food list.

import { foodImageUrl } from '../services/supabase.js';

export function foodCard(food) {
  const tag = food.tag ? `<span class="food-tag">${food.tag}</span>` : '';

  return `
    <article
      class="food-card"
      data-name="${food.name}"
      data-price="${food.price}"
      data-category="${food.category}"
    >
      <div class="food-image">
        <img src="${foodImageUrl(food)}" alt="${food.alt}" loading="lazy" />
        ${tag}
      </div>
      <div class="food-info">
        <h3>${food.name}</h3>
        <p>${food.description}</p>
        <div class="food-footer">
          <span class="price">₹${food.price}</span>
          <button class="add-btn" type="button" data-add="${food.id}">Add +</button>
        </div>
      </div>
    </article>
  `;
}
