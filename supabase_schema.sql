-- ==========================================================================
-- CAMPUS LOST & FOUND MATCHING ENGINE - SUPABASE DATABASE SCHEMA
-- Execute this script in your Supabase SQL Editor (Dashboard > SQL Editor)
-- ==========================================================================

-- 1. CREATE TABLE: lost_items
-- Stores all items reported as missing by students or staff.
CREATE TABLE IF NOT EXISTS lost_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    incident_date TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    location TEXT NOT NULL,
    description TEXT NOT NULL,
    contact_info TEXT NOT NULL,
    status TEXT DEFAULT 'active' NOT NULL,
    image_url TEXT
);

-- 2. CREATE TABLE: found_items
-- Stores items picked up across campus with verification questions.
CREATE TABLE IF NOT EXISTS found_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    incident_date TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    location TEXT NOT NULL,
    description TEXT NOT NULL,
    security_question TEXT NOT NULL,
    finder_contact TEXT DEFAULT 'Campus Security Desk' NOT NULL,
    status TEXT DEFAULT 'active' NOT NULL,
    image_url TEXT
);

-- Ensure columns exist if tables were created prior to schema updates
ALTER TABLE lost_items ADD COLUMN IF NOT EXISTS incident_date TIMESTAMPTZ DEFAULT NOW() NOT NULL;
ALTER TABLE found_items ADD COLUMN IF NOT EXISTS incident_date TIMESTAMPTZ DEFAULT NOW() NOT NULL;
ALTER TABLE found_items ADD COLUMN IF NOT EXISTS finder_contact TEXT DEFAULT 'Campus Security Desk' NOT NULL;

-- Enforce safe image_url size & prefix bounds (blocks oversized/arbitrary external URLs)
DO $$
BEGIN
    ALTER TABLE lost_items ADD CONSTRAINT lost_image_url_check
        CHECK (image_url IS NULL OR (char_length(image_url) <= 200000 AND (image_url LIKE 'data:image/%' OR image_url LIKE 'https://images.unsplash.com/%')));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
    ALTER TABLE found_items ADD CONSTRAINT found_image_url_check
        CHECK (image_url IS NULL OR (char_length(image_url) <= 200000 AND (image_url LIKE 'data:image/%' OR image_url LIKE 'https://images.unsplash.com/%')));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- 3. CREATE TABLE: claims
-- Stores ownership verification claims submitted against found items.
CREATE TABLE IF NOT EXISTS claims (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    found_item_id UUID NOT NULL REFERENCES found_items(id) ON DELETE CASCADE,
    answer TEXT NOT NULL,
    claimant_contact TEXT NOT NULL,
    status TEXT DEFAULT 'pending' NOT NULL
);

-- ==========================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- Supabase enforces security at the PostgreSQL row level.
-- Because this is a public campus utility hosted statically on GitHub Pages,
-- we grant the anon (public) role read and insert permissions.
-- ==========================================================================

-- Enable Row Level Security on all tables
ALTER TABLE lost_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE found_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE claims ENABLE ROW LEVEL SECURITY;

-- Policies for lost_items
DROP POLICY IF EXISTS "Allow public read access on lost_items" ON lost_items;
CREATE POLICY "Allow public read access on lost_items" 
    ON lost_items FOR SELECT 
    USING (true);

DROP POLICY IF EXISTS "Allow public insert on lost_items" ON lost_items;
CREATE POLICY "Allow public insert on lost_items" 
    ON lost_items FOR INSERT 
    WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public update on lost_items" ON lost_items;
CREATE POLICY "Allow public update on lost_items" 
    ON lost_items FOR UPDATE 
    USING (true)
    WITH CHECK (true);

-- Policies for found_items
DROP POLICY IF EXISTS "Allow public read access on found_items" ON found_items;
CREATE POLICY "Allow public read access on found_items" 
    ON found_items FOR SELECT 
    USING (true);

DROP POLICY IF EXISTS "Allow public insert on found_items" ON found_items;
CREATE POLICY "Allow public insert on found_items" 
    ON found_items FOR INSERT 
    WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public update on found_items" ON found_items;
CREATE POLICY "Allow public update on found_items" 
    ON found_items FOR UPDATE 
    USING (true)
    WITH CHECK (true);

-- Policies for claims
DROP POLICY IF EXISTS "Allow public read access on claims" ON claims;
CREATE POLICY "Allow public read access on claims"
    ON claims FOR SELECT
    USING (true);

DROP POLICY IF EXISTS "Allow public insert on claims" ON claims;
CREATE POLICY "Allow public insert on claims"
    ON claims FOR INSERT
    WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public update on claims" ON claims;
CREATE POLICY "Allow public update on claims"
    ON claims FOR UPDATE
    USING (true)
    WITH CHECK (true);

-- ==========================================================================
-- REALISTIC SEED DATA (OPTIONAL BUT RECOMMENDED)
-- Insert sample items to test our matching engine immediately!
-- ==========================================================================

-- Sample Lost Items
INSERT INTO lost_items (title, category, location, description, contact_info) VALUES
('Matte Blue Hydro Flask 32oz', 'Bottles & Containers', 'Central Library', 'Has an NASA sticker and a minor dent at the bottom.', 'alex.student@campus.edu'),
('Dell Inspiron 15 Laptop', 'Electronics', 'Tech Block / Computer Labs', 'Silver chassis, black neoprene sleeve, stickers of GitHub and React.', 'sam99@campus.edu'),
('Black Leather Fossil Wallet', 'Cards & ID', 'Main Cafeteria / Canteen', 'Contains student ID card for John Doe and Metro transit pass.', '+91 98765 12345'),
('Scientific Calculator Casio fx-991EX', 'Bags & Stationery', 'Science & Engineering Block', 'Has name initials JD written in permanent marker on battery cover.', 'j.doe@campus.edu');

-- Sample Found Items
INSERT INTO found_items (title, category, location, description, security_question) VALUES
('Blue Stainless Water Bottle', 'Bottles & Containers', 'Central Library', 'Navy blue insulated flask found near 2nd floor reading cubicle.', 'What space agency sticker is on the flask?'),
('Dell Laptop with Charger', 'Electronics', 'Tech Block / Computer Labs', 'Found under desk in Computer Lab 3.', 'Describe the specific software stickers on the laptop lid.'),
('Men Wallet Leather', 'Cards & ID', 'Main Cafeteria / Canteen', 'Dark brown/black folding wallet found on the lunch counter.', 'What is the full name on the student ID card inside?'),
('Titan Analog Wristwatch', 'Clothing & Accessories', 'Sports Complex / Ground', 'Silver metallic strap, blue dial, found near the basketball court.', 'What brand name and emblem are engraved on the buckle?');

