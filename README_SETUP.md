# JoeyHealth - Setup Instructions

## 1. Supabase Setup
This application requires a Supabase backend.
1. Create a new project at [supabase.com](https://supabase.com).
2. Go to the **SQL Editor** in your Supabase dashboard.
3. Copy the contents of the file `supabase/schema.sql` (in your project folder) and run it to create the database tables.
4. Go to **Project Settings > API**.
5. Copy the **Project URL** and **anon public key**.

## 2. Environment Configuration
1. Open `.env.local` in the root of the project.
2. Replace the placeholder values with your actual Supabase credentials:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```

## 3. Running the App
1. Open a terminal in the project folder.
2. Run the development server:
   ```bash
   npm run dev
   ```
3. Open [http://localhost:3000](http://localhost:3000) in your browser.

## 4. Importing Data
1. Navigate to the **Import Data** page.
2. Upload `Joey_health_tracker meds.csv` to the **Medications Import** section.
   - Wait for the logs to show "Medication import complete."
3. Upload `Joey_health_tracker event.csv` to the **Events Import** section.
   - This will also import Diet changes automatically.
   - Wait for the logs to show "Events processing complete."
4. Return to the **Dashboard** to view the active medications and timeline.
