<?php

declare(strict_types=1);

namespace PageMeister\Tests\Unit\Rendering;

use PageMeister\Rendering\WidgetAssetRegistry;
use PHPUnit\Framework\TestCase;

final class WidgetAssetRegistryTest extends TestCase
{
    public function testNormalizeAssetListRejectsParentTraversalPaths(): void
    {
        $registry = new WidgetAssetRegistry();
        $method = new \ReflectionMethod($registry, 'normalizeAssetList');
        $method->setAccessible(true);

        $result = $method->invoke($registry, [
            [
                'handle' => 'unsafe-css',
                'path' => '../outside.css',
            ],
            [
                'handle' => 'safe-css',
                'path' => 'assets/frontend/widgets/safe.css',
            ],
        ], 'css');

        self::assertSame([
            [
                'handle' => 'safe-css',
                'path' => 'assets/frontend/widgets/safe.css',
            ],
        ], $result);
    }

    public function testAssetExistsRejectsTraversalCandidateBeforeFilesystemLookup(): void
    {
        if (! defined('PAGEMEISTER_PLUGIN_DIR')) {
            define('PAGEMEISTER_PLUGIN_DIR', dirname(__DIR__, 4) . DIRECTORY_SEPARATOR);
        }

        $registry = new WidgetAssetRegistry();
        $method = new \ReflectionMethod($registry, 'assetExists');
        $method->setAccessible(true);

        self::assertFalse($method->invoke($registry, '../wp-config.php'));
    }
}