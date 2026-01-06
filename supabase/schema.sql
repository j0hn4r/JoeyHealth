-- Medications Table
CREATE TABLE IF NOT EXISTS medications (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  form TEXT,
  default_strength TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Regimens Table
CREATE TABLE IF NOT EXISTS regimens (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  medication_id UUID REFERENCES medications(id) ON DELETE CASCADE,
  start_date DATE NOT NULL,
  end_date DATE, -- NULL implies currently active
  dosage TEXT,
  frequency TEXT,
  reason TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Events Table
CREATE TABLE IF NOT EXISTS events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  date TIMESTAMPTZ NOT NULL,
  category TEXT NOT NULL, -- e.g. 'Vet visit', 'Clinical sign'
  severity INTEGER CHECK (severity >= 1 AND severity <= 5),
  details TEXT,
  notes TEXT,
  trigger TEXT,
  action TEXT,
  outcome TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Diet Table
CREATE TABLE IF NOT EXISTS diet (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  food_brand TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE,
  created_at TIMESTAMPTZ DEFAULT now()
);
