<?php

declare(strict_types=1);

namespace PageMeister\Core;

final class Autoloader
{
    private static string $basePath = '';

    public static function register(string $basePath): void
    {
        self::$basePath = rtrim($basePath, DIRECTORY_SEPARATOR);

        spl_autoload_register([self::class, 'autoload']);
    }

    private static function autoload(string $class): void
    {
        $prefix = 'PageMeister\\';

        if (! str_starts_with($class, $prefix)) {
            return;
        }

        $relativeClass = substr($class, strlen($prefix));
        $filePath = self::$basePath . DIRECTORY_SEPARATOR . str_replace('\\', DIRECTORY_SEPARATOR, $relativeClass) . '.php';

        if (! is_readable($filePath)) {
            return;
        }

        require_once $filePath;
    }
}