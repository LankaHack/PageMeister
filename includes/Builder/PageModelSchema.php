<?php

declare(strict_types=1);

namespace PageMeister\Builder;

/**
 * Canonical array schema for PageMeister builder documents.
 *
 * The document is intentionally normalized (`nodes` map + `rootNodeIds`) to keep
 * drag-and-drop, history snapshots, responsive overrides and later REST validation predictable.
 *
 * @phpstan-type BreakpointName 'desktop'|'tablet'|'mobile'
 * @phpstan-type JsonScalar string|int|float|bool|null
 * @phpstan-type JsonValue JsonScalar|array<string, JsonScalar|array|list>|list<JsonScalar|array|list>
 * @phpstan-type TokenReference array{kind:'token', collection:string, tokenId:string, fallback?:JsonScalar}
 * @phpstan-type StyleValue JsonScalar|TokenReference|list<JsonScalar|TokenReference>
 * @phpstan-type NodeStyleMap array<string, StyleValue>
 * @phpstan-type ResponsiveNodeStyles array{desktop: NodeStyleMap, tablet: NodeStyleMap, mobile: NodeStyleMap}
 * @phpstan-type ResponsiveVisibility array{desktop: bool, tablet: bool, mobile: bool}
 * @phpstan-type BuilderNodeBinding array{source:string, path:string, fallback?:JsonValue, transform?:string}
 * @phpstan-type ImportTrace array{source:string, sourceId?:string, domPath?:string, preservedAttributes?:array<string, string>, warnings:list<string>}
 * @phpstan-type ExportAssetHint array{kind:string, handle:string}
 * @phpstan-type ExportMapping array{mode:'semantic'|'raw'|'omit', tagName?:string, classes?:list<string>, attributes?:array<string, JsonValue>, assetHints?:list<ExportAssetHint>}
 * @phpstan-type ReusableNodeLink array{kind:'section-template'|'global-component', libraryId:string, syncMode:'detached'|'linked', label?:string, updatedAt?:string}
 * @phpstan-type BuilderNodeMeta array{createdAt:string, updatedAt:string, customName?:string, notes?:string, locked:bool, hidden:bool, reusableSource?:ReusableNodeLink}
 * @phpstan-type BuilderNode array{id:string, type:string, label:string, parentId:string|null, childIds:list<string>, props:array<string, JsonValue>, styles:ResponsiveNodeStyles, bindings:array<string, BuilderNodeBinding>, visibility:ResponsiveVisibility, animation:array<string, JsonValue>, importTrace?:ImportTrace, export?:ExportMapping, meta:BuilderNodeMeta}
 * @phpstan-type BreakpointDefinition array{id:BreakpointName, label:string, width:int, icon:string}
 * @phpstan-type DesignTokenMeta array{createdAt:string, updatedAt:string, scope:'global'|'theme'|'component', description?:string}
 * @phpstan-type DesignToken array{id:string, label:string, value:JsonValue, aliases?:list<string>, meta:DesignTokenMeta}
 * @phpstan-type DesignTokenRegistry array{colors:array<string, DesignToken>, typography:array<string, DesignToken>, spacing:array<string, DesignToken>, radius:array<string, DesignToken>, shadow:array<string, DesignToken>, border:array<string, DesignToken>, motion:array<string, DesignToken>, buttons:array<string, DesignToken>}
 * @phpstan-type PageMeta array{createdAt:string, updatedAt:string, authorId:int|null, postId:int|null, revision:int, source:'builder'|'import', importedFrom?:string}
 * @phpstan-type PageSettings array{htmlAttributes:array<string, JsonValue>, bodyAttributes:array<string, JsonValue>, customCss:string, customJs:string}
 * @phpstan-type PageExportSettings array{enabled:bool, mode:'standalone'|'wordpress'|'template', assetBasePath:string}
 * @phpstan-type BuilderPageModel array{schemaVersion:int, id:string, title:string, slug:string, status:'draft'|'published'|'template', locale:string, rootNodeIds:list<string>, nodes:array<string, BuilderNode>, breakpoints:list<BreakpointDefinition>, designTokens:DesignTokenRegistry, meta:PageMeta, settings:PageSettings, export:PageExportSettings}
 * @phpstan-type HistorySnapshot array{id:string, label:string, source:'bootstrap'|'command'|'manual'|'autosave'|'import', createdAt:string, page:BuilderPageModel}
 * @phpstan-type HistoryState array{current:HistorySnapshot, past:list<HistorySnapshot>, future:list<HistorySnapshot>}
 */
final class PageModelSchema
{
    public const CURRENT_VERSION = 1;

    /**
     * @var list<BreakpointName>
     */
    public const BREAKPOINTS = ['desktop', 'tablet', 'mobile'];

