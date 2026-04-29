<?php

declare(strict_types=1);

namespace PageMeister\Rendering;

use PageMeister\Builder\PageModelRepository;
use WP_Post;

final class FrontendAssetLoader
{
    private const INLINE_CSS_HANDLE = 'pagemeister-frontend-inline';
    private const INVALID_PATH_PATTERN = '/(^|\/|\\\\)\.\.?(?:\/|\\\\|$)|[\x00-\x1F]/';

    private PageModelRepository $repository;

    private CssGenerator $cssGenerator;

    private WidgetAssetRegistry $widgetAssetRegistry;

    public function __construct(
        ?PageModelRepository $repository = null,
        ?CssGenerator $cssGenerator = null,
        ?WidgetAssetRegistry $widgetAssetRegistry = null
    ) {
        $this->repository = $repository ?? new PageModelRepository();
        $this->cssGenerator = $cssGenerator ?? new CssGenerator();
        $this->widgetAssetRegistry = $widgetAssetRegistry ?? new WidgetAssetRegistry();
    }

    public function enqueue(): void
    {
        if (is_admin() || is_feed() || is_embed() || ! is_singular()) {
            return;
        }

        $post = get_queried_object();

        if (! $post instanceof WP_Post) {
            return;
        }

        $postId = (int) $post->ID;

        if ($postId < 1 || ! $this->repository->hasStoredModel($postId)) {
            return;
        }

        $page = $this->repository->load($postId);
        $css = $this->cssGenerator->generate($page);
        $css = trim($css);

        if ($css !== '') {
            wp_register_style(self::INLINE_CSS_HANDLE, false, [], PAGEMEISTER_VERSION);
            wp_enqueue_style(self::INLINE_CSS_HANDLE);
            wp_add_inline_style(self::INLINE_CSS_HANDLE, $css);
        }

        $widgetAssets = $this->widgetAssetRegistry->resolveForWidgets($this->collectUsedWidgetTypes($page));

        foreach ($widgetAssets['css'] as $asset) {
            $this->enqueueWidgetStyle($asset['handle'], $asset['path']);
        }

        foreach ($widgetAssets['js'] as $asset) {
            $this->enqueueWidgetScript($asset['handle'], $asset['path']);
        }
    }

    /**
     * @param array<string, mixed> $page
     * @return list<string>
     */
    private function collectUsedWidgetTypes(array $page): array
    {
        $nodes = is_array($page['nodes'] ?? null) ? $page['nodes'] : [];
        $types = [];

        foreach ($nodes as $node) {
            if (! is_array($node) || ! is_string($node['type'] ?? null) || $node['type'] === '') {
                continue;
            }

            $types[] = sanitize_key($node['type']);
        }

        $types = array_values(array_unique($types));
        sort($types);

        /**
         * Filter the detected widget types for frontend asset loading.
         *
         * @param list<string>         $types
         * @param array<string, mixed> $page
         */
        $types = apply_filters('pagemeister_frontend_widget_types', $types, $page);

        if (! is_array($types)) {
            return [];
        }

        $normalized = [];

        foreach ($types as $type) {
            if (is_string($type) && $type !== '') {
                $normalized[] = sanitize_key($type);
            }
        }

        return array_values(array_unique($normalized));
    }

    private function enqueueWidgetStyle(string $handle, string $relativePath): void
    {
        $path = $this->normalizeRelativePath($relativePath);

        if ($path === null) {
            return;
        }

        $absolutePath = PAGEMEISTER_PLUGIN_DIR . $path;

        if (! is_readable($absolutePath)) {
            return;
        }

        wp_enqueue_style(
            $handle,
            PAGEMEISTER_PLUGIN_URL . $path,
            [],
            $this->assetVersion($absolutePath)
        );
    }

    private function enqueueWidgetScript(string $handle, string $relativePath): void
    {
        $path = $this->normalizeRelativePath($relativePath);

        if ($path === null) {
            return;
        }

        $absolutePath = PAGEMEISTER_PLUGIN_DIR . $path;

        if (! is_readable($absolutePath)) {
            return;
        }

        wp_enqueue_script(
            $handle,
            PAGEMEISTER_PLUGIN_URL . $path,
            [],
            $this->assetVersion($absolutePath),
            true
        );
    }

    private function normalizeRelativePath(string $path): ?string
    {
        $normalized = ltrim(str_replace('\\', '/', trim($path)), '/');

        if ($normalized === '' || preg_match(self::INVALID_PATH_PATTERN, $normalized) === 1) {
            return null;
        }

        return $normalized;
    }

    private function assetVersion(string $filePath): string
    {
        $modifiedTime = filemtime($filePath);

        return $modifiedTime === false ? PAGEMEISTER_VERSION : (string) $modifiedTime;
    }
}