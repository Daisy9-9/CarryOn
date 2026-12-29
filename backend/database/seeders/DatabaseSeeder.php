<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * Seeds the same catalog as the frontend fallback (src/data/mockData.js),
 * so the shop looks identical with or without the API.
 */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Categories
        $catBags = Category::create([
            'name' => 'Bags',
            'name_en' => 'Bags',
            'name_km' => 'កាបូប',
            'slug' => 'bags',
            'image' => '/assets/images/category_brown_bag_1791349664714.jpg',
            'description' => 'Handcrafted leather and vegan leather bags',
        ]);

        $catShoes = Category::create([
            'name' => 'Shoes',
            'name_en' => 'Shoes',
            'name_km' => 'ស្បែកជើង',
            'slug' => 'shoes',
            'image' => '/assets/images/category_mary_jane_shoes_1791349676565.jpg',
            'description' => 'Chic footwear: sneakers, loafers, flats and Mary Jane styles',
        ]);

        $catCharms = Category::create([
            'name' => 'Bag Charms',
            'name_en' => 'Bag Charms',
            'name_km' => 'គ្រឿងតុបតែងកាបូប',
            'slug' => 'bag-charms',
            'image' => '/assets/images/category_bag_charm_1791349687659.jpg',
            'description' => 'Bag charms, leather trinkets and keychains',
        ]);

        // 2. Products
        Product::create([
            'category_id' => $catBags->id,
            'name' => 'Elegant Structured Handbag',
            'name_en' => 'Elegant Structured Handbag',
            'name_km' => 'កាបូបយួរដៃដ៏ប្រណិត',
            'price_usd' => 62.00,
            'stock' => 20,
            'original_price_usd' => 73.00,
            'image' => '/assets/images/product_ivory_handbag_1791343050329.jpg',
            'badge' => null,
            'rating' => 4.9,
            'reviews_count' => 98,
            'sizes' => ['One Size (28x20x11 cm)'],
            'colors' => ['Ivory & Gold', 'Warm Camel', 'Onyx Black'],
            'colors_km' => ['ពណ៌សភ្លុក&មាស', 'ពណ៌ត្នោតកាម៉ែល', 'ពណ៌ខ្មៅរលោង'],
            'description' => 'Structured designer handbag crafted from textured premium pebble vegan leather, finished with rotary gold hardware and an adjustable shoulder strap.',
            'description_km' => 'កាបូបស្បែកប្រណិតដែលមានរាងមាំទាំ តុបតែងដោយគន្លឹះមាសចាំងភ្លឺរលោង មានដៃកាន់ និងខ្សែស្ពាយដែលអាចសារ៉េបាន។',
            'is_featured' => true,
        ]);

        Product::create([
            'category_id' => $catBags->id,
            'name' => 'Classic Crescent Shoulder Bag',
            'name_en' => 'Classic Crescent Shoulder Bag',
            'name_km' => 'កាបូបស្ពាយរាងកោងច័ន្ទក្រៀវ',
            'price_usd' => 55.00,
            'stock' => 20,
            'original_price_usd' => 66.00,
            'image' => '/assets/images/category_brown_bag_1791349664714.jpg',
            'badge' => null,
            'rating' => 4.8,
            'reviews_count' => 84,
            'sizes' => ['Medium (26x16x7 cm)'],
            'colors' => ['Deep Chocolate', 'Warm Cognac', 'Black'],
            'colors_km' => ['ពណ៌សូកូឡាចាស់', 'ពណ៌ត្នោតកូញ៉ាក់', 'ពណ៌ខ្មៅ'],
            'description' => 'Smooth dark chocolate leather crescent bag with ergonomic curved lines, custom brass zipper, and comfortable shoulder drop.',
            'description_km' => 'កាបូបស្បែកពណ៌សូកូឡារាងកោងទាន់សម័យ ខ្សែស្ពាយទន់ស្រួលស្ពាយ និងមានខ្សែរូតមាំទាំ។',
            'is_featured' => true,
        ]);

        Product::create([
            'category_id' => $catBags->id,
            'name' => 'Minimalist Flap Crossbody Bag',
            'name_en' => 'Minimalist Flap Crossbody Bag',
            'name_km' => 'កាបូបស្ពាយចំហៀងបែបសាមញ្ញប្រណិត',
            'price_usd' => 48.00,
            'stock' => 20,
            'original_price_usd' => 55.00,
            'image' => '/assets/images/product_ivory_handbag_1791343050329.jpg',
            'badge' => null,
            'rating' => 4.7,
            'reviews_count' => 65,
            'sizes' => ['Compact (22x15x6 cm)'],
            'colors' => ['Soft Ivory', 'Mocha', 'Burgundy'],
            'colors_km' => ['ពណ៌សភ្លុកទន់', 'ពណ៌មូកា', 'ពណ៌ឈាមជ្រូក'],
            'description' => 'Compact daily flap bag with magnetic snap closure, zippered inner compartments, and understated pale gold details.',
            'description_km' => 'កាបូបស្ពាយតូចល្មមបិទគន្លឹះមេដែក មានថតខាងក្នុងច្រើន និងស្រាលស្រួលប្រើប្រាស់។',
            'is_featured' => true,
        ]);

        Product::create([
            'category_id' => $catBags->id,
            'name' => 'Everyday Soft Leather Tote',
            'name_en' => 'Everyday Soft Leather Tote',
            'name_km' => 'កាបូបយួរធំស្បែកទន់',
            'price_usd' => 69.00,
            'stock' => 20,
            'original_price_usd' => 80.00,
            'image' => '/assets/images/category_brown_bag_1791349664714.jpg',
            'badge' => null,
            'rating' => 4.9,
            'reviews_count' => 112,
            'sizes' => ['Large (38x29x14 cm)'],
            'colors' => ['Caramel', 'Black', 'Cream'],
            'colors_km' => ['ពណ៌ការ៉ាមែល', 'ពណ៌ខ្មៅ', 'ពណ៌ក្រែម'],
            'description' => 'Spacious carry-all tote designed for work and travel, featuring reinforced handles and an interior detachable zippered pouch.',
            'description_km' => 'កាបូបយួរទំហំធំស័ក្តិសមសម្រាប់ធ្វើការ និងដើរលេង ផ្ទុកសម្ភារបានច្រើន និងមានថង់តូចខាងក្នុង។',
            'is_featured' => false,
        ]);

        Product::create([
            'category_id' => $catShoes->id,
            'name' => 'Trendy Minimalist Sneakers',
            'name_en' => 'Trendy Minimalist Sneakers',
            'name_km' => 'ស្បែកជើងប៉ាត់ទាន់សម័យ',
            'price_usd' => 44.00,
            'stock' => 20,
            'original_price_usd' => 58.00,
            'image' => '/assets/images/product_trendy_sneakers_1791343060380.jpg',
            'badge' => null,
            'rating' => 4.7,
            'reviews_count' => 76,
            'sizes' => ['36', '37', '38', '39', '40', '41'],
            'colors' => ['White & Camel Suede', 'Total White'],
            'colors_km' => ['ស & ត្នោតស្រាល', 'ពណ៌សសុទ្ធ'],
            'description' => 'All-day comfort city sneakers combining clean white calf leather with soft neutral suede accents and ergonomic cushioned outsoles.',
            'description_km' => 'ស្បែកជើងប៉ាត់បែបសម័យថ្មី ផលិតពីស្បែកពណ៌សរួមផ្សំជាមួយនឹងស្បែកស៊ុយអែតទន់ បាតទ្រនាប់ស្រាលស្រួលដើរពេញមួយថ្ងៃ។',
            'is_featured' => true,
        ]);

        Product::create([
            'category_id' => $catShoes->id,
            'name' => 'Chic Mary Jane Patent Shoes',
            'name_en' => 'Chic Mary Jane Patent Shoes',
            'name_km' => 'ស្បែកជើង Mary Jane ភ្លឺរលោង',
            'price_usd' => 49.00,
            'stock' => 20,
            'original_price_usd' => 58.00,
            'image' => '/assets/images/category_mary_jane_shoes_1791349676565.jpg',
            'badge' => null,
            'rating' => 4.9,
            'reviews_count' => 92,
            'sizes' => ['36', '37', '38', '39', '40'],
            'colors' => ['Patent Beige', 'Patent Black', 'Patent Wine'],
            'colors_km' => ['ពណ៌បន៍រលោង', 'ពណ៌ខ្មៅរលោង', 'ពណ៌ស្រាក្រហម'],
            'description' => 'Timeless beige patent Mary Jane flats featuring dainty strap buckles and ultra-cushioned leather insoles for all-day chic.',
            'description_km' => 'ស្បែកជើងបាតរាបរចនាបថ Mary Jane ពណ៌បន៍ភ្លឺរលោង មានខ្សែក្រវាត់កជើងគួរឱ្យស្រឡាញ់ និងទ្រនាប់ជើងទន់។',
            'is_featured' => true,
        ]);

        Product::create([
            'category_id' => $catShoes->id,
            'name' => 'Soft Italian Leather Loafers',
            'name_en' => 'Soft Italian Leather Loafers',
            'name_km' => 'ស្បែកជើងក្បាលទាស្បែកទន់ប្រណិត',
            'price_usd' => 55.00,
            'stock' => 20,
            'original_price_usd' => 66.00,
            'image' => '/assets/images/product_leather_loafers_1791350342713.jpg',
            'badge' => null,
            'rating' => 4.8,
            'reviews_count' => 68,
            'sizes' => ['36', '37', '38', '39', '40', '41'],
            'colors' => ['Powder Beige', 'Classic Black', 'Cognac'],
            'colors_km' => ['ពណ៌បន៍ម៉ត់', 'ពណ៌ខ្មៅបុរាណ', 'ពណ៌កូញ៉ាក់'],
            'description' => 'Refined slip-on loafers in butter-soft neutral leather, accented with a polished gold horsebit bar.',
            'description_km' => 'ស្បែកជើងស៊កក្បាលទាស្បែកអ៊ីតាលីទន់ តុបតែងក្បាលដែកមាសភ្លឺចាំង ស័ក្តិសមពាក់ទៅធ្វើការ ឬដើរលេង។',
            'is_featured' => true,
        ]);

        Product::create([
            'category_id' => $catShoes->id,
            'name' => 'Braided Leather Flat Mules',
            'name_en' => 'Braided Leather Flat Mules',
            'name_km' => 'ស្បែកជើងស្រោមជើងស្បែកត្បាញ',
            'price_usd' => 36.00,
            'stock' => 20,
            'original_price_usd' => 44.00,
            'image' => '/assets/images/category_mary_jane_shoes_1791349676565.jpg',
            'badge' => null,
            'rating' => 4.6,
            'reviews_count' => 53,
            'sizes' => ['36', '37', '38', '39', '40'],
            'colors' => ['Cream', 'Tan', 'Black'],
            'colors_km' => ['ពណ៌ក្រែម', 'ពណ៌ត្នោតស្បែក', 'ពណ៌ខ្មៅ'],
            'description' => 'Breezy slip-on slides with artisanal woven strap detail and flexible leather soles for effortless warm-weather style.',
            'description_km' => 'ស្បែកជើងស៊កងាយស្រួលពាក់ មានខ្សែត្បាញដោយដៃយ៉ាងស្អាតបាត និងបាតស្បែកទន់។',
            'is_featured' => false,
        ]);

        Product::create([
            'category_id' => $catCharms->id,
            'name' => 'Floral Leather Bag Charm',
            'name_en' => 'Floral Leather Bag Charm',
            'name_km' => 'គ្រឿងតុបតែងកាបូបផ្កាស្បែកប្រណិត',
            'price_usd' => 18.00,
            'stock' => 20,
            'original_price_usd' => 22.00,
            'image' => '/assets/images/category_bag_charm_1791349687659.jpg',
            'badge' => null,
            'rating' => 4.9,
            'reviews_count' => 88,
            'sizes' => ['One Size (14 cm)'],
            'colors' => ['Golden Tan', 'Blush Rose', 'Ivory'],
            'colors_km' => ['ពណ៌ត្នោតមាស', 'ពណ៌ផ្កាឈូកស្រាល', 'ពណ៌សភ្លុក'],
            'description' => 'Artisanal genuine leather blossom petal charm with a polished heavy-duty gold clasp. Adds signature charm to any handbag handle.',
            'description_km' => 'បន្តោងផ្កាស្បែកពិតប្រណិតភ្ជាប់ជាមួយគន្លឹះមាសចាំង សម្រាប់ព្យួរលម្អលើដៃកាបូបឱ្យកាន់តែទាក់ទាញ។',
            'is_featured' => true,
        ]);

        Product::create([
            'category_id' => $catCharms->id,
            'name' => 'Padded Leather Heart Charm',
            'name_en' => 'Padded Leather Heart Charm',
            'name_km' => 'បន្តោងកាបូបរាងបេះដូងស្បែកទន់',
            'price_usd' => 16.00,
            'stock' => 20,
            'original_price_usd' => 20.00,
            'image' => '/assets/images/product_heart_bag_charm_1791350357293.jpg',
            'badge' => null,
            'rating' => 4.8,
            'reviews_count' => 74,
            'sizes' => ['One Size (11 cm)'],
            'colors' => ['Powder Blush', 'Passion Red', 'Cream'],
            'colors_km' => ['ពណ៌ផ្កាឈូកស្រាល', 'ពណ៌ក្រហមឆើត', 'ពណ៌ក្រែម'],
            'description' => 'Padded blush leather heart bag charm finished with saddle stitching and engraved CarryOn logo ring.',
            'description_km' => 'បន្តោងបេះដូងស្បែកពណ៌ផ្កាឈូកទន់ កាត់ដេរយ៉ាងប្រណិត តុបតែងជាមួយរង្វង់ដែកឆ្លាក់ឈ្មោះ CarryOn។',
            'is_featured' => true,
        ]);

        Product::create([
            'category_id' => $catCharms->id,
            'name' => 'Gold Medallion Lock Charm',
            'name_en' => 'Gold Medallion Lock Charm',
            'name_km' => 'បន្តោងកាក់មាសសោប្រណិត',
            'price_usd' => 20.00,
            'stock' => 20,
            'original_price_usd' => 24.00,
            'image' => '/assets/images/category_bag_charm_1791349687659.jpg',
            'badge' => null,
            'rating' => 4.9,
            'reviews_count' => 62,
            'sizes' => ['One Size (13 cm)'],
            'colors' => ['Gold & Camel', 'Gold & Black'],
            'colors_km' => ['មាស & ត្នោត', 'មាស & ខ្មៅ'],
            'description' => 'Lustrous gold-plated mini padlock medallion on smooth leather tether strap. Instant luxury upgrade.',
            'description_km' => 'បន្តោងមេដាយមាសខ្នាតតូចភ្ជាប់ខ្សែស្បែករលោង បង្កើនភាពថ្លៃថ្នូរដល់កាបូបរបស់អ្នក។',
            'is_featured' => true,
        ]);

        Product::create([
            'category_id' => $catCharms->id,
            'name' => 'Artisan Leather Tassel Charm',
            'name_en' => 'Artisan Leather Tassel Charm',
            'name_km' => 'បន្តោងរំយោលស្បែកវែង',
            'price_usd' => 15.00,
            'stock' => 20,
            'original_price_usd' => 18.00,
            'image' => '/assets/images/product_heart_bag_charm_1791350357293.jpg',
            'badge' => null,
            'rating' => 4.7,
            'reviews_count' => 45,
            'sizes' => ['One Size (15 cm)'],
            'colors' => ['Mocha', 'Wine', 'Off-White'],
            'colors_km' => ['ពណ៌មូកា', 'ពណ៌ស្រាក្រហម', 'ពណ៌សទឹកដោះគោ'],
            'description' => 'Fluid hand-cut leather tassel with engraved gold bell cap and easy swivel clip.',
            'description_km' => 'បន្តោងរំយោលស្បែកវែងទន់រលាស់ ភ្ជាប់ជាមួយគន្លឹះមាសរឹងមាំ។',
            'is_featured' => false,
        ]);

        // 3. Accounts
        // A demo buyer, so you can test the shop right away
        $buyer = new User([
            'name' => 'Demo Buyer',
            'phone' => '012000001',
            'password' => 'carryon123',
        ]);
        $buyer->role = User::ROLE_BUYER;
        $buyer->save();

        // The ONE seller account (the shop owner), from backend/.env:
        //   SHOP_SELLER_NAME, SHOP_SELLER_PHONE, SHOP_SELLER_PASSWORD
        // You can also make or change it any time with: php artisan seller:setup
        $sellerPassword = env('SHOP_SELLER_PASSWORD');

        if (! $sellerPassword && app()->isProduction()) {
            $this->command?->warn('No seller created: set SHOP_SELLER_PASSWORD in .env or run php artisan seller:setup');
            return;
        }

        $seller = new User([
            'name' => env('SHOP_SELLER_NAME', 'CarryOn Owner'),
            'phone' => \App\Support\Phone::normalize(env('SHOP_SELLER_PHONE', '012000002')),
            'password' => $sellerPassword ?: 'carryon123', // demo password only outside production
        ]);
        $seller->role = User::ROLE_SELLER;
        $seller->seller_approved_at = now();
        $seller->save();
    }
}