# How to Connect the Website to the Database (super simple version)

Think of it like this:

- Your **website** is like a puppet show. It's what people see and click on.
- Your **database** (Supabase) is like a filing cabinet backstage. It holds all the real information — the list of mentors, the scholarships, the reviews people write.
- The **schema.sql** file is a set of instructions that builds the filing cabinet and puts the first folders in it.

Right now, the filing cabinet doesn't exist yet. You're going to build it. It takes about 3 minutes and there is no coding involved — just copy, paste, and click one button.

---

## Step 1: Open your Supabase project

1. Go to [supabase.com](https://supabase.com) in your browser and log in.
2. Click on your project. (Its address is `ncyuzxqjplfdigayfsha.supabase.co` — that's the same one already wired into the website's code, so you don't need to change anything there.)

You should now see a dashboard with a sidebar full of icons.

## Step 2: Find the SQL Editor

1. Look at the left sidebar.
2. Find the icon that looks like `</>` or says **SQL Editor**. Click it.
3. Click the **"New query"** button. You'll see a big empty white box — that's where you type (or in our case, paste) instructions for the database.

## Step 3: Copy the instructions

1. In your project files, open the file called `supabase/schema.sql`.
2. Select **all** the text inside it (click inside the file, press `Ctrl+A` on Windows or `Cmd+A` on Mac).
3. Copy it (`Ctrl+C` or `Cmd+C`).

## Step 4: Paste and run it

1. Go back to the Supabase SQL Editor tab.
2. Click inside the big empty white box and paste (`Ctrl+V` or `Cmd+V`).
3. Look for a green **"Run"** button (usually bottom-right, or press `Ctrl+Enter` / `Cmd+Enter`).
4. Click it.

Wait a second. You should see a green success message like "Success. No rows returned." That means it worked! You just built:
- 6 filing cabinet drawers (called **tables**): `mentors`, `opportunities`, `reviews`, `support_tickets`, `bookings`, `student_profiles`
- Filled 2 of them (`mentors` and `opportunities`) with the same mentors and scholarships already shown on the website
- Set up rules so visitors can safely add reviews and messages, without being able to peek at other people's private messages

## Step 5: Check it actually worked

1. In the left sidebar, click **Table Editor**.
2. You should now see a list of tables: `mentors`, `opportunities`, `reviews`, `support_tickets`, `bookings`, `student_profiles`.
3. Click on `mentors`. You should see 10 rows already sitting there, with real names like "Aarti Deshmukh".

If you see that, you're done. The filing cabinet is built and stocked.

## Step 6: Open the website and watch it connect

1. Open `index.html` in your browser (or however you're hosting the site).
2. Go to the **Mentors** page.
3. That list of mentors you're looking at? It just traveled from the Supabase filing cabinet into your browser. No code changes needed — the website already knows how to ask Supabase for this data (that's what `js/supabase-client.js` does).

To *prove* it's really connected and not just coincidence:
1. Go back to Supabase → **Table Editor** → `mentors`.
2. Click into any mentor's row and change their `name` to something silly, like "Test Mentor 123".
3. Click the checkmark/save.
4. Go back to your website and reload the Mentors page.
5. You should see "Test Mentor 123" appear. That's the connection working — change the filing cabinet, the puppet show changes too.

(Don't forget to change the name back afterward!)

## What happens if something goes wrong?

- **The website still shows the normal mentors even though I haven't set up Supabase yet.** That's on purpose! The website has its own backup copy of the mentor list built in, so it never looks broken while you're setting things up. Once Supabase is connected, it quietly switches over.
- **I ran the SQL and got a red error message.** Most likely you ran it twice. Look at the error — if it says something like "already exists," that's fine, it just means that part was already built. You can safely re-run the whole file any time; it's designed not to duplicate the mentors and scholarships (that's what `on conflict do nothing` means in the file).
- **I want to add a new mentor without touching any code.** Go to Table Editor → `mentors` → click **Insert row** → fill in the fields → Save. Reload the Mentors page on the website. Your new mentor is there.

That's the whole thing. You now have a real, working, editable database behind your website.
