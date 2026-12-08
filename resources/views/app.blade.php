<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="csrf-token" content="{{ csrf_token() }}">

        <title inertia>
            @if (isset($page['title']))
                Rembug | {{ $page['title'] }}
            @endif
        </title>

        <meta property="og:site_name" content="Rembug">
        @if (!empty($page['props']['seo']))
            @php($seo = $page['props']['seo'])
            <meta name="description" content="{{ $seo['description'] ?? '' }}">
            <meta property="og:type" content="article">
            <meta property="og:title" content="{{ $seo['title'] ?? 'Rembug' }}">
            <meta property="og:description" content="{{ $seo['description'] ?? '' }}">
            <meta property="og:image" content="{{ $seo['image'] ?? asset('favicon.png') }}">
            <meta property="og:url" content="{{ $seo['url'] ?? url()->current() }}">
            <meta name="twitter:card" content="summary_large_image">
            <meta name="twitter:title" content="{{ $seo['title'] ?? 'Rembug' }}">
            <meta name="twitter:description" content="{{ $seo['description'] ?? '' }}">
            <meta name="twitter:image" content="{{ $seo['image'] ?? asset('favicon.png') }}">
        @else
            <meta name="description" content="Rembug — Forum diskusi komunitas untuk bertanya, berbagi wawasan, dan menemukan solusi bersama.">
        @endif

        <link rel="icon" type="image/png" href="/favicon.png">
        <link rel="apple-touch-icon" href="/favicon.png">

        <link rel="preconnect" href="https://fonts.bunny.net" crossorigin>
        <link
            rel="preload"
            as="style"
            href="https://fonts.bunny.net/css?family=instrument-sans:400,500,600&display=swap"
        />
        <link
            href="https://fonts.bunny.net/css?family=instrument-sans:400,500,600&display=swap"
            rel="stylesheet"
            media="print"
            onload="this.media='all'"
        />
        <noscript>
            <link href="https://fonts.bunny.net/css?family=instrument-sans:400,500,600&display=swap" rel="stylesheet" />
        </noscript>

        @routes
        @viteReactRefresh
        @vite(['resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        @inertiaHead
    </head>
    <body class="font-sans antialiased">
        @inertia
    </body>
</html>
