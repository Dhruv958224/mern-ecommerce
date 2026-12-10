export const categories = [
  { name: "Men's Clothing", slug: 'men', group: 'fashion', description: 'T-shirts, shirts, jeans and more' },
  { name: "Women's Clothing", slug: 'women', group: 'fashion', description: 'Dresses, tops, ethnic wear and more' },
  { name: "Kids' Clothing", slug: 'kids', group: 'fashion', description: 'Comfortable everyday wear for kids' },
  { name: 'Shoes & Footwear', slug: 'footwear', group: 'fashion', description: 'Sneakers, formals, sandals and sports shoes' },
  { name: 'Accessories', slug: 'accessories', group: 'fashion', description: 'Wallets, sunglasses, bags and more' },
  { name: 'Smartphones', slug: 'smartphones', group: 'electronics', description: 'Latest smartphones at the best prices' },
  { name: 'Laptops', slug: 'laptops', group: 'electronics', description: 'Laptops for study, work and gaming' },
  { name: 'Headphones & Earphones', slug: 'headphones', group: 'electronics', description: 'Wireless, wired and noise-cancelling audio' },
  { name: 'Smartwatches', slug: 'smartwatches', group: 'electronics', description: 'Smartwatches and fitness bands' },
  { name: 'Other Electronics', slug: 'other-electronics', group: 'electronics', description: 'Power banks, speakers, chargers and more' },
];

