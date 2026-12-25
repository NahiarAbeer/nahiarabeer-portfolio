# Nahiar Abeer: Portfolio

Live: https://nahiarabeer.github.io/nahiarabeer-portfolio/
Edit: https://nahiarabeer.github.io/nahiarabeer-portfolio/admin.html

## একবারের setup

1. এই folder-এর সব file GitHub repo-তে upload করুন।
2. Supabase → class routine-এর project → **SQL Editor** → `setup-portfolio.sql`-এর পুরোটা paste করে **Run**। শেষে শুধু আপনার Gmail দেখানোর কথা।
3. Supabase → **Authentication → URL Configuration → Redirect URLs**-এ যোগ করুন:
   `https://nahiarabeer.github.io/nahiarabeer-portfolio/admin.html`
   Site URL বদলাবেন না, ওটা class routine-এর।
4. Edit পেজ খুলে Google দিয়ে sign in করুন।

## কোথায় কী

| File | কাজ |
|---|---|
| `index.html`, `style.css`, `site.js` | সবাই যে পেজ দেখে |
| `game.js` | Beach run game |
| `admin.html`, `admin.js` | Edit করার পেজ |
| `content.js` | Database-এর ঠিকানা, আর শুরুর তথ্য |
| `supabase.js` | Library, হাতে বদলাবেন না |
| `img/scene.png` | Pixel sunset |

Contact link-গুলো `index.html`-এর নিচের দিকে আছে।

## ভুলে কিছু মুছে গেলে

শেষ ৩০টি version database-এ থাকে। Supabase SQL Editor-এ আগেরটা ফেরাতে:

```sql
update public.portfolio set data =
  (select data from public.portfolio_history order by saved_at desc limit 1)
where id = 1;
```

## Rules for an AI assistant

- Plain HTML, CSS and JavaScript. No framework, no build step. Design for 360px phones first and keep pages light.
- Put content on the page as text (`textContent`), never `innerHTML`.
- The database is shared with the class routine site (`ct-routine`). Touch only the `portfolio*` tables and the `portfolio` bucket.
- Never disable Row Level Security, and never put a secret or service_role key in any file.
- After changing `style.css` or any `.js` file, raise the number in `?v=2` in both `index.html` and `admin.html`. Otherwise browsers may mix old and new files.
