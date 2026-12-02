<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Thread;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ThreadController extends Controller
{
    public function index(Request $request): Response
    {
        $threads = Thread::query()
            ->with(['user:id,name,username', 'category:id,name,slug'])
            ->when($request->query('category'), function ($query, $slug) {
                $query->whereHas('category', fn ($q) => $q->where('slug', $slug));
            })
            ->orderByDesc('is_pinned')
            ->orderByDesc('last_activity_at')
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('threads/index', [
            'threads' => $threads,
            'categories' => Category::select('id', 'name', 'slug')
                ->withCount('threads')
                ->orderBy('sort_order')
                ->get(),
            'activeCategory' => $request->query('category'),
        ]);
    }
}
