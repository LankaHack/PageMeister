<?php

declare(strict_types=1);

namespace PageMeister\Import;

use DOMDocument;
use DOMElement;
use DOMNode;
use DOMText;
use DOMXPath;
use PageMeister\Builder\PageModelSchema;
use WP_Error;
use WP_Post;

final class HtmlImportService
{
    private const MAX_SOURCE_BYTES = 1000000;

    /**
     * @return array{page: PageModelSchema::BuilderPageModel, report: array{sourceLength:int, mappedNodeCount:int, fallbackNodeCount:int, customHtmlNodeCount:int, ignoredTagCount:int, items:list<array{level:'info'|'warning', code:string, message:string, domPath?:string}>}}|WP_Error
     */
    public function import(string $html, int $postId = 0): array|WP_Error
    {
        if (trim($html) === '') {
            return new WP_Error(
                'pagemeister_import_empty_html',
                __('HTML input must not be empty.', 'pagemeister'),
                ['status' => 400]
            );
        }

        if (strlen($html) > self::MAX_SOURCE_BYTES) {
            return new WP_Error(
                'pagemeister_import_html_too_large',
                sprintf(
                    /* translators: %d: maximum import size in bytes */
                    __('HTML input exceeds the maximum import size of %d bytes.', 'pagemeister'),
                    self::MAX_SOURCE_BYTES
                ),
                ['status' => 413]
            );
        }

        if (! class_exists(DOMDocument::class)) {
            return new WP_Error(
                'pagemeister_import_dom_unavailable',
                __('DOMDocument is not available on this server.', 'pagemeister'),
                ['status' => 500]
            );
        }

        $report = $this->createReport(strlen($html));
        $document = $this->loadDocument($html, $report);

        if ($document instanceof WP_Error) {
            return $document;
        }

        $body = $document->getElementsByTagName('body')->item(0);

        if (! $body instanceof DOMElement) {
            return new WP_Error(
                'pagemeister_import_invalid_document',
                __('The imported HTML document does not contain a body element.', 'pagemeister'),
                ['status' => 400]
            );
        }

        $page = $this->createImportedPage($postId);

        foreach ($body->childNodes as $childNode) {
            $nodeId = $this->mapDomNode($childNode, $page, $report, null);

            if ($nodeId !== null) {
                $page['rootNodeIds'][] = $nodeId;
            }
        }

        if ($page['rootNodeIds'] === []) {
            $fallbackNode = $this->createCustomHtmlNode($page, $html, null, 'document');
            $page['rootNodeIds'][] = $fallbackNode['id'];
            $page['nodes'][$fallbackNode['id']] = $fallbackNode;
            $report['mappedNodeCount']++;
            $report['fallbackNodeCount']++;
            $report['customHtmlNodeCount']++;
            $this->appendReportItem(
                $report,
                'warning',
                'empty_mapping_fallback',
                __('The HTML import could not map any node and was preserved as custom HTML.', 'pagemeister')
            );
        }

        return [
            'page' => $page,
            'report' => $report,
        ];
    }

    /**
     * @param array{sourceLength:int, mappedNodeCount:int, fallbackNodeCount:int, customHtmlNodeCount:int, ignoredTagCount:int, items:list<array{level:'info'|'warning', code:string, message:string, domPath?:string}>} $report
     * @return DOMDocument|WP_Error
     */
    private function loadDocument(string $html, array &$report): DOMDocument|WP_Error
    {
        $document = new DOMDocument('1.0', 'UTF-8');
        $markup = $this->containsDocumentShell($html)
            ? $html
            : '<!DOCTYPE html><html><body>' . $html . '</body></html>';

        $internalErrors = libxml_use_internal_errors(true);
        $loaded = $document->loadHTML($markup, LIBXML_NONET | LIBXML_NOWARNING | LIBXML_NOERROR | LIBXML_COMPACT);
        $errors = libxml_get_errors();
        libxml_clear_errors();
        libxml_use_internal_errors($internalErrors);

        if (! $loaded) {
            return new WP_Error(
                'pagemeister_import_parse_failed',
                __('The HTML input could not be parsed.', 'pagemeister'),
                ['status' => 400]
            );
        }

        if ($errors !== []) {
            $this->appendReportItem(
                $report,
                'warning',
                'html_parse_recovered',
                sprintf(
                    /* translators: %d: recovered parser errors */
                    __('The HTML parser recovered from %d structural issues.', 'pagemeister'),
                    count($errors)
                )
            );
        }

        $xpath = new DOMXPath($document);

        foreach ($xpath->query('//script|//style|//link[@rel="stylesheet"]') ?: [] as $ignoredNode) {
            if (! $ignoredNode instanceof DOMElement) {
                continue;
            }

            $report['ignoredTagCount']++;
            $this->appendReportItem(
                $report,
                'warning',
                'ignored_asset_tag',
                sprintf(
                    /* translators: %s: ignored tag name */
                    __('Ignored <%s> during import.', 'pagemeister'),
                    $ignoredNode->tagName
                ),
                $this->buildDomPath($ignoredNode)
            );

            $ignoredNode->parentNode?->removeChild($ignoredNode);
        }

        return $document;
    }

