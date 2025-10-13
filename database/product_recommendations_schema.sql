-- Product Recommendations Table
CREATE TABLE IF NOT EXISTS recommended_products (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  category TEXT NOT NULL, -- 'skincare', 'grooming', 'supplements', 'styling', 'fitness'
  subcategory TEXT, -- 'cleanser', 'moisturizer', 'beard_oil', etc.
  product_name TEXT NOT NULL,
  brand TEXT,
  description TEXT NOT NULL,
  affiliate_url TEXT NOT NULL,
  image_url TEXT,
  price_range TEXT, -- '$', '$$', '$$$'
  target_issues TEXT[] NOT NULL, -- ['acne', 'jawline', 'dark_circles', 'skin_texture']
  rating DECIMAL(2,1) DEFAULT 4.5,
  priority INTEGER DEFAULT 5, -- 1-10, higher = more recommended
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index for fast lookups by target issues
CREATE INDEX idx_target_issues ON recommended_products USING GIN (target_issues);
CREATE INDEX idx_category ON recommended_products(category);
CREATE INDEX idx_priority ON recommended_products(priority DESC);

-- Affiliate Click Tracking Table
CREATE TABLE IF NOT EXISTS affiliate_clicks (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id UUID REFERENCES recommended_products(id) ON DELETE CASCADE,
  report_id UUID REFERENCES analysis_reports(id) ON DELETE CASCADE,
  clicked_at TIMESTAMPTZ DEFAULT NOW(),
  user_agent TEXT,
  referrer TEXT
);

-- RLS Policies
ALTER TABLE recommended_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE affiliate_clicks ENABLE ROW LEVEL SECURITY;

-- Everyone can read products (no auth required)
CREATE POLICY "Public read access to products"
  ON recommended_products FOR SELECT
  TO public
  USING (true);

-- Only authenticated users can track clicks
CREATE POLICY "Users can create their own click records"
  ON affiliate_clicks FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Users can only view their own clicks
CREATE POLICY "Users can view their own clicks"
  ON affiliate_clicks FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Seed data with example products
INSERT INTO recommended_products (category, subcategory, product_name, brand, description, affiliate_url, price_range, target_issues, priority) VALUES
  ('skincare', 'cleanser', 'CeraVe Hydrating Facial Cleanser', 'CeraVe', 'Gentle, non-stripping cleanser with ceramides and hyaluronic acid. Ideal for improving skin texture and hydration.', 'https://amazon.com/your-affiliate-link', '$', ARRAY['skin_texture', 'dry_skin', 'dullness'], 9),
  ('skincare', 'moisturizer', 'The Ordinary Natural Moisturizing Factors', 'The Ordinary', 'Lightweight, effective moisturizer that strengthens skin barrier. Essential for all skin types.', 'https://amazon.com/your-affiliate-link', '$', ARRAY['skin_texture', 'dry_skin', 'fine_lines'], 10),
  ('skincare', 'sunscreen', 'La Roche-Posay Anthelios SPF 50', 'La Roche-Posay', 'Broad spectrum protection preventing premature aging and hyperpigmentation.', 'https://amazon.com/your-affiliate-link', '$$', ARRAY['skin_aging', 'sun_damage', 'hyperpigmentation'], 10),
  ('grooming', 'beard_oil', 'Honest Amish Beard Oil', 'Honest Amish', 'Natural beard conditioning oil for fuller, healthier beard growth and facial definition.', 'https://amazon.com/your-affiliate-link', '$', ARRAY['beard_growth', 'jawline', 'grooming'], 7),
  ('supplements', 'collagen', 'Vital Proteins Collagen Peptides', 'Vital Proteins', 'Supports skin elasticity, hair growth, and joint health. Improves skin quality over 3-6 months.', 'https://amazon.com/your-affiliate-link', '$$', ARRAY['skin_quality', 'aging', 'fine_lines'], 6),
  ('grooming', 'dermaroller', '0.5mm Microneedling Derma Roller', 'Generic', 'Promotes collagen production for skin texture improvement and scar reduction. Use with caution.', 'https://amazon.com/your-affiliate-link', '$', ARRAY['skin_texture', 'acne_scars', 'fine_lines'], 5),
  ('styling', 'hair_product', 'American Crew Fiber', 'American Crew', 'High-hold, low-shine styling product for modern, structured hairstyles that complement face shape.', 'https://amazon.com/your-affiliate-link', '$', ARRAY['hairstyle', 'grooming', 'style'], 8),
  ('fitness', 'face_exerciser', 'Jawzrsize Jaw Exerciser', 'Jawzrsize', 'Targets jaw muscles for potential definition improvement. Results vary, use as supplement to fat loss.', 'https://amazon.com/your-affiliate-link', '$', ARRAY['jawline', 'facial_definition'], 4),
  ('skincare', 'retinol', 'The Ordinary Retinol 0.5% in Squalane', 'The Ordinary', 'Anti-aging powerhouse for fine lines, texture, and tone. Start slow, build tolerance.', 'https://amazon.com/your-affiliate-link', '$', ARRAY['aging', 'fine_lines', 'skin_texture'], 8);

COMMENT ON TABLE recommended_products IS 'Curated product recommendations with affiliate links for facial improvement based on AI analysis';
COMMENT ON TABLE affiliate_clicks IS 'Tracks user clicks on affiliate product links for analytics and optimization';
