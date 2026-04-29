<?php

declare(strict_types=1);

namespace PageMeister\Tests\Unit\Rendering;

use PageMeister\Builder\PageModelSchema;
use PageMeister\Rendering\HtmlRenderer;
use PHPUnit\Framework\TestCase;

final class HtmlRendererTest extends TestCase
{
    public function testRenderBuildsDocumentHtmlWithCoreWidgets(): void
    {
        $page = PageModelSchema::createPage();
        $rootNodeId = $page['rootNodeIds'][0];

        $textNode = PageModelSchema::createNode('node_text', 'text', [
            'parentId' => $rootNodeId,
            'props' => [
                'text' => 'Hallo Welt',
            ],
        ]);
        $buttonNode = PageModelSchema::createNode('node_button', 'button', [
            'parentId' => $rootNodeId,
            'props' => [
                'text' => 'Mehr erfahren',
                'href' => '/mehr',
                'target' => '_blank',
            ],
        ]);
        $htmlNode = PageModelSchema::createNode('node_html', 'html', [
            'parentId' => $rootNodeId,
            'props' => [
                'html' => '<div data-fragment="custom">Eigener Block</div>',
            ],
        ]);

        $page['nodes'][$rootNodeId]['childIds'] = ['node_text', 'node_button', 'node_html'];
        $page['nodes']['node_text'] = $textNode;
        $page['nodes']['node_button'] = $buttonNode;
        $page['nodes']['node_html'] = $htmlNode;

        $renderer = new HtmlRenderer();
        $result = $renderer->render($page, [
            'title' => 'Landing',
            'cssPaths' => ['assets/css/page.css'],
            'jsPaths' => ['assets/js/page.js'],
        ]);

        self::assertSame([], $result['warnings']);
        self::assertStringContainsString('<title>Landing</title>', $result['documentHtml']);
        self::assertStringContainsString('href="assets/css/page.css"', $result['documentHtml']);
        self::assertStringContainsString('src="assets/js/page.js"', $result['documentHtml']);
        self::assertStringContainsString('Hallo Welt', $result['html']);
        self::assertStringContainsString('href="/mehr"', $result['html']);
        self::assertStringContainsString('rel="noopener noreferrer"', $result['html']);
        self::assertStringContainsString('<div data-fragment="custom">Eigener Block</div>', $result['html']);
    }

    public function testRenderReportsUnknownWidgetsAsWarnings(): void
    {
        $page = PageModelSchema::createPage();
        $rootNodeId = $page['rootNodeIds'][0];
        $unknownNode = PageModelSchema::createNode('node_video', 'video', [
            'parentId' => $rootNodeId,
        ]);

        $page['nodes'][$rootNodeId]['childIds'] = ['node_video'];
        $page['nodes']['node_video'] = $unknownNode;

        $renderer = new HtmlRenderer();
        $result = $renderer->render($page);

        self::assertCount(1, $result['warnings']);
        self::assertStringContainsString('Widget "video"', $result['warnings'][0]);
        self::assertStringContainsString('data-widget-type="video"', $result['html']);
    }

    public function testRenderUsesDeclarativeExportMappingForCustomWidgets(): void
    {
        $page = PageModelSchema::createPage();
        $rootNodeId = $page['rootNodeIds'][0];
        $customNode = PageModelSchema::createNode('node_badge', 'promo_badge', [
            'parentId' => $rootNodeId,
            'props' => [
                'text' => 'Neu',
            ],
            'export' => [
                'mode' => 'semantic',
                'tagName' => 'aside',
                'classes' => ['pm-promo-badge'],
                'attributes' => [
                    'data-variant' => 'highlight',
                ],
            ],
        ]);

        $page['nodes'][$rootNodeId]['childIds'] = ['node_badge'];
        $page['nodes']['node_badge'] = $customNode;

        $renderer = new HtmlRenderer();
        $result = $renderer->render($page);

        self::assertSame([], $result['warnings']);
        self::assertStringContainsString('<aside', $result['html']);
        self::assertStringContainsString('class="pm-promo-badge pm-node-node_badge"', $result['html']);
        self::assertStringContainsString('data-variant="highlight"', $result['html']);
        self::assertStringContainsString('data-widget-type="promo_badge"', $result['html']);
        self::assertStringContainsString('Neu', $result['html']);
    }
}