    /**
     * @param PageModelSchema::BuilderPageModel $page
     * @param array{sourceLength:int, mappedNodeCount:int, fallbackNodeCount:int, customHtmlNodeCount:int, ignoredTagCount:int, items:list<array{level:'info'|'warning', code:string, message:string, domPath?:string}>} $report
     */
    private function mapDomNode(DOMNode $node, array &$page, array &$report, ?string $parentId): ?string
    {
        if ($node instanceof DOMText) {
            $text = $this->normalizeText($node->wholeText);

            if ($text === '') {
                return null;
            }

            $textNode = $this->createTextNode($page, $text, $parentId, '#text', null);
            $page['nodes'][$textNode['id']] = $textNode;

            return $textNode['id'];
        }

        if (! $node instanceof DOMElement) {
            return null;
        }

        $tagName = strtolower($node->tagName);
        $domPath = $this->buildDomPath($node);

        if ($this->shouldIgnoreElement($tagName)) {
            $report['ignoredTagCount']++;

            return null;
        }

        if ($this->isHeadingTag($tagName)) {
            $headingNode = $this->createHeadingNode($page, $node, $parentId, $domPath);
            $page['nodes'][$headingNode['id']] = $headingNode;
            $report['mappedNodeCount']++;

            return $headingNode['id'];
        }

        if (in_array($tagName, ['p', 'ul', 'ol', 'span', 'strong', 'em', 'small', 'label'], true) || $this->shouldTreatAsTextContainer($node)) {
            $textNode = $this->createTextNode($page, $this->extractTextContent($node), $parentId, $tagName, $domPath, $node);
            $page['nodes'][$textNode['id']] = $textNode;
            $report['mappedNodeCount']++;

            return $textNode['id'];
        }

        if ($tagName === 'img') {
            $imageNode = $this->createImageNode($page, $node, $parentId, $domPath);
            $page['nodes'][$imageNode['id']] = $imageNode;
            $report['mappedNodeCount']++;

            return $imageNode['id'];
        }

        if ($this->shouldTreatAsButton($node)) {
            $buttonNode = $this->createButtonNode($page, $node, $parentId, $domPath);
            $page['nodes'][$buttonNode['id']] = $buttonNode;
            $report['mappedNodeCount']++;

            return $buttonNode['id'];
        }

        if ($this->isSectionLike($tagName) || $this->isContainerLike($tagName)) {
            $type = $this->isSectionLike($tagName) ? 'section' : 'container';
            $layoutNode = $this->createLayoutNode($page, $type, $node, $parentId, $domPath);
            $childIds = [];

            foreach ($node->childNodes as $childNode) {
                $childId = $this->mapDomNode($childNode, $page, $report, $layoutNode['id']);

                if ($childId !== null) {
                    $childIds[] = $childId;
                }
            }

            if ($childIds === []) {
                $text = $this->extractTextContent($node);

                if ($text !== '') {
                    $textNode = $this->createTextNode($page, $text, $layoutNode['id'], '#text', $domPath, $node);
                    $page['nodes'][$textNode['id']] = $textNode;
                    $childIds[] = $textNode['id'];
                    $report['mappedNodeCount']++;
                }
            }

            $layoutNode['childIds'] = $childIds;
            $page['nodes'][$layoutNode['id']] = $layoutNode;
            $report['mappedNodeCount']++;

            return $layoutNode['id'];
        }

        $fallbackNode = $this->createCustomHtmlNode($page, $node->ownerDocument?->saveHTML($node) ?: '', $parentId, $domPath, $node);
        $page['nodes'][$fallbackNode['id']] = $fallbackNode;
        $report['mappedNodeCount']++;
        $report['fallbackNodeCount']++;
        $report['customHtmlNodeCount']++;
        $this->appendReportItem(
            $report,
            'warning',
            'custom_html_fallback',
            sprintf(
                /* translators: %s: tag name */
                __('Imported <%s> as custom HTML fallback.', 'pagemeister'),
                $tagName
            ),
            $domPath
        );

        return $fallbackNode['id'];
    }

