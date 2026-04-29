<?php

declare(strict_types=1);

namespace PageMeister\Rendering;

final class WidgetAssetRegistry
{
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

            if ($path === '') {
                continue;
            }

            $handle = is_string($asset['handle'] ?? null) && $asset['handle'] !== ''
                ? $asset['handle']
                : ('pagemeister-' . $kind . '-' . md5($path));

            $normalized[] = [
                'handle' => sanitize_key($handle),
                'path' => ltrim($path, '/\\'),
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
        $absolutePath = PAGEMEISTER_PLUGIN_DIR . ltrim($relativePath, '/\\');

        return is_readable($absolutePath);
    }
}