# QueueLess – Smart College Canteen

A beginner-friendly web app built with **HTML, CSS, Vanilla JavaScript and Vite**.
No React. Supabase is already wired in, but it is **optional**: if you leave `.env`
empty, the app keeps using sample data and `localStorage` exactly like before.

## Current stage

- Working homepage: logo, navbar, welcome hero, food search, categories, popular items, footer.
- Menu page: 8 sample items with images, prices, search and category filters.
- Checkout: selected food, total, pickup time, confirm order.
- Order tracking: unique order number, items, live status, real orders-ahead count,
  estimated preparation time and history.
- Smart queue: database sequence for numbers, secure Supabase functions for queue counts,
  live refresh and optional "order ready" browser notifications.
- Student sign-up/login through **Supabase Auth** (or localStorage when not configured).
- Food, orders and order items stored in Supabase with **Row Level Security**.
- Admin dashboard with a `profiles` role and staff-only RLS policies.
- Optional food photos in Supabase Storage, uploaded only by admins.

---

## Part 1 — Run the app without Supabase

```bash
cd C:\Users\user\Downloads\Q-Less
npm.cmd install
npm.cmd run dev
```

Open the URL Vite prints (usually `http://localhost:5173`). Nothing else is needed.

| Command | What it does |
| --- | --- |
| `npm install` | Downloads Vite and `@supabase/supabase-js` into `node_modules/`. Run once. |
| `npm run dev` | Starts the local development server with automatic reload. |
| `npm run build` | Creates an optimised production copy in `dist/`. |
| `npm run preview` | Previews that `dist/` copy locally. |

On Windows PowerShell, if `npm` is blocked, use `npm.cmd` instead.

---

## Part 2 — Connect Supabase (beginner steps)

### Step 1: Create a free project

1. Go to <https://supabase.com> and sign in.
2. Click **New project**, choose a name and a database password, then wait for it to finish.

### Step 2: Create the tables and security rules

1. In your Supabase dashboard, open **SQL Editor**.
2. Click **New query**.
3. Open `supabase/schema.sql` from this project, copy all of it, and paste it into the editor.
4. Click **Run**. You should see a success message.

That file creates four tables and turns on RLS:

| Table | What it stores |
| --- | --- |
| `food_items` | The menu: name, price, category, image, tag, active flag. |
| `profiles` | Each user's name and role (`student` or `admin`). |
| `orders` | Order number, logged-in student, total, pickup time, status, ETA. |
| `order_items` | Each food line inside an order (name, price, quantity). |

It also inserts the 8 sample foods so your menu is not empty, and automatically creates a
student profile for every new signup.

The file also creates the smart-queue pieces:

| Database object | What it does |
| --- | --- |
| `order_number_seq` + `next_order_number()` | Gives each order a unique `QL-1001`, `QL-1002`, ... number. |
| `get_kitchen_load()` | Counts real orders currently being prepared. |
| `get_queue_stats(order_id)` | Returns real orders-ahead count for **that student's own order only**. |

It also creates a public Storage bucket called `food-images`: everyone can view photos, but only
admins can upload or replace them.

If you already ran an older version of this file, **run it again** before using the new queue or
photo uploads. It is safe to repeat.

### Step 3: Get your URL and publishable key

1. Open **Project Settings → API** (left sidebar, gear icon).
2. Copy **Project URL**, for example `https://abcdefgh.supabase.co`.
3. Copy the **anon / publishable key**. Newer projects show it as a `sb_publishable_...` key.

> **Never copy the `service_role` or `secret` key into this project.**
> Those keys bypass security and must only be used on a trusted server, never in a browser.

### Step 4: Put them in `.env`

Open `.env` in this project and paste your values:

```env
VITE_SUPABASE_URL=https://abcdefgh.supabase.co
VITE_SUPABASE_ANON_KEY=your-publishable-anon-key
```

`.env.example` is a template. `.env` is listed in `.gitignore`, so Git will not upload your keys.

### Step 5: Restart the server

Stop the dev server (`Ctrl + C`) and run `npm.cmd run dev` again. Vite reads `.env` only at startup.