    /**
     * @return PageModelSchema::BuilderPageModel
     */
    private function createImportedPage(int $postId): array
    {
        $page = PageModelSchema::createPage();
        $post = $postId > 0 ? get_post($postId) : null;
        $title = $post instanceof WP_Post && $post->post_title !== ''
            ? $post->post_title
            : __('HTML-Import', 'pagemeister');
        $slug = $post instanceof WP_Post && $post->post_name !== ''
            ? $post->post_name
            : sanitize_title($title);

        $page['id'] = $postId > 0 ? 'post_' . $postId : 'page_import_' . wp_generate_uuid4();
        $page['title'] = $title;
        $page['slug'] = $slug !== '' ? $slug : 'html-import';
        $page['rootNodeIds'] = [];
        $page['nodes'] = [];
        $page['meta']['postId'] = $postId > 0 ? $postId : null;
        $page['meta']['source'] = 'import';
        $page['meta']['importedFrom'] = 'html';

        return $page;
    }

    /**
     * @return array{sourceLength:int, mappedNodeCount:int, fallbackNodeCount:int, customHtmlNodeCount:int, ignoredTagCount:int, items:list<array{level:'info'|'warning', code:string, message:string, domPath?:string}>}
     */
    private function createReport(int $sourceLength): array
    {
        return [
            'sourceLength' => $sourceLength,
            'mappedNodeCount' => 0,
            'fallbackNodeCount' => 0,
            'customHtmlNodeCount' => 0,
            'ignoredTagCount' => 0,
            'items' => [],
        ];
    }

    /**
     * @param array{sourceLength:int, mappedNodeCount:int, fallbackNodeCount:int, customHtmlNodeCount:int, ignoredTagCount:int, items:list<array{level:'info'|'warning', code:string, message:string, domPath?:string}>} $report
     */
    private function appendReportItem(array &$report, string $level, string $code, string $message, ?string $domPath = null): void
    {
        $item = [
            'level' => $level,
            'code' => $code,
            'message' => $message,
        ];

        if ($domPath !== null && $domPath !== '') {
            $item['domPath'] = $domPath;
        }

        $report['items'][] = $item;
    }

    /**
     * @param PageModelSchema::BuilderPageModel $page
     * @param DOMElement|null $element
     * @return PageModelSchema::BuilderNode
     */
    private function createHeadingNode(array &$page, DOMElement $element, ?string $parentId, string $domPath): array
    {
        $tagName = strtolower($element->tagName);
        $node = PageModelSchema::createNode(
            $this->generateNodeId('heading'),
            'heading',
            [
                'parentId' => $parentId,
                'props' => [
                    'level' => $tagName,
                    'text' => $this->extractTextContent($element),
                    'eyebrow' => '',
                    'align' => 'left',
                    'color' => '',
                ],
                'importTrace' => $this->buildImportTrace($element, $domPath),
            ]
        );

        $page['meta']['updatedAt'] = gmdate('c');

        return $this->markMappedNode($page, $node);
    }

    /**
     * @param PageModelSchema::BuilderPageModel $page
     * @param DOMElement|null $element
     * @return PageModelSchema::BuilderNode
     */
    private function createTextNode(array &$page, string $text, ?string $parentId, string $sourceId, ?string $domPath = null, ?DOMElement $element = null): array
    {
        $node = PageModelSchema::createNode(
            $this->generateNodeId('text'),
            'text',
            [
                'parentId' => $parentId,
                'props' => [
                    'text' => $text,
                    'align' => 'left',
                    'size' => 'md',
                    'color' => '',
                ],
                'importTrace' => $this->buildImportTrace($element, $domPath, $sourceId),
            ]
        );

        $page['meta']['updatedAt'] = gmdate('c');

        return $this->markMappedNode($page, $node);
    }

