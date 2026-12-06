<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AdminActivityLog;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminActivityLogController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('search', ''));
        $action = trim((string) $request->query('action', ''));

        $logs = AdminActivityLog::with('admin:id,name,username,avatar,role')
            ->when($search !== '', function ($query) use ($search) {
                $needle = '%'.mb_strtolower($search).'%';
                $query->where(function ($q) use ($needle) {
                    $q->whereRaw('LOWER(description) LIKE ?', [$needle])
                        ->orWhereRaw('LOWER(action) LIKE ?', [$needle])
                        ->orWhereHas('admin', fn ($u) => $u->whereRaw('LOWER(name) LIKE ? OR LOWER(username) LIKE ?', [$needle, $needle]));
                });
            })
            ->when($action !== '', function ($query) use ($action) {
                $query->where('action', 'like', $action.'%');
            })
            ->latest('created_at')
            ->paginate(20)
            ->withQueryString();

        return Inertia::render('admin/activity-logs', [
            'logs' => $logs,
            'filters' => [
                'search' => $search,
                'action' => $action,
            ],
        ]);
    }
}