// [category slug, name, brand, price, mrp, stock, sold, featured, description]
export const products = [
  // Men
  ['men', 'Classic Cotton Crew T-Shirt', 'Urban Basics', 499, 999, 120, 340, true, 'Soft 100% cotton crew neck t-shirt with a regular fit. Breathable, durable and perfect for everyday wear.'],
  ['men', 'Slim Fit Stretch Jeans', 'DenimCo', 1499, 2999, 80, 210, true, 'Slim fit jeans with a comfortable stretch fabric. Five-pocket styling and a mid-rise waist.'],
  ['men', 'Oxford Button-Down Shirt', 'Northline', 1299, 2199, 60, 95, false, 'Classic oxford weave shirt with a button-down collar. Works for the office and weekends.'],
  ['men', 'Zip-Up Hooded Sweatshirt', 'Urban Basics', 1799, 2999, 45, 130, false, 'Warm fleece-lined hoodie with a full zip, kangaroo pockets and an adjustable hood.'],
  // Women
  ['women', 'Floral Print Maxi Dress', 'Aria', 1799, 3499, 50, 260, true, 'Flowy maxi dress with a floral print, a cinched waist and a flattering A-line cut.'],
  ['women', 'High-Waist Skinny Jeans', 'DenimCo', 1599, 2799, 70, 180, false, 'High-rise skinny jeans in stretch denim that holds its shape all day.'],
  ['women', 'Ribbed Knit Top', 'Aria', 699, 1299, 90, 150, false, 'Fitted ribbed top with a scoop neck. Easy to layer and pairs well with anything.'],
  ['women', 'Cotton Kurti with Dupatta', 'Ethnica', 1299, 2499, 40, 120, true, 'Straight-fit printed cotton kurti with a matching dupatta. Light and comfortable for daily wear.'],
  // Kids
  ['kids', 'Graphic Print T-Shirt (Pack of 2)', 'TinyTrend', 599, 1199, 100, 175, false, 'Pack of two soft cotton t-shirts with fun prints. Gentle on kids\' skin.'],
  ['kids', 'Denim Dungaree Set', 'TinyTrend', 999, 1799, 35, 60, false, 'Adorable denim dungarees with an inner cotton tee. Adjustable straps for a growing fit.'],
  ['kids', 'Fleece Winter Jacket', 'LittleFox', 1299, 2299, 30, 85, true, 'Cozy fleece jacket with a zip front and two side pockets. Keeps kids warm in cold weather.'],
  // Footwear
  ['footwear', 'Cloudrun Running Shoes', 'StrideX', 2999, 4999, 55, 310, true, 'Lightweight running shoes with a cushioned midsole and a breathable mesh upper.'],
  ['footwear', 'Classic White Sneakers', 'Kicks & Co', 1999, 3499, 65, 245, false, 'Clean, minimal white sneakers with a durable rubber sole. Go with every outfit.'],
  ['footwear', 'Leather Formal Oxford Shoes', 'Heritage', 3499, 5999, 0, 70, false, 'Genuine leather oxford shoes with a cushioned insole. Made for the office and formal events.'],
  ['footwear', 'Comfort Slide Sandals', 'StrideX', 699, 1299, 150, 400, false, 'Soft footbed slides with a quick-dry upper. Ideal for home, travel and the beach.'],
  // Accessories
  ['accessories', 'Leather Bifold Wallet', 'Heritage', 899, 1699, 75, 190, false, 'Slim bifold wallet in genuine leather with card slots, a coin pocket and RFID protection.'],
  ['accessories', 'Polarized Aviator Sunglasses', 'Shade Co', 1299, 2499, 60, 140, true, 'Polarized aviator sunglasses with UV400 protection and a lightweight metal frame.'],
  ['accessories', 'Canvas Backpack 25L', 'Northline', 1599, 2799, 40, 115, false, 'Durable canvas backpack with a padded laptop compartment, side pockets and water-resistant coating.'],
  // Smartphones
  ['smartphones', 'Nova X5 5G (8GB RAM, 128GB)', 'Nova', 24999, 29999, 40, 220, true, '6.6 inch AMOLED display, 50MP triple camera, 5G ready and a 5000mAh battery with fast charging.'],
  ['smartphones', 'Orbit S2 5G (12GB RAM, 256GB)', 'Orbit', 39999, 46999, 25, 150, true, 'Flagship-grade performance, a 120Hz display, a 108MP camera and 65W fast charging.'],
  ['smartphones', 'Lite A1 4G (4GB RAM, 64GB)', 'Nova', 8999, 10999, 90, 310, false, 'Reliable everyday smartphone with a 6.5 inch display, a 13MP camera and a 5000mAh battery.'],
  ['smartphones', 'Edge Pro 5G (8GB RAM, 256GB)', 'Orbit', 29999, 34999, 30, 125, false, 'Curved AMOLED display, a 64MP OIS camera and a smooth gaming experience.'],
  // Laptops
  ['laptops', 'AeroBook 14 (Intel Core i5, 16GB, 512GB SSD)', 'Aero', 54999, 69999, 20, 80, true, 'Slim 14 inch FHD laptop with a backlit keyboard, all-day battery and a fast SSD.'],
  ['laptops', 'ProStation 15.6 (Intel Core i7, 16GB, 1TB SSD)', 'ProTech', 79999, 99999, 12, 45, false, 'Powerful 15.6 inch laptop for developers and creators, with a dedicated graphics card.'],
  ['laptops', 'Student Lite 15 (Intel Core i3, 8GB, 256GB SSD)', 'Aero', 31999, 39999, 35, 160, false, 'Budget-friendly 15.6 inch laptop for classes, browsing and office work.'],
  // Headphones
  ['headphones', 'BassBoost Wireless Over-Ear Headphones', 'SonicWave', 2999, 5999, 85, 360, true, 'Deep bass, 40 hours of playtime, soft ear cushions and a built-in mic for calls.'],
  ['headphones', 'ANC Pro Wireless Headphones', 'SonicWave', 7999, 12999, 30, 140, true, 'Active noise cancellation, Bluetooth 5.3, 30 hours of battery and a premium comfort fit.'],
  ['headphones', 'TrueBuds Wireless Earbuds', 'Pulse', 1999, 3999, 110, 420, false, 'True wireless earbuds with a charging case, touch controls and IPX5 water resistance.'],
  ['headphones', 'Wired In-Ear Earphones with Mic', 'Pulse', 499, 999, 200, 500, false, 'Tangle-free wired earphones with a clear mic and an in-line remote.'],
  // Smartwatches
  ['smartwatches', 'FitPulse Smartwatch 1.8 inch AMOLED', 'Pulse', 3499, 6999, 70, 280, true, 'Bright AMOLED display, heart rate and SpO2 tracking, Bluetooth calling and 100+ sports modes.'],
  ['smartwatches', 'Active Band 7 Fitness Tracker', 'Pulse', 1799, 3499, 95, 230, false, 'Slim fitness band with sleep tracking, step counter and a 14-day battery.'],
  ['smartwatches', 'Titan Ultra Smartwatch with GPS', 'Orbit', 12999, 17999, 4, 55, false, 'Rugged smartwatch with built-in GPS, a sapphire-style glass display and 7-day battery life.'],
  // Other electronics
  ['other-electronics', '20000mAh Fast Charging Power Bank', 'ChargeIt', 1499, 2499, 130, 330, false, '20000mAh power bank with 22.5W fast charging and dual USB ports plus Type-C.'],
  ['other-electronics', 'Portable Bluetooth Speaker', 'SonicWave', 2499, 4499, 60, 170, true, 'Waterproof portable speaker with 360-degree sound and 12 hours of playtime.'],
  ['other-electronics', '65W GaN Wall Charger', 'ChargeIt', 1999, 2999, 80, 105, false, 'Compact 65W GaN charger that fast-charges phones, tablets and laptops.'],
];