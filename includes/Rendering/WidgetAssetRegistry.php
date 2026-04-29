<?php

declare(strict_types=1);

namespace PageMeister\Rendering;

final class WidgetAssetRegistry
{
    private const INVALID_PATH_PATTERN = '/(^|\/|\\\\)\.\.?(?:\/|\\\\|$)|[\x00-\x1F]/';

    /**
     * @param list<string> $widgetTypes
     * @return array{css:list<array<string, string>>, js:list<array<string, string>>}
     */
    public function resolveForWidgets(array $widgetTypes): array
    {
        $resolved = [
            'css' => [],
            'js' => [],
        ];

        foreach ($this->normalizeWidgetTypes($widgetTypes) as $widgetType) {
            $candidateAssets = $this->assetsForWidgetType($widgetType);

            foreach (['css', 'js'] as $kind) {
                foreach ($candidateAssets[$kind] as $asset) {
                    if (! $this->assetExists($asset['path'])) {
                        continue;
                    }

                    $resolved[$kind][] = $asset;
                }
            }
        }

        return [
            'css' => $this->uniqueByHandle($resolved['css']),
            'js' => $this->uniqueByHandle($resolved['js']),
        ];
    }

    /**
     * @param list<string> $widgetTypes
     * @return list<string>
     */
    private function normalizeWidgetTypes(array $widgetTypes): array
    {
        $normalized = [];

        foreach ($widgetTypes as $widgetType) {
            if (! is_string($widgetType) || $widgetType === '') {
                continue;
            }

            $sanitized = sanitize_key($widgetType);

            if ($sanitized !== '') {
                $normalized[] = $sanitized;
            }
        }

        $normalized = array_values(array_unique($normalized));
        sort($normalized);

        return $normalized;
    }

    /**
     * @return array{css:list<array<string, string>>, js:list<array<string, string>>}
     */
    private function assetsForWidgetType(string $widgetType): array
    {
        $default = [
            'css' => [[
                'handle' => 'pagemeister-widget-' . $widgetType,
                'path' => 'assets/frontend/widgets/' . $widgetType . '.css',
            ]],
            'js' => [[
                'handle' => 'pagemeister-widget-' . $widgetType,
                'path' => 'assets/frontend/widgets/' . $widgetType . '.js',
            ]],
        ];

        $filtered = apply_filters('pagemeister_widget_assets', $default, $widgetType);

        if (! is_array($filtered)) {
            return $default;
        }

        return [
            'css' => $this->normalizeAssetList($filtered['css'] ?? [], 'css'),
            'js' => $this->normalizeAssetList($filtered['js'] ?? [], 'js'),
        ];
    }

    /**
     * @param mixed $assets
     * @return list<array<string, string>>
     */
    private function normalizeAssetList(mixed $assets, string $kind): array
    {
        if (! is_array($assets)) {
            return [];
        }

        $normalized = [];

        foreach ($assets as $asset) {
            if (! is_array($asset)) {
                continue;
            }

            $path = is_string($asset['path'] ?? null) ? $asset['path'] : '';

            $normalizedPath = $this->normalizeRelativePath($path);

            if ($normalizedPath === null) {
                continue;
            }

            $handle = is_string($asset['handle'] ?? null) && $asset['handle'] !== ''
                ? $asset['handle']
                : ('pagemeister-' . $kind . '-' . md5($normalizedPath));

            $sanitizedHandle = sanitize_key($handle);

            if ($sanitizedHandle === '') {
                continue;
            }

            $normalized[] = [
                'handle' => $sanitizedHandle,
                'path' => $normalizedPath,
            ];
        }

        return $normalized;
    }

    /**
     * @param list<array<string, string>> $assets
     * @return list<array<string, string>>
     */
    private function uniqueByHandle(array $assets): array
    {
        $map = [];

        foreach ($assets as $asset) {
            $handle = $asset['handle'] ?? '';

            if ($handle === '') {
                continue;
            }

            $map[$handle] = $asset;
        }

        return array_values($map);
    }

    private function assetExists(string $relativePath): bool
    {
        $absolutePath = $this->resolveAbsolutePath($relativePath);

        if ($absolutePath === null) {
            return false;
        }

        return is_readable($absolutePath);
    }

    private function normalizeRelativePath(string $relativePath): ?string
    {
        $normalized = ltrim(str_replace('\\', '/', trim($relativePath)), '/');

        if ($normalized === '' || preg_match(self::INVALID_PATH_PATTERN, $normalized) === 1) {
            return null;
        }

        return $normalized;
    }

    private function resolveAbsolutePath(string $relativePath): ?string
    {
        $normalized = $this->normalizeRelativePath($relativePath);

        if ($normalized === null) {
            return null;
        }

        return PAGEMEISTER_PLUGIN_DIR . $normalized;
    }
}