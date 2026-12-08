-- Remember each demo lead's original status so the nightly reset can restore it.
ALTER TABLE leads ADD COLUMN seed_status TEXT;

UPDATE leads SET seed_status = CASE email
  WHEN 'fabiola@example.com' THEN 'replied'
  WHEN 'wesner@example.com' THEN 'replied'
  WHEN 'claire.moreau@example.com' THEN 'won'
  WHEN 'tom.b@example.com' THEN 'lost'
  ELSE 'new'
END
WHERE source = 'demo';
