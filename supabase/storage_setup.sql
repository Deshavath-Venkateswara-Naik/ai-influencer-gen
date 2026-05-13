-- ============================================================
-- STORAGE BUCKETS SETUP
-- Run this in Supabase SQL Editor after applying migrations
-- ============================================================

-- Bucket for anchor portraits (identity-critical, private)
INSERT INTO storage.buckets (id, name, public)
VALUES ('anchor-portraits', 'anchor-portraits', false)
ON CONFLICT (id) DO NOTHING;

-- Bucket for generated scene images (served publicly via CDN)
INSERT INTO storage.buckets (id, name, public)
VALUES ('generated-assets', 'generated-assets', true)
ON CONFLICT (id) DO NOTHING;

-- Bucket for processed/cropped social-ready images
INSERT INTO storage.buckets (id, name, public)
VALUES ('social-ready', 'social-ready', true)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS: Users own their files
CREATE POLICY "portraits_owner" ON storage.objects
    FOR ALL USING (
        bucket_id = 'anchor-portraits'
        AND (storage.foldername(name))[1] = auth.uid()::text
    );

CREATE POLICY "assets_owner_write" ON storage.objects
    FOR INSERT WITH CHECK (
        bucket_id IN ('generated-assets', 'social-ready')
        AND (storage.foldername(name))[1] = auth.uid()::text
    );

CREATE POLICY "assets_public_read" ON storage.objects
    FOR SELECT USING (bucket_id IN ('generated-assets', 'social-ready'));
