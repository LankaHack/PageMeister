<?php

declare(strict_types=1);

namespace PageMeister\Export;

use PageMeister\Builder\PageModelSchema;
use PageMeister\Rendering\CssGenerator;
use PageMeister\Rendering\HtmlRenderer;
use PageMeister\Rendering\WidgetAssetRegistry;
use WP_Error;
use ZipArchive;

final class HtmlExportService
{
    private const INVALID_PATH_PATTERN = '/(^|\/|\\\\)\.\.?(?:\/|\\\\|$)|[\x00-\x1F]/';
    private const MAX_PACKAGE_SOURCE_BYTES = 5000000;
    private const MAX_INLINE_JS_BYTES = 250000;

    private HtmlRenderer $htmlRenderer;

    private CssGenerator $cssGenerator;

    private WidgetAssetRegistry $widgetAssetRegistry;

    public function __construct(
        ?HtmlRenderer $htmlRenderer = null,
        ?CssGenerator $cssGenerator = null,
        ?WidgetAssetRegistry $widgetAssetRegistry = null
    ) {
        $this->htmlRenderer = $htmlRenderer ?? new HtmlRenderer();
        $this->cssGenerator = $cssGenerator ?? new CssGenerator();
        $this->widgetAssetRegistry = $widgetAssetRegistry ?? new WidgetAssetRegistry();
    }

    /**
     * @param PageModelSchema::BuilderPageModel $page
     * @return array{fileName:string, archiveBase64:string, report:array{pageId:string, title:string, generatedAt:string, assetBasePath:string, fileCount:int, generatedFiles:list<string>, usedWidgets:list<string>, warnings:list<string>, cssAssetCount:int, jsAssetCount:int, packageBytes:int}}|WP_Error
     */
    public function export(array $page): array|WP_Error
    {
        if (! class_exists(ZipArchive::class)) {
            return new WP_Error(
                'pagemeister_export_zip_unavailable',
                __('ZipArchive is not available on this server.', 'pagemeister'),
                ['status' => 500]
            );
        }

        $assetBasePath = $this->normalizeAssetBasePath(is_string($page['export']['assetBasePath'] ?? null) ? $page['export']['assetBasePath'] : 'assets/');
        $rendered = $this->htmlRenderer->render($page, [
            'title' => is_string($page['title'] ?? null) ? $page['title'] : 'PageMeister Export',
        ]);
        $widgetAssets = $this->widgetAssetRegistry->resolveForWidgets($rendered['usedWidgets']);
        $packageFiles = [];
        $cssBundlePath = $assetBasePath . 'css/page.css';
        $jsBundlePath = $assetBasePath . 'js/page.js';
        $widgetCssPaths = $this->packageWidgetAssets($widgetAssets['css'], $assetBasePath . 'widgets/', $packageFiles);
        $widgetJsPaths = $this->packageWidgetAssets($widgetAssets['js'], $assetBasePath . 'widgets/', $packageFiles);

        $packageFiles[$cssBundlePath] = $this->cssGenerator->generate($page);
        $packageFiles[$jsBundlePath] = $this->buildJavascriptBundle($page);

        $document = $this->htmlRenderer->render($page, [
            'title' => is_string($page['title'] ?? null) ? $page['title'] : 'PageMeister Export',
            'cssPaths' => array_merge([$cssBundlePath], $widgetCssPaths),
            'jsPaths' => array_merge([$jsBundlePath], $widgetJsPaths),
        ]);

        $generatedAt = gmdate('c');
        $report = [
            'pageId' => is_string($page['id'] ?? null) ? $page['id'] : 'page',
            'title' => is_string($page['title'] ?? null) ? $page['title'] : __('Untitled page', 'pagemeister'),
            'generatedAt' => $generatedAt,
            'assetBasePath' => $assetBasePath,
            'fileCount' => 0,
            'generatedFiles' => [],
            'usedWidgets' => $rendered['usedWidgets'],
            'warnings' => $document['warnings'],
            'cssAssetCount' => count($widgetCssPaths) + 1,
            'jsAssetCount' => count($widgetJsPaths) + 1,
            'packageBytes' => 0,
        ];

        $packageFiles['index.html'] = $document['documentHtml'];
        $packageFiles['report.json'] = wp_json_encode($report, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) ?: '{}';

        if ($this->estimatePackageBytes($packageFiles) > self::MAX_PACKAGE_SOURCE_BYTES) {
            return new WP_Error(
                'pagemeister_export_package_too_large',
                sprintf(
                    /* translators: %d: maximum export package size in bytes */
                    __('The generated export exceeds the maximum package size of %d bytes before compression.', 'pagemeister'),
                    self::MAX_PACKAGE_SOURCE_BYTES
                ),
                ['status' => 413]
            );
        }

        $archive = $this->buildArchive($packageFiles);

        if ($archive instanceof WP_Error) {
            return $archive;
        }

        $report['generatedFiles'] = array_keys($packageFiles);
        $report['fileCount'] = count($packageFiles);
        $report['packageBytes'] = strlen($archive);
        $packageFiles['report.json'] = wp_json_encode($report, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES) ?: '{}';

        $archive = $this->buildArchive($packageFiles);

        if ($archive instanceof WP_Error) {
            return $archive;
        }

        return [
            'fileName' => $this->buildArchiveFileName($page),
            'archiveBase64' => base64_encode($archive),
            'report' => $report,
        ];
    }