You should see `QueueLess: food loaded from Supabase.` in the browser console.

### Step 6: Create a student account

1. Click **Sign Up** in the navbar and enter a name, email and password (6+ characters).
2. By default Supabase sends a confirmation email. Open it and click the link, then log in.
3. For quick local testing you can turn off confirmation in
   **Authentication → Providers → Email → Confirm email**, but leave it on for a real app.

### 7. (Optional) Make one account an admin

Sign up first, then in **SQL Editor** run this (replace the email with your staff email):

```sql
update public.profiles
set app_role = 'admin'
where id = (select id from auth.users where email = 'staff@college.edu');
```

Log out and back in, then open the **Admin** link in the footer to use the dashboard.

### 8. Place an order

Now add food to the cart, go to checkout, confirm, and your order will appear in **My Orders**,
loaded from Supabase. An admin can see every order on the Admin page and change its status.

---

## Part 3 — How the code is connected

- `src/services/supabase.js` creates one client with the public URL and anon key.
  If either value is missing, `supabase` is `null` and every function falls back safely.
- `src/main.js` calls `fetchFoodItems()` once at startup and replaces the sample list with
  database rows using `setFoods()` from `src/data/food.js`.
- `src/pages/login.js` calls `signUpStudent()`, `signInStudent()` and `signOutStudent()` from
  Supabase Auth when configured; otherwise it uses the old localStorage behaviour.
- `src/pages/checkout.js` asks the real kitchen load, saves the order, and clears the cart.
- `src/pages/orders.js` inserts into `orders` first, then `order_items`. It reads them back,
  refreshes every 8 seconds, and asks `get_queue_stats()` for the real queue position.
- `src/services/queue.js` holds the simple ETA formula and the localStorage fallback.
- `src/components/foodcard.js` asks `foodImageUrl()` for each photo. A food with a Storage path
  uses that public URL; otherwise it keeps its old image URL.
- The Admin dashboard can upload photos; `uploadFoodImage()` writes to Storage and saves only the
  path in `food_items.storage_path`.
- The old "token popup" was removed; **Place Order** now goes to the real checkout page.

---

## Part 4 — How smart queue management works

### 1. Unique order numbers

The browser **does not make up a number**. `orders.order_number` has a database default that calls
`next_order_number()`. That function reads a PostgreSQL sequence (`QL-1001`, `QL-1002`, ...).
Two students clicking Confirm at the same moment still get different numbers, and the
`unique` constraint on the column is a second safety net.

In localStorage demo mode, the app simply takes the highest saved number and adds one. No random
digits, so the number still matches an order that actually exists.

### 2. Orders ahead

"Orders ahead" means **real active orders placed before yours**. Active means status
`Received` or `Preparing`; a `Ready` or `Picked up` order is no longer in the kitchen queue.

The app calls `get_queue_stats(your_order_id)`. The SQL function checks
`o.user_id = auth.uid()`, so a student can only ask about their own order. It returns only counts,
never names or emails of other students.

### 3. Preparation estimate

The rule is deliberately simple:

```
minutes = 5 + (2 × your item count) + (2 × orders ahead)
displayed as minutes–minutes+5
```

Example: 2 items and 3 orders ahead → `5 + 4 + 6 = 15`, shown as **15–20 min**.
The tracking page recalculates this as the queue changes instead of showing a frozen number.

### 4. Live status

While **My Orders** is open, the page reloads Supabase every 8 seconds. When staff change the
status in the Admin dashboard, the student's timeline updates without a refresh. Polling stops
when you leave the page or the order is picked up.

### 5. Ready notification

At checkout the app asks permission for browser notifications (this must happen on a click).
When the status changes to `Ready`, you get an in-page green banner and, if permission was
granted, a system notification. Notifications only work while the page is open; they are a
convenience, not a guarantee. The "Enable ready alerts" button on the tracking page can ask
again later. Each order notifies once.

### 6. Pickup time

