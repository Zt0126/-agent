-- Add contact_phone column to jobs table
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS contact_phone TEXT NOT NULL DEFAULT '';
