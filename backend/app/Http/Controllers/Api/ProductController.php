<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Http\Request;

class ProductController extends Controller
{
    /**
     * Display a listing of products with optional search and category filters.
     */
    public function index(Request $request)
    {
        $query = Product::with('category');

        if ($request->filled('category') && strtolower($request->category) !== 'all') {
            $query->whereHas('category', function ($q) use ($request) {
                $q->where('slug', $request->category)
                  ->orWhere('name', $request->category);
            });
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('name_en', 'like', "%{$search}%")
                  ->orWhere('name_km', 'like', "%{$search}%");
            });
        }

        switch ($request->get('sort')) {
            case 'price-asc':
                $query->orderBy('price_usd', 'asc');
                break;
            case 'price-desc':
                $query->orderBy('price_usd', 'desc');
                break;
            case 'rating':
                $query->orderBy('rating', 'desc');
                break;
            default: // "featured" or no sort: featured first, then oldest first
                $query->orderBy('is_featured', 'desc')->orderBy('id', 'asc');
        }

        // Cap page size so ?per_page=1000000 cannot load the whole table
        $perPage = min(max((int) $request->get('per_page', 20), 1), 100);
        $products = $query->paginate($perPage)->withQueryString();

        return response()->json([
            'success' => true,
            'data' => $products
        ]);
    }

    /**
     * Get featured products for the home section (12 products).
     */
    public function featured()
    {
        $products = Product::with('category')
            ->where('is_featured', true)
            ->take(12)
            ->get();

        return response()->json([
            'success' => true,
            'data' => $products
        ]);
    }

    /**
     * Display the specified product.
     */
    public function show($id)
    {
        $product = Product::with('category')->findOrFail($id);

        return response()->json([
            'success' => true,
            'data' => $product
        ]);
    }
}
