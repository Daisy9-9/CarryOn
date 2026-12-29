<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\Request;

class CategoryController extends Controller
{
    /**
     * Display a listing of categories with product counts.
     */
    public function index()
    {
        $categories = Category::withCount('products')->get();

        return response()->json([
            'success' => true,
            'data' => $categories
        ]);
    }

    /**
     * Display the specified category with all of its products.
     */
    public function show(string $slug)
    {
        $category = Category::where('slug', $slug)
            ->withCount('products')
            ->with('products')
            ->firstOrFail();

        return response()->json([
            'success' => true,
            'data' => $category
        ]);
    }
}