    /**
     * @param PageModelSchema::BuilderPageModel $page
     * @return PageModelSchema::BuilderNode
     */
    private function createImageNode(array &$page, DOMElement $element, ?string $parentId, string $domPath): array
    {
        $src = trim($element->getAttribute('src'));

        $node = PageModelSchema::createNode(
            $this->generateNodeId('image'),
            'image',
            [
                'parentId' => $parentId,
                'props' => [
                    'src' => $src,
                    'alt' => trim($element->getAttribute('alt')),
                    'caption' => trim($element->getAttribute('title')),
                ],
                'importTrace' => $this->buildImportTrace($element, $domPath),
            ]
        );

        $page['meta']['updatedAt'] = gmdate('c');

        return $this->markMappedNode($page, $node);
    }

    /**
     * @param PageModelSchema::BuilderPageModel $page
     * @return PageModelSchema::BuilderNode
     */
    private function createButtonNode(array &$page, DOMElement $element, ?string $parentId, string $domPath): array
    {
        $target = strtolower(trim($element->getAttribute('target')));
        $node = PageModelSchema::createNode(
            $this->generateNodeId('button'),
            'button',
            [
                'parentId' => $parentId,
                'props' => [
                    'text' => $this->extractButtonText($element),
                    'href' => trim($element->getAttribute('href')) !== '' ? trim($element->getAttribute('href')) : '#',
                    'variant' => 'primary',
                    'size' => 'md',
                    'fullWidth' => 'false',
                    'target' => $target === '_blank' ? '_blank' : '_self',
                ],
                'importTrace' => $this->buildImportTrace($element, $domPath),
            ]
        );

        $page['meta']['updatedAt'] = gmdate('c');

        return $this->markMappedNode($page, $node);
    }

    /**
     * @param PageModelSchema::BuilderPageModel $page
     * @return PageModelSchema::BuilderNode
     */
    private function createLayoutNode(array &$page, string $type, DOMElement $element, ?string $parentId, string $domPath): array
    {
        $overrides = [
            'parentId' => $parentId,
            'importTrace' => $this->buildImportTrace($element, $domPath),
        ];

        if ($type === 'section') {
            $overrides['props'] = [
                'tagName' => 'section',
                'variant' => 'default',
                'name' => ucfirst(strtolower($element->tagName)),
            ];
        } else {
            $overrides['props'] = [
                'tagName' => 'div',
                'direction' => 'column',
                'justify' => 'start',
                'align' => 'stretch',
                'gap' => '16px',
                'padding' => '24px',
                'background' => '',
                'radius' => '0px',
            ];
        }

        $node = PageModelSchema::createNode($this->generateNodeId($type), $type, $overrides);
        $page['meta']['updatedAt'] = gmdate('c');

        return $this->markMappedNode($page, $node);
    }

    /**
     * @param PageModelSchema::BuilderPageModel $page
     * @param DOMElement|null $element
     * @return PageModelSchema::BuilderNode
     */
    private function createCustomHtmlNode(array &$page, string $html, ?string $parentId, ?string $domPath = null, ?DOMElement $element = null): array
    {
        $node = PageModelSchema::createNode(
            $this->generateNodeId('html'),
            'html',
            [
                'parentId' => $parentId,
                'props' => [
                    'html' => $html,
                    'label' => 'Custom HTML',
                ],
                'export' => [
                    'mode' => 'raw',
                    'tagName' => 'div',
                    'classes' => ['pm-html'],
                ],
                'importTrace' => $this->buildImportTrace($element, $domPath, $element?->tagName ?? 'html-fallback', ['custom-html-fallback']),
            ]
        );

        $page['meta']['updatedAt'] = gmdate('c');

        return $this->markMappedNode($page, $node);
    }

    /**
     * @param PageModelSchema::BuilderPageModel $page
     * @param PageModelSchema::BuilderNode $node
     * @return PageModelSchema::BuilderNode
     */
    private function markMappedNode(array &$page, array $node): array
    {
        $page['meta']['revision'] = max(1, (int) ($page['meta']['revision'] ?? 1));

        return $node;
    }

    /**
     * @return array{source:'html-import', sourceId?:string, domPath?:string, preservedAttributes?:array<string, string>, warnings:list<string>}
     */
    private function buildImportTrace(?DOMElement $element, ?string $domPath, ?string $sourceId = null, array $warnings = []): array
    {
        $trace = [
            'source' => 'html-import',
            'warnings' => $warnings,
        ];

        if ($sourceId !== null && $sourceId !== '') {
            $trace['sourceId'] = $sourceId;
        }

        if ($domPath !== null && $domPath !== '') {
            $trace['domPath'] = $domPath;
        }

        if ($element instanceof DOMElement) {
            $preservedAttributes = $this->extractPreservedAttributes($element);

            if ($preservedAttributes !== []) {
                $trace['preservedAttributes'] = $preservedAttributes;
            }
        }

        return $trace;
    }

