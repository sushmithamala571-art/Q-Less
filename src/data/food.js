// Sample data used when Supabase is not configured.
// When Supabase is connected, main.js replaces `foods` with rows from the database.
// Each food has a category so we can filter the menu with buttons.

export const categories = [
  { icon: '🍛', name: 'South Indian', description: 'Idli, dosa and more' },
  { icon: '🍚', name: 'Main Course', description: 'Filling meals' },
  { icon: '🥪', name: 'Snacks', description: 'Quick little bites' },
  { icon: '☕', name: 'Beverages', description: 'Sip something warm' },
];

// `let` (not `const`) so main.js can replace this list with Supabase rows.
// Importers see the new value automatically because ES imports are live bindings.
export let foods = [
  {
    id: 1,
    name: 'Idli',
    price: 30,
    category: 'South Indian',
    description: 'Soft steamed rice cakes with chutney.',
    image: 'https://images.unsplash.com/photo-1680359871322-aabe6b33eff5?q=80&w=869&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D',
    alt: 'Steamed idli served with sambar and chutney',
    tag: '',
  },
  {
    id: 2,
    name: 'Dosa',
    price: 40,
    category: 'South Indian',
    description: 'Crisp golden dosa with sambar.',
    image: 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?auto=format&fit=crop&w=800&q=80',
    alt: 'Crisp masala dosa served with chutney',
    tag: 'Hot',
  },
  {
    id: 3,
    name: 'Poori',
    price: 40,
    category: 'South Indian',
    description: 'Puffy fried bread with potato curry.',
    https://images.unsplash.com/photo-1789990642580-58a36f812d11?q=80&w=774&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D
    alt: 'Fluffy poori served with curry',
    tag: '',
  },
  {
    id: 4,
    name: 'Veg Fried Rice',
    price: 60,
    category: 'Main Course',
    description: 'Wok-tossed rice with fresh vegetables.',
    image:
      'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=640&q=80',
    alt: 'Plate of vegetable fried rice',
    tag: 'Bestseller',
  },
  {
    id: 5,
    name: 'Sandwich',
    price: 50,
    category: 'Snacks',
    description: 'Crunchy veggies in soft bread.',
    image:
      'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=640&q=80',
    alt: 'Vegetable sandwich',
    tag: '',
  },
  {
    id: 6,
    name: 'Burger',
    price: 70,
    category: 'Snacks',
    description: 'Juicy patty, cheese and crisp lettuce.',
    image:
      'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=640&q=80',
    alt: 'Cheese burger with lettuce',
    tag: 'Popular',
  },
  {
    id: 7,
    name: 'Tea',
    price: 15,
    category: 'Beverages',
    description: 'Hot masala chai to warm you up.',
    image:
      'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=640&q=80',
    alt: 'Cup of hot tea',
    tag: '',
  },
  {
    id: 8,
    name: 'Coffee',
    price: 20,
    category: 'Beverages',
    description: 'Fresh brewed coffee, smooth and bold.',
    image:
      'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=640&q=80',
    alt: 'Cup of brewed coffee',
    tag: '',
  },
];

export function setFoods(list) {
  foods = list;
}
