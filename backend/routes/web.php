<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    // The website is built with React, so the backend root only confirms the API is running.
    return response()->json(['message' => 'CarryOn API is running']);
});