    /**
     * @return array<string, string>
     */
    private function extractPreservedAttributes(DOMElement $element): array
    {
        $attributes = [];

        foreach (['id', 'class', 'style', 'data-testid', 'role'] as $attributeName) {
            $attributeValue = trim($element->getAttribute($attributeName));

            if ($attributeValue !== '') {
                $attributes[$attributeName] = $attributeValue;
            }
        }

        return $attributes;
    }

    private function extractTextContent(DOMElement $element): string
    {
        $tagName = strtolower($element->tagName);

        if (in_array($tagName, ['ul', 'ol'], true)) {
            $items = [];
            $index = 1;

            foreach ($element->childNodes as $childNode) {
                if (! $childNode instanceof DOMElement || strtolower($childNode->tagName) !== 'li') {
                    continue;
                }

                $content = $this->normalizeText($childNode->textContent ?? '');

                if ($content === '') {
                    continue;
                }

                $prefix = $tagName === 'ol'
                    ? sprintf('%d. ', $index++)
                    : '- ';
                $items[] = $prefix . $content;
            }

            return implode("\n", $items);
        }

        return $this->normalizeText($element->textContent ?? '');
    }

    private function extractButtonText(DOMElement $element): string
    {
        $text = $this->normalizeText($element->textContent ?? '');

        if ($text !== '') {
            return $text;
        }

        $ariaLabel = $this->normalizeText($element->getAttribute('aria-label'));

        return $ariaLabel !== '' ? $ariaLabel : __('Button', 'pagemeister');
    }

    private function normalizeText(string $text): string
    {
        return trim((string) preg_replace('/\s+/u', ' ', $text));
    }

    private function isHeadingTag(string $tagName): bool
    {
        return in_array($tagName, ['h1', 'h2', 'h3', 'h4', 'h5', 'h6'], true);
    }

    private function shouldTreatAsButton(DOMElement $element): bool
    {
        $tagName = strtolower($element->tagName);

        if ($tagName === 'button') {
            return true;
        }

        if ($tagName === 'a') {
            return true;
        }

        $className = $element->getAttribute('class');

        return (bool) preg_match('/\b(btn|button|cta)\b/i', $className)
            || strtolower($element->getAttribute('role')) === 'button';
    }

    private function shouldTreatAsTextContainer(DOMElement $element): bool
    {
        $tagName = strtolower($element->tagName);

        if (! in_array($tagName, ['div', 'article', 'section'], true)) {
            return false;
        }

        foreach ($element->childNodes as $childNode) {
            if ($childNode instanceof DOMElement) {
                return false;
            }
        }

        return $this->normalizeText($element->textContent ?? '') !== '';
    }

    private function isSectionLike(string $tagName): bool
    {
        return in_array($tagName, ['section', 'main', 'header', 'footer'], true);
    }

    private function isContainerLike(string $tagName): bool
    {
        return in_array($tagName, ['div', 'article', 'nav', 'aside'], true);
    }

    private function shouldIgnoreElement(string $tagName): bool
    {
        return in_array($tagName, ['script', 'style', 'link', 'meta', 'noscript', 'template'], true);
    }

    private function containsDocumentShell(string $html): bool
    {
        return (bool) preg_match('/<(?:!doctype|html|body)\b/i', $html);
    }

    private function buildDomPath(DOMElement $element): string
    {
        $segments = [];
        $currentNode = $element;

        while ($currentNode instanceof DOMElement && strtolower($currentNode->tagName) !== 'html') {
            $index = 1;
            $sibling = $currentNode->previousSibling;

            while ($sibling !== null) {
                if ($sibling instanceof DOMElement && strtolower($sibling->tagName) === strtolower($currentNode->tagName)) {
                    $index++;
                }

                $sibling = $sibling->previousSibling;
            }

            array_unshift($segments, sprintf('%s[%d]', strtolower($currentNode->tagName), $index));
            $parentNode = $currentNode->parentNode;
            $currentNode = $parentNode instanceof DOMElement ? $parentNode : null;
        }

        return implode(' > ', $segments);
    }

    private function generateNodeId(string $type): string
    {
        return sprintf('node_%s_%s', sanitize_key($type), wp_generate_uuid4());
    }
}