Checkout still lets you choose **As soon as possible**, 12:30 PM, 1:00 PM, 1:30 PM or 2:00 PM.
It is saved in `orders.pickup_time` and shown again on the tracking and admin pages. The ETA is
about cooking; the pickup slot is about when you arrive.

---

## Part 5 — Food photos in Supabase Storage

### How it works

1. `supabase/schema.sql` creates a **public bucket** named `food-images`.
2. Each food row has an optional `storage_path`, for example `food-1.jpg`.
3. `foodImageUrl(food)` returns the bucket's public URL when a path exists. If it is empty,
   the card keeps using the old `image` value (`/images/idli.jpg` or the original URL).
4. In the **Admin** dashboard, each food has a small file picker and **Upload** button.
5. Uploading writes the file to Storage and saves only its path in `food_items.storage_path`.
   Returning to **Menu** or **Home** shows the new photo immediately.

Nothing breaks if you never upload anything: the existing images stay exactly as they are.

### Security

- The bucket is public for **reading**, so students do not need to be logged in to see photos.
- Only users whose `profiles.app_role = 'admin'` can upload, replace or delete files.
- The column grant on `food_items` lets staff update **only `storage_path`**, not price or name.
- No secret or service-role key is needed anywhere.

### Size limit

The Admin screen accepts JPG, PNG or WEBP files up to 5 MB. The bucket policy allows uploads;
the check in the screen is just a friendly early warning.

---

### Row Level Security, explained simply

RLS is like a guard on every table. Even though the browser has the public anon key, the guard
checks who is logged in before allowing a row to be read or changed:

- Everyone can read `food_items` where `active = true`. Nobody in the browser can edit food or prices.
- A student can read **only their own** orders — the policy compares `auth.uid()` with `user_id`.
- A student can insert an order only with their own `user_id`.
- A student can insert order items only into an order they own.
- The status demo button exists only in localStorage mode. With Supabase configured, students
  watch real status changes; only staff change status. Column-level grants stop anyone in the
  browser changing the total or any other column.
- `profiles`: a user reads only their own role. A `SECURITY DEFINER` helper called `is_admin()`
  lets policies check the role safely.
- Admins can read all orders and order items, and change only the `status` column of any order.
- Admins can update only `storage_path` on food rows, and only admins can write to Storage.
- There are no delete policies on orders or items, so nobody in the browser can delete them.

The service-role key is never used anywhere in this project.

---

## Project structure

```
QueueLess/
├── index.html
├── package.json
├── .env                  # Your keys (gitignored)
├── .env.example          # Template with comments
├── supabase/
│   └── schema.sql        # Tables + RLS policies + sample food
├── public/
│   └── images/           # idli.jpg, dosa.jpg, poori.jpg
└── src/
    ├── main.js
    ├── style.css
    ├── pages/
    │   ├── home.js
    │   ├── login.js
    │   ├── menu.js
    │   ├── checkout.js
    │   ├── cart.js
    │   ├── orders.js
    │   └── admin.js
    ├── components/
    │   ├── navbar.js
    │   ├── foodcard.js
    │   └── footer.js
    ├── data/
    │   └── food.js
    └── services/
        ├── supabase.js
        └── queue.js       # ETA formula + real/LocalStorage queue counts
```

## If something goes wrong

- **Menu still shows sample data:** `.env` values are empty or the server was not restarted.
- **`could not load orders from Supabase` in console:** run `supabase/schema.sql` again and check
  that you copied the publishable key, not a random string.
- **`Please log in before placing an order`:** sign up or log in first; RLS requires `auth.uid()`.
- **Email confirmation delay:** check your inbox/spam, or disable confirmation for local testing.
- **"Queue counts are unavailable":** re-run `supabase/schema.sql` so `get_queue_stats()` exists.
- **Order number still looks random:** old orders keep their old numbers; new ones use `QL-1001+`.
- **No notification:** the page must stay open, and notifications must be allowed in browser settings.

## Next steps (one at a time)

1. Let staff edit pickup slots and kitchen capacity from the Admin page.
2. Add email notifications when an order is ready (works even with the tab closed).
3. Add a real staff login flow separate from student accounts.
