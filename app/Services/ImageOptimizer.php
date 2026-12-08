<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ImageOptimizer
{
    // Kompres, resize proporsional, dan simpan gambar sebagai WebP agar cepat dimuat di HP
    public static function store(
        UploadedFile $file,
        string $directory,
        int $maxDimension = 1600,
        int $quality = 82,
    ): string {
        $extension = strtolower($file->getClientOriginalExtension());
        $mime = strtolower((string) $file->getMimeType());

        // Pertahankan GIF apa adanya agar animasi tidak hilang
        if ($extension === 'gif' || $mime === 'image/gif') {
            return $file->store($directory, 'public');
        }

        if (! extension_loaded('gd') || ! function_exists('imagewebp')) {
            return $file->store($directory, 'public');
        }

        $realPath = $file->getRealPath();
        if (! $realPath || ! is_readable($realPath)) {
            return $file->store($directory, 'public');
        }

        $raw = @file_get_contents($realPath);
        if ($raw === false) {
            return $file->store($directory, 'public');
        }

        $source = @imagecreatefromstring($raw);
        if (! $source) {
            return $file->store($directory, 'public');
        }

        // Perbaiki orientasi EXIF pada foto kamera HP (JPEG)
        $source = self::fixExifOrientation($source, $realPath, $mime);

        if (! imageistruecolor($source)) {
            imagepalettetotruecolor($source);
        }
        imagealphablending($source, true);
        imagesavealpha($source, true);

        $width = imagesx($source);
        $height = imagesy($source);
        $target = $source;

        // Resize proporsional jika melebihi batas dimensi maksimal
        if ($width > $maxDimension || $height > $maxDimension) {
            if ($width >= $height) {
                $newWidth = $maxDimension;
                $newHeight = max(1, (int) round(($height / $width) * $maxDimension));
            } else {
                $newHeight = $maxDimension;
                $newWidth = max(1, (int) round(($width / $height) * $maxDimension));
            }

            $resized = imagecreatetruecolor($newWidth, $newHeight);
            if ($resized) {
                imagealphablending($resized, false);
                imagesavealpha($resized, true);
                $transparent = imagecolorallocatealpha($resized, 0, 0, 0, 127);
                imagefilledrectangle($resized, 0, 0, $newWidth, $newHeight, $transparent);
                imagecopyresampled($resized, $source, 0, 0, 0, 0, $newWidth, $newHeight, $width, $height);
                imagedestroy($source);
                $target = $resized;
            }
        }

        ob_start();
        $ok = imagewebp($target, null, $quality);
        $encoded = ob_get_clean();
        imagedestroy($target);

        if (! $ok || $encoded === false || $encoded === '') {
            return $file->store($directory, 'public');
        }

        $path = trim($directory, '/') . '/' . Str::random(40) . '.webp';
        Storage::disk('public')->put($path, $encoded);

        return $path;
    }

    // Putar gambar sesuai tag orientasi EXIF dari kamera HP
    private static function fixExifOrientation(\GdImage $image, string $realPath, string $mime): \GdImage
    {
        if (! function_exists('exif_read_data') || ! in_array($mime, ['image/jpeg', 'image/jpg'], true)) {
            return $image;
        }

        $exif = @exif_read_data($realPath);
        $orientation = (int) ($exif['Orientation'] ?? 1);

        $angle = match ($orientation) {
            3 => 180,
            6 => -90,
            8 => 90,
            default => 0,
        };

        if ($angle === 0) {
            return $image;
        }

        $rotated = imagerotate($image, $angle, 0);
        if ($rotated) {
            imagedestroy($image);
            return $rotated;
        }

        return $image;
    }
}