    /**
     * @return list<BreakpointDefinition>
     */
    public static function defaultBreakpoints(): array
    {
        return [
            ['id' => 'desktop', 'label' => 'Desktop', 'width' => 1280, 'icon' => 'desktop'],
            ['id' => 'tablet', 'label' => 'Tablet', 'width' => 834, 'icon' => 'tablet'],
            ['id' => 'mobile', 'label' => 'Mobil', 'width' => 412, 'icon' => 'mobile'],
        ];
    }

    /**
     * @return ResponsiveNodeStyles
     */
    public static function emptyResponsiveStyles(): array
    {
        return [
            'desktop' => [],
            'tablet' => [],
            'mobile' => [],
        ];
    }

    /**
     * @return DesignTokenRegistry
     */
    public static function emptyDesignTokens(): array
    {
        $now = gmdate('c');
        $meta = [
            'createdAt' => $now,
            'updatedAt' => $now,
            'scope' => 'global',
        ];

        return [
            'colors' => [
                'canvas' => [
                    'id' => 'canvas',
                    'label' => 'Canvas',
                    'value' => '#efe9df',
                    'meta' => $meta,
                ],
                'primary' => [
                    'id' => 'primary',
                    'label' => 'Primary Petrol',
                    'value' => '#0f4c5c',
                    'meta' => $meta,
                ],
                'accent' => [
                    'id' => 'accent',
                    'label' => 'Accent Orange',
                    'value' => '#d96914',
                    'meta' => $meta,
                ],
            ],
            'typography' => [],
            'spacing' => [],
            'radius' => [],
            'shadow' => [],
            'border' => [],
            'motion' => [],
            'buttons' => [],
        ];
    }

    /**
     * @param array<string, mixed> $overrides
     * @return BuilderNode
     */
    public static function createNode(string $id, string $type, array $overrides = []): array
    {
        $now = gmdate('c');

        $node = [
            'id' => $id,
            'type' => $type,
            'label' => ucfirst($type),
            'parentId' => null,
            'childIds' => [],
            'props' => [],
            'styles' => self::emptyResponsiveStyles(),
            'bindings' => [],
            'visibility' => [
                'desktop' => true,
                'tablet' => true,
                'mobile' => true,
            ],
            'animation' => [],
            'meta' => [
                'createdAt' => $now,
                'updatedAt' => $now,
                'locked' => false,
                'hidden' => false,
            ],
        ];

        return array_replace_recursive($node, $overrides);
    }

    /**
     * @param array<string, mixed> $overrides
     * @return BuilderPageModel
     */
    public static function createPage(array $overrides = []): array
    {
        $now = gmdate('c');
        $rootId = 'node_root_section';

        $page = [
            'schemaVersion' => self::CURRENT_VERSION,
            'id' => 'page_home',
            'title' => 'Unbenannte Seite',
            'slug' => 'unbenannte-seite',
            'status' => 'draft',
            'locale' => 'de_DE',
            'rootNodeIds' => [$rootId],
            'nodes' => [
                $rootId => self::createNode($rootId, 'section', [
                    'label' => 'Hero Section',
                    'props' => [
                        'tagName' => 'section',
                        'variant' => 'default',
                    ],
                    'export' => [
                        'mode' => 'semantic',
                        'tagName' => 'section',
                        'classes' => ['pm-section'],
                    ],
                    'meta' => [
                        'customName' => 'Startbereich',
                    ],
                ]),
            ],
            'breakpoints' => self::defaultBreakpoints(),
            'designTokens' => self::emptyDesignTokens(),
            'meta' => [
                'createdAt' => $now,
                'updatedAt' => $now,
                'authorId' => null,
                'postId' => null,
                'revision' => 1,
                'source' => 'builder',
            ],
            'settings' => [
                'htmlAttributes' => [],
                'bodyAttributes' => [],
                'customCss' => '',
                'customJs' => '',
            ],
            'export' => [
                'enabled' => true,
                'mode' => 'wordpress',
                'assetBasePath' => 'assets/',
            ],
        ];

        return array_replace_recursive($page, $overrides);
    }

    /**
     * @return HistorySnapshot
     */
    public static function createHistorySnapshot(array $page, string $label = 'Initialzustand', string $source = 'bootstrap'): array
    {
        return [
            'id' => 'snapshot_' . ($page['meta']['revision'] ?? 1),
            'label' => $label,
            'source' => $source,
            'createdAt' => gmdate('c'),
            'page' => $page,
        ];
    }

    /**
     * @return HistoryState
     */
    public static function createHistoryState(array $page): array
    {
        return [
            'current' => self::createHistorySnapshot($page),
            'past' => [],
            'future' => [],
        ];
    }
}