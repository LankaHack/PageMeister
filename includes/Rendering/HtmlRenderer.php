<?php

declare(strict_types=1);

namespace PageMeister\Rendering;

use PageMeister\Builder\PageModelSchema;

final class HtmlRenderer
{
    /**
     * @param PageModelSchema::BuilderPageModel $page
     * @param array{title?:string, cssPaths?:list<string>, jsPaths?:list<string>} $options
     * @return array{html:string, documentHtml:string, usedWidgets:list<string>, warnings:list<string>}
     */
    public function render(array $page, array $options = []): array
    {
        $warnings = [];
        $usedWidgets = [];
        $html = '';

        foreach ($page['rootNodeIds'] as $rootNodeId) {
            if (! is_string($rootNodeId) || $rootNodeId === '') {
                continue;
            }

            $html .= $this->renderNode($rootNodeId, $page, $warnings, $usedWidgets);
        }

        return [
            'html' => $html,
            'documentHtml' => $this->renderDocumentHtml($page, $html, $options),
            'usedWidgets' => array_values(array_unique($usedWidgets)),
            'warnings' => $warnings,
        ];
    }

    /**
     * @param PageModelSchema::BuilderPageModel $page
     * @param list<string> $warnings
     * @param list<string> $usedWidgets
     */
    private function renderNode(string $nodeId, array $page, array &$warnings, array &$usedWidgets): string
    {
        $node = $page['nodes'][$nodeId] ?? null;

        if (! is_array($node)) {
            $warnings[] = sprintf('Node "%s" fehlt im Seitenmodell.', $nodeId);

            return '';
        }

        $visibility = is_array($node['visibility'] ?? null) ? $node['visibility'] : [];

        if (($visibility['desktop'] ?? true) === false && ($visibility['tablet'] ?? true) === false && ($visibility['mobile'] ?? true) === false) {
            return '';
        }

        $usedWidgets[] = (string) ($node['type'] ?? '');
        $childrenHtml = '';

        foreach (($node['childIds'] ?? []) as $childId) {
            if (! is_string($childId) || $childId === '') {
                continue;
            }

            $childrenHtml .= $this->renderNode($childId, $page, $warnings, $usedWidgets);
        }

        if (function_exists('apply_filters')) {
            $customHtml = apply_filters('pagemeister_render_export_node', null, $node, $page, $childrenHtml);

            if (is_string($customHtml)) {
                return $customHtml;
            }
        }

        return match ((string) ($node['type'] ?? '')) {
            'section' => $this->renderSection($node, $childrenHtml),
            'container' => $this->renderContainer($node, $childrenHtml),
            'heading' => $this->renderHeading($node),
            'text' => $this->renderText($node),
            'image' => $this->renderImage($node),
            'button' => $this->renderButton($node),
            'html' => $this->renderCustomHtml($node),
            default => $this->renderUnknownNode($node, $childrenHtml, $warnings),
        };
    }

    /**
     * @param PageModelSchema::BuilderNode $node
     */
    private function renderSection(array $node, string $childrenHtml): string
    {
        $variant = $this->readStringProp($node, 'variant', 'default');
        $tagName = $this->sanitizeTagName($this->readStringProp($node, 'tagName', 'section'));

        return $this->createElement($tagName, $this->mergeNodeAttributes($node, [
            'class' => 'pm-section pm-section--' . $this->sanitizeIdentifier($variant),
        ]), $childrenHtml);
    }

    /**
     * @param PageModelSchema::BuilderNode $node
     */
    private function renderContainer(array $node, string $childrenHtml): string
    {
        $tagName = $this->sanitizeTagName($this->readStringProp($node, 'tagName', 'div'));

        return $this->createElement($tagName, $this->mergeNodeAttributes($node, [
            'class' => 'pm-container',
        ]), $childrenHtml);
    }

    /**
     * @param PageModelSchema::BuilderNode $node
     */
    private function renderHeading(array $node): string
    {
        $tagName = $this->sanitizeHeadingTag($this->readStringProp($node, 'level', 'h2'));
        $eyebrow = $this->readStringProp($node, 'eyebrow');
        $text = $this->escapeHtml($this->readStringProp($node, 'text', ''));
        $html = $eyebrow !== ''
            ? sprintf('<span class="pm-heading__eyebrow">%s</span><span class="pm-heading__text">%s</span>', $this->escapeHtml($eyebrow), $text)
            : sprintf('<span class="pm-heading__text">%s</span>', $text);

        return $this->createElement($tagName, $this->mergeNodeAttributes($node, [
            'class' => 'pm-heading',
        ]), $html);
    }

    /**
     * @param PageModelSchema::BuilderNode $node
     */
    private function renderText(array $node): string
    {
        return $this->createElement('p', $this->mergeNodeAttributes($node, [
            'class' => 'pm-text',
        ]), $this->escapeHtml($this->readStringProp($node, 'text', '')));
    }

    /**
     * @param PageModelSchema::BuilderNode $node
     */
    private function renderImage(array $node): string
    {
        $src = $this->readStringProp($node, 'src');
        $alt = $this->readStringProp($node, 'alt');
        $caption = $this->readStringProp($node, 'caption');
        $imageHtml = $src !== ''
            ? sprintf('<img src="%s" alt="%s" />', $this->escapeAttribute($src), $this->escapeAttribute($alt))
            : '';

        if ($caption !== '') {
            $imageHtml .= sprintf('<figcaption>%s</figcaption>', $this->escapeHtml($caption));
        }

        return $this->createElement('figure', $this->mergeNodeAttributes($node, [
            'class' => 'pm-image',
        ]), $imageHtml);
    }

    /**
     * @param PageModelSchema::BuilderNode $node
     */
    private function renderButton(array $node): string
    {
        $target = $this->readStringProp($node, 'target', '_self');
        $attributes = [
            'class' => 'pm-button',
            'href' => $this->readStringProp($node, 'href', '#'),
            'target' => $target,
        ];

        if ($target === '_blank') {
            $attributes['rel'] = 'noopener noreferrer';
        }

        return $this->createElement('a', $this->mergeNodeAttributes($node, $attributes), $this->escapeHtml($this->readStringProp($node, 'text', 'Jetzt starten')));
    }

    /**
     * @param PageModelSchema::BuilderNode $node
     */
    private function renderCustomHtml(array $node): string
    {
        return $this->createElement('div', $this->mergeNodeAttributes($node, [
            'class' => 'pm-html',
        ]), $this->readStringProp($node, 'html', ''));
    }

    /**
     * @param PageModelSchema::BuilderNode $node
     * @param list<string> $warnings
     */
    private function renderUnknownNode(array $node, string $childrenHtml, array &$warnings): string
    {
        $mappedHtml = $this->renderByExportMapping($node, $childrenHtml);

        if ($mappedHtml !== null) {
            return $mappedHtml;
        }

        $warnings[] = sprintf('Widget "%s" ist im HTML-Export nicht spezifisch implementiert und wird als generischer Wrapper ausgegeben.', (string) ($node['type'] ?? 'unbekannt'));

        return $this->createElement('div', $this->mergeNodeAttributes($node, [
            'class' => 'pm-node pm-node--unknown',
            'data-widget-type' => (string) ($node['type'] ?? ''),
        ]), $childrenHtml);
    }

    /**
     * @param PageModelSchema::BuilderNode $node
     */
    private function renderByExportMapping(array $node, string $childrenHtml): ?string
    {
        $export = is_array($node['export'] ?? null) ? $node['export'] : null;

        if ($export === null) {
            return null;
        }

        $mode = is_string($export['mode'] ?? null) ? $export['mode'] : 'semantic';

        if ($mode === 'omit') {
            return $childrenHtml;
        }

        if ($mode === 'raw') {
            $rawHtml = $this->readStringProp($node, 'html', $childrenHtml);

            return $rawHtml !== '' ? $rawHtml : null;
        }

        $tagName = $this->sanitizeTagName(is_string($export['tagName'] ?? null) ? $export['tagName'] : 'div');
        $classes = [];

        if (is_array($export['classes'] ?? null)) {
            foreach ($export['classes'] as $className) {
                if (is_string($className) && $className !== '') {
                    $classes[] = $className;
                }
            }
        }

        $html = $childrenHtml;

        if ($html === '') {
            $html = $this->readStringProp($node, 'html');
        }

        if ($html === '') {
            $html = $this->escapeHtml($this->readStringProp($node, 'text'));
        }

        return $this->createElement($tagName, $this->mergeNodeAttributes($node, [
            'class' => implode(' ', $classes),
            'data-widget-type' => (string) ($node['type'] ?? ''),
        ]), $html);
    }

    /**
     * @param PageModelSchema::BuilderPageModel $page
     * @param array{title?:string, cssPaths?:list<string>, jsPaths?:list<string>} $options
     */
    private function renderDocumentHtml(array $page, string $html, array $options): string
    {
        $title = $this->escapeHtml(is_string($options['title'] ?? null) ? $options['title'] : (string) ($page['title'] ?? 'PageMeister Export'));
        $cssPaths = is_array($options['cssPaths'] ?? null) ? $options['cssPaths'] : [];
        $jsPaths = is_array($options['jsPaths'] ?? null) ? $options['jsPaths'] : [];
        $htmlAttributes = $this->serializeAttributes(array_merge([
            'lang' => is_string($page['locale'] ?? null) && $page['locale'] !== '' ? $page['locale'] : 'de',
        ], $this->jsonAttributesToStrings(is_array($page['settings']['htmlAttributes'] ?? null) ? $page['settings']['htmlAttributes'] : [])));
        $bodyAttributes = $this->serializeAttributes(array_merge([
            'class' => 'pm-page pm-page--' . $this->sanitizeIdentifier((string) ($page['slug'] ?? $page['id'] ?? 'export')),
        ], $this->jsonAttributesToStrings(is_array($page['settings']['bodyAttributes'] ?? null) ? $page['settings']['bodyAttributes'] : [])));

        $head = [
            '<meta charset="utf-8" />',
            '<meta name="viewport" content="width=device-width, initial-scale=1" />',
            '<meta name="generator" content="PageMeister Export" />',
            sprintf('<title>%s</title>', $title),
        ];

        foreach ($cssPaths as $cssPath) {
            if (is_string($cssPath) && $cssPath !== '') {
                $head[] = sprintf('<link rel="stylesheet" href="%s" />', $this->escapeAttribute($cssPath));
            }
        }

        $tail = [];

        foreach ($jsPaths as $jsPath) {
            if (is_string($jsPath) && $jsPath !== '') {
                $tail[] = sprintf('<script src="%s"></script>', $this->escapeAttribute($jsPath));
            }
        }

        return implode('', [
            '<!doctype html>',
            sprintf('<html%s>', $htmlAttributes !== '' ? ' ' . $htmlAttributes : ''),
            '<head>',
            implode('', $head),
            '</head>',
            sprintf('<body%s>', $bodyAttributes !== '' ? ' ' . $bodyAttributes : ''),
            $html,
            implode('', $tail),
            '</body>',
            '</html>',
        ]);
    }

    /**
     * @param PageModelSchema::BuilderNode $node
     * @param array<string, string> $attributes
     * @return array<string, string>
     */
    private function mergeNodeAttributes(array $node, array $attributes): array
    {
        $classes = $this->splitClasses($attributes['class'] ?? '');
        $classes[] = 'pm-node-' . $this->sanitizeIdentifier((string) ($node['id'] ?? 'node'));
        $attributes['class'] = implode(' ', array_values(array_unique(array_filter($classes))));

        $exportAttributes = is_array($node['export']['attributes'] ?? null) ? $node['export']['attributes'] : [];

        foreach ($exportAttributes as $key => $value) {
            if (! is_string($key) || $key === '' || $value === null) {
                continue;
            }

            if ($key === 'class') {
                $attributes['class'] = implode(' ', array_values(array_unique(array_filter([
                    ...$this->splitClasses($attributes['class'] ?? ''),
                    ...$this->splitClasses((string) $value),
                ]))));

                continue;
            }

            if (is_scalar($value)) {
                $attributes[$key] = (string) $value;
            }
        }

        return $attributes;
    }

    /**
     * @param array<string, mixed> $attributes
     */
    private function serializeAttributes(array $attributes): string
    {
        $pairs = [];

        foreach ($attributes as $key => $value) {
            if (! is_string($key) || $key === '' || ! is_string($value) || $value === '') {
                continue;
            }

            $pairs[] = sprintf('%s="%s"', $key, $this->escapeAttribute($value));
        }

        return implode(' ', $pairs);
    }

    /**
     * @param array<string, mixed> $attributes
     * @return array<string, string>
     */
    private function jsonAttributesToStrings(array $attributes): array
    {
        $normalized = [];

        foreach ($attributes as $key => $value) {
            if (! is_string($key) || $key === '') {
                continue;
            }

            if (is_string($value) || is_numeric($value) || is_bool($value)) {
                $normalized[$key] = (string) $value;
            }
        }

        return $normalized;
    }

    /**
     * @param array<string, string> $attributes
     */
    private function createElement(string $tagName, array $attributes, string $html): string
    {
        $serialized = $this->serializeAttributes($attributes);

        return sprintf('<%1$s%2$s>%3$s</%1$s>', $tagName, $serialized !== '' ? ' ' . $serialized : '', $html);
    }

    /**
     * @param PageModelSchema::BuilderNode $node
     */
    private function readStringProp(array $node, string $key, string $fallback = ''): string
    {
        $value = $node['props'][$key] ?? null;

        return is_string($value) ? $value : $fallback;
    }

    private function sanitizeTagName(string $tagName): string
    {
        return preg_match('/^[a-z][a-z0-9-]*$/i', $tagName) === 1 ? strtolower($tagName) : 'div';
    }

    private function sanitizeHeadingTag(string $tagName): string
    {
        return preg_match('/^h[1-6]$/i', $tagName) === 1 ? strtolower($tagName) : 'h2';
    }

    private function sanitizeIdentifier(string $value): string
    {
        $normalized = strtolower(trim($value));
        $normalized = preg_replace('/[^a-z0-9_-]+/', '-', $normalized) ?? '';

        return trim($normalized, '-') ?: 'node';
    }

    /**
     * @return list<string>
     */
    private function splitClasses(string $classNames): array
    {
        $parts = preg_split('/\s+/', trim($classNames)) ?: [];

        return array_values(array_filter($parts, static fn (string $part): bool => $part !== ''));
    }

    private function escapeAttribute(string $value): string
    {
        return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }

    private function escapeHtml(string $value): string
    {
        return htmlspecialchars($value, ENT_NOQUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }
}