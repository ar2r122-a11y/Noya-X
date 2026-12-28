-- Admin account for ar2r122@gmail.com (password held in the vault as "Noya X — admin login").
-- Applied with: wrangler d1 execute noya-x --remote --file=./migrations/0002_admin_seed.sql
INSERT INTO users (id, email, password_hash, salt, role, is_active, created_at)
VALUES ("usr_admin_ar2r122", "ar2r122@gmail.com", "zINgccjOmlxqM4ZqGnFYlgVoppWEZngft/PeKGCFE/g=", "xu9rnTBk6B3D9IXMe7pSOg==", "admin", 1, 1798500050607)
ON CONFLICT(email) DO UPDATE SET role = "admin", password_hash = excluded.password_hash, salt = excluded.salt, is_active = 1;