    /**
     * @param list<array<string, string>> $assets
     * @param array<string, string> $packageFiles
     * @return list<string>
     */
    private function packageWidgetAssets(array $assets, string $targetDirectory, array &$packageFiles): array
    {
        $packagedPaths = [];

        foreach ($assets as $asset) {
            $relativeSourcePath = is_string($asset['path'] ?? null) ? $this->normalizePluginRelativePath($asset['path']) : null;
            $handle = is_string($asset['handle'] ?? null) ? sanitize_key($asset['handle']) : 'asset';

            if ($relativeSourcePath === null || $handle === '') {
                continue;
            }

            $absolutePath = PAGEMEISTER_PLUGIN_DIR . $relativeSourcePath;

            if (! is_readable($absolutePath)) {
                continue;
            }

            $extension = pathinfo($relativeSourcePath, PATHINFO_EXTENSION);
            $fileName = $handle . ($extension !== '' ? '.' . strtolower($extension) : '');
            $targetPath = $targetDirectory . $fileName;
            $contents = file_get_contents($absolutePath);

            if ($contents === false) {
                continue;
            }

            $packageFiles[$targetPath] = $contents;
            $packagedPaths[] = $targetPath;
        }

        return $packagedPaths;
    }

    /**
     * @param PageModelSchema::BuilderPageModel $page
     */
    private function buildJavascriptBundle(array $page): string
    {
        $customJs = is_string($page['settings']['customJs'] ?? null) ? trim($page['settings']['customJs']) : '';

        if ($customJs === '') {
            return "/* PageMeister export bundle */\n";
        }

        if (strlen($customJs) > self::MAX_INLINE_JS_BYTES) {
            $customJs = substr($customJs, 0, self::MAX_INLINE_JS_BYTES);
        }

        return "/* PageMeister export bundle */\n" . $customJs . "\n";
    }

    /**
     * @param array<string, string> $packageFiles
     */
    private function buildArchive(array $packageFiles): string|WP_Error
    {
        $tempPath = wp_tempnam('pagemeister-export');

        if (! is_string($tempPath) || $tempPath === '') {
            return new WP_Error(
                'pagemeister_export_tempfile_failed',
                __('A temporary export archive could not be created.', 'pagemeister'),
                ['status' => 500]
            );
        }

        $zip = new ZipArchive();
        $opened = $zip->open($tempPath, ZipArchive::CREATE | ZipArchive::OVERWRITE);

        if ($opened !== true) {
            @unlink($tempPath);

            return new WP_Error(
                'pagemeister_export_zip_failed',
                __('The export archive could not be opened.', 'pagemeister'),
                ['status' => 500]
            );
        }

        foreach ($packageFiles as $path => $contents) {
            $zip->addFromString(ltrim(str_replace('\\', '/', $path), '/'), $contents);
        }

        $zip->close();
        $archive = file_get_contents($tempPath);
        @unlink($tempPath);

        if ($archive === false) {
            return new WP_Error(
                'pagemeister_export_read_failed',
                __('The generated export archive could not be read back from disk.', 'pagemeister'),
                ['status' => 500]
            );
        }

        return $archive;
    }

    /**
     * @param PageModelSchema::BuilderPageModel $page
     */
    private function buildArchiveFileName(array $page): string
    {
        $slug = is_string($page['slug'] ?? null) && $page['slug'] !== '' ? sanitize_title($page['slug']) : 'pagemeister-page';

        return $slug . '-export.zip';
    }

    private function normalizeAssetBasePath(string $assetBasePath): string
    {
        $normalized = trim(str_replace('\\', '/', $assetBasePath));
        $normalized = trim($normalized, '/');

        if ($normalized === '') {
            return 'assets/';
        }

        $segments = array_values(array_filter(explode('/', $normalized), static fn (string $segment): bool => $segment !== ''));
        $sanitizedSegments = [];

        foreach ($segments as $segment) {
            if ($segment === '.' || $segment === '..') {
                continue;
            }

            $sanitized = preg_replace('/[^A-Za-z0-9._-]+/', '-', $segment);

            if (is_string($sanitized) && $sanitized !== '') {
                $sanitizedSegments[] = $sanitized;
            }
        }

        if ($sanitizedSegments === []) {
            return 'assets/';
        }

        return implode('/', $sanitizedSegments) . '/';
    }

    /**
     * @param array<string, string> $packageFiles
     */
    private function estimatePackageBytes(array $packageFiles): int
    {
        $bytes = 0;

        foreach ($packageFiles as $contents) {
            $bytes += strlen($contents);
        }

        return $bytes;
    }

    private function normalizePluginRelativePath(string $path): ?string
    {
        $normalized = ltrim(str_replace('\\', '/', trim($path)), '/');

        if ($normalized === '' || preg_match(self::INVALID_PATH_PATTERN, $normalized) === 1) {
            return null;
        }

        return $normalized;
    }
}