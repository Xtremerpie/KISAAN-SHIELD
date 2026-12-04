-- KISAAN BAZAAR: product image Storage bucket and owner-scoped policies.
-- Run after migrations 001-003 in the Supabase SQL Editor.
-- Upload paths used by the app are: <auth-user-uuid>/<product-uuid>/<filename>.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  TRUE,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET public = TRUE,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

-- Public read is required because the app stores getPublicUrl() values for listings.
DROP POLICY IF EXISTS "kb_product_images_public_read" ON storage.objects;
CREATE POLICY "kb_product_images_public_read"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'product-images');

-- A signed-in farmer can upload only inside their own UUID folder.
DROP POLICY IF EXISTS "kb_product_images_owner_insert" ON storage.objects;
CREATE POLICY "kb_product_images_owner_insert"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'product-images'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
);

-- A farmer can replace or remove only files inside their own UUID folder.
DROP POLICY IF EXISTS "kb_product_images_owner_update" ON storage.objects;
CREATE POLICY "kb_product_images_owner_update"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'product-images'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
)
WITH CHECK (
  bucket_id = 'product-images'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
);

DROP POLICY IF EXISTS "kb_product_images_owner_delete" ON storage.objects;
CREATE POLICY "kb_product_images_owner_delete"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'product-images'
  AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
);
