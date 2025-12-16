-- Insert sample products
INSERT INTO products (name, sku, category, price, stock_quantity, reorder_point, description, image_url) VALUES
('Sleek Smartwatch Pro', 'SW-4829-KM', 'Electronics', 35.99, 100, 20, 'Advanced smartwatch with health monitoring features', 'https://cdn.shopify.com/s/files/1/0057/8938/4802/files/lifestyle-render_7e4ff0fd-6dde-4158-8dcf-ea4f9c5b6e2c.jpg?v=1727319135'),
('Noise-Cancelling Headphones', 'NC-1234-HP', 'Electronics', 249.00, 5, 10, 'Premium wireless headphones with active noise cancellation', 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=200&h=200&fit=crop'),
('Luxurious Leather Handbag', 'LH-5678-BG', 'Fashion', 120.00, 0, 5, 'Elegant leather handbag for professional use', 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=200&h=200&fit=crop'),
('Minimalist LED Desk Lamp', 'ML-9012-LP', 'Home & Garden', 55.00, 25, 15, 'Modern desk lamp with adjustable brightness', 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=200&h=200&fit=crop'),
('Ergonomic Office Chair', 'EO-3456-CH', 'Furniture', 199.99, 8, 12, 'Comfortable office chair with lumbar support', 'https://images.unsplash.com/photo-1506439773649-6e0eb8cfb237?w=200&h=200&fit=crop'),
('Stainless Steel Knife Set', 'SS-7890-KS', 'Kitchen', 110.00, 15, 8, 'Professional grade knife set for culinary enthusiasts', 'https://images.unsplash.com/photo-1593618998160-e34014e67546?w=200&h=200&fit=crop'),
('Solar Powered Green Lights', 'SP-2468-GL', 'Home & Garden', 45.00, 30, 10, 'Eco-friendly outdoor lighting solution', 'https://xergy.in/cdn/shop/files/81aeo7Q59uL.jpg?v=1689135794&width=990');

-- Insert sample suppliers
INSERT INTO suppliers (company_name, contact_person, email, phone, address) VALUES
('Tech Distributors Inc.', 'Alice Johnson', 'alice@techdist.com', '555-1001', '123 Tech Drive, Silicon Valley, CA'),
('Office Essentials Co.', 'Bob Williams', 'bob@officeessentials.com', '555-2002', '456 Office Road, Business City, NY'),
('Global Gadgets Ltd.', 'Charlie Brown', 'charlie@globalgadgets.net', '555-3003', '789 Gadget Avenue, Innovation Hub, TX'),
('Digital Dynamics', 'Diana Prince', 'diana@digitaldynamics.com', '555-4004', '101 Cyber Lane, Metropolis, IL'),
('Connect IMF Solutions', 'Ethan Hunt', 'ethan@connectimf.com', '555-5005', '202 Network Street, Future City, GA');

-- Insert supplier-product relationships
INSERT INTO supplier_products (supplier_id, product_id) VALUES
(1, 1), (1, 2), (1, 3),
(2, 4), (2, 5),
(3, 1), (3, 6), (3, 7),
(4, 2), (4, 4),
(5, 1), (5, 6);

-- Insert sample transactions
INSERT INTO transactions (transaction_id, product_id, type, quantity, unit_price, transaction_date) VALUES
('T001', 2, 'sale', 5, 249.00, '2025-09-12'),
('T002', 4, 'purchase', 10, 55.00, '2025-09-10'),
('T003', 1, 'sale', 2, 35.99, '2025-09-13'),
('T004', 6, 'sale', 1, 110.00, '2025-09-14'),
('T005', 2, 'purchase', 20, 249.00, '2025-09-15');