# NEXUS — Personal Finance Dashboard
 
A full-stack personal finance tracker where users log in, record income and expenses, set monthly budgets, track savings goals and view analytics. Built with vanilla JavaScript and Supabase (Auth, Postgres, Edge Functions).
 
**Live demo:** https://aarnajais.github.io/nexus-finance-dashboard/
 
**Demo account** (so you can explore without signing up):
 
- Email: `you@gmail.com`
- Password: `example@123`
 
> Please use the demo account only for testing. Data on it may be reset.
 
## Screenshots
 
| Dashboard | Analytics |
| --- | --- |
| ![Dashboard](screenshots/dashboard.png) | ![Analytics](screenshots/analytics.png) |
 
| Budgets and goals | Mobile |
| --- | --- |
| ![Budgets](screenshots/budgets.png) | ![Mobile](screenshots/mobile.png) |
 
## Features
 
**Money tracking**
- Add, edit and delete transactions (income or expense) with category, date and notes
- Search and filter by type and category
- Export all transactions to CSV (with protection against spreadsheet formula injection)
- Live summary cards: balance, income, expenses and savings
 
**Analytics**
- Spending doughnut chart with a period filter (this month, last month, last 3 months)
- Income vs expenses bar chart for the last 6 months
- Highest spending category, daily average, largest expense and transaction count
- Top 5 expenses and savings rate
 
**Planning**
- Monthly budgets per category with progress bars and over-budget warnings
- Savings goals with progress tracking and contributions
- Recent activity feed
 
**Account and preferences**
- Email and password authentication (Supabase Auth)
- Profile, change email, change password, phone number
- Permanent account deletion through a Supabase Edge Function that checks the user's email server-side
- Display currency: INR, USD, EUR or GBP (changes the symbol and number format only; amounts are not converted)
- Dark and light themes
- Responsive layout with a mobile bottom navigation bar
 
## Tech stack
 
- **Frontend:** HTML, CSS, JavaScript (no framework)
- **Backend:** Supabase (PostgreSQL, Auth, Row Level Security, Edge Functions)
- **Charts:** Chart.js
- **Icons and fonts:** Font Awesome, Google Fonts (DM Sans, Manrope)
- **Hosting:** GitHub Pages
 
## Security
 
- **Row Level Security is enabled on every table** (`profiles`, `transactions`, `budgets`, `savings_goals`). Policies restrict each user to their own rows using `auth.uid()`.
- User-provided text is inserted with `textContent` rather than `innerHTML` to prevent XSS.
- Account deletion runs in an Edge Function, so the service-role key never reaches the browser.
- Only the public anon key is used in the frontend.
 
## Project structure
 
```
nexus-finance-dashboard/
├── index.html            # Main dashboard
├── auth.html             # Login and sign-up
├── css/
│   ├── style.css
│   ├── dashboard.css
│   └── responsive.css
└── js/
    ├── supabase.js       # Supabase client
    ├── auth-guard.js     # Redirects logged-out users
    ├── toast.js          # Notifications
    ├── storage.js
    ├── currency.js       # Currency formatting helpers
    ├── transactions.js   # Transaction CRUD, filters, CSV export
    ├── analytics.js      # Charts, budgets, savings goals
    ├── recent-activity.js
    └── main.js           # App entry point, settings, account management
```
 
## Database tables
 
| Table | Main columns |
| --- | --- |
| `profiles` | `id`, `full_name`, `phone_number` |
| `transactions` | `id`, `user_id`, `type`, `amount`, `title`, `category`, `date`, `notes` |
| `budgets` | `id`, `user_id`, `category`, `monthly_limit`, `month` |
| `savings_goals` | `id`, `user_id`, `title`, `target_amount`, `current_amount` |
 
## Run it locally
 
1. Clone the repo:
   ```bash
   git clone https://github.com/aarnajais/nexus-finance-dashboard.git
   cd nexus-finance-dashboard
   ```
2. Create a free project at [supabase.com](https://supabase.com) and create the four tables above.
3. Enable Row Level Security on each table and add policies so users can only access their own rows (`auth.uid() = user_id`, or `auth.uid() = id` for `profiles`).
4. Put your project URL and **anon** key in `js/supabase.js`.
5. Serve the folder with any static server, for example the VS Code **Live Server** extension, and open `index.html`.
 
## What I learned
 
- Designing a multi-user app where the database, not the frontend, enforces who can see what (Row Level Security)
- Handling async state, loading and error cases in a vanilla JavaScript app
- Building accessible, responsive UI without a framework
- Keeping display logic (currency formatting) separate from stored data
 
## Roadmap
 
- Convert amounts between currencies using exchange rates
- Recurring transactions
- Edit and delete savings goals
- Automated tests (Playwright for the UI, Jest for the helpers)
 
## Author
 
**Aarna Jaiswal** — BCA student at Chitkara University
 
[GitHub](https://github.com/aarnajais) · [LinkedIn](https://www.linkedin.com/in/aarna-jaiswal/)
 
