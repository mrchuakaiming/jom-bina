-- Add a mission type so missions describe the kind of cultural activity,
-- such as visiting a place, playing traditional games, or trying food.

ALTER TABLE public.missions
ADD COLUMN IF NOT EXISTS mission_type text NOT NULL DEFAULT 'place visit';

-- Constrain mission types to the supported set; the app validates the same
-- list before insert, and this guard keeps the database boundary strict.
-- The constraint add is idempotent because databases migrated before the
-- rename already have this constraint from the original 20261206170000 file.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'missions_mission_type_check'
  ) THEN
    ALTER TABLE public.missions
    ADD CONSTRAINT missions_mission_type_check CHECK (mission_type IN (
      'place visit',
      'traditional games',
      'dance',
      'singing',
      'arts and crafts',
      'language',
      'traditional food',
      'making friends',
      'other'
    ));
  END IF;
END $$;
