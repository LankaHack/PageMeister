import type { JSX, ReactNode } from 'react';

import {
    IconBlocks,
    IconButton,
    IconContainer,
    IconHeading,
    IconImage,
    IconImport,
    IconSection,
    IconText,
} from '@components/icons/Icons';
import {
    createEmptyResponsiveStyles,
    type BreakpointName,
    type BuilderNode,
    type ExportMapping,
    type JsonValue,
    type ResponsiveNodeStyles,
} from '@editor/types/pageModel';
import { resolveResponsiveStringValue } from '@editor/responsive/responsiveEngine';

export const SUPPORTED_WIDGET_CONTROL_TYPES = [
    'text',
    'textarea',
    'select',
    'segmented',
    'toggle',
    'image',
    'url',
    'color',
    'number',
] as const;

export const SUPPORTED_WIDGET_CONTROL_GROUPS = ['content', 'layout', 'style', 'advanced'] as const;

export type WidgetCategory = string;

export type WidgetControlType = typeof SUPPORTED_WIDGET_CONTROL_TYPES[number];

export type WidgetControlGroup = typeof SUPPORTED_WIDGET_CONTROL_GROUPS[number];

export type WidgetCategoryDefinition = {
    id: WidgetCategory;
    label: string;
};

export type WidgetControlOption = {
    label: string;
    value: string;
    icon?: string;
    hint?: string;
};

export type WidgetControlDefinition = {
    key: string;
    label: string;
    type: WidgetControlType;
    group: WidgetControlGroup;
    mode?: 'prop' | 'style';
    description?: string;
    placeholder?: string;
    options?: WidgetControlOption[];
    unit?: string;
    min?: number;
    max?: number;
    step?: number;
    columns?: 1 | 2;
};

export type WidgetEditorRenderContext = {
    node: BuilderNode;
    viewport: BreakpointName;
    isSelected: boolean;
    children: ReactNode;
};

export type WidgetFrontendRenderContext = {
    node: BuilderNode;
    childrenHtml: string;
};

export type FrontendRenderResult = {
    tagName: string;
    attributes: Record<string, string>;
    html: string;
};

export type WidgetDefinition = {
    type: string;
    title: string;
    category: WidgetCategory;
    categoryLabel?: string;
    icon?: typeof IconSection;
    description: string;
    defaultProps: Record<string, JsonValue>;
    defaultStyles?: Partial<ResponsiveNodeStyles>;
    defaultExport?: ExportMapping;
    allowedChildren?: string[];
    keywords?: string[];
    controls: WidgetControlDefinition[];
    renderEditor: (context: WidgetEditorRenderContext) => JSX.Element;
    renderFrontend: (context: WidgetFrontendRenderContext) => FrontendRenderResult;
};

const BASE_WIDGETS: WidgetDefinition[] = [
    {
        type: 'section',
        title: 'Section',
        category: 'layout',
        categoryLabel: 'Layout',
        icon: IconSection,
        description: 'Voller horizontaler Inhaltsbereich mit eigenem Abschnittsrahmen.',
        defaultProps: {
            tagName: 'section',
            variant: 'default',
            name: 'Section',
        },
        defaultStyles: {
            desktop: {
                minHeight: '240px',
                padding: '48px 32px',
            },
        },
        defaultExport: {
            mode: 'semantic',
            tagName: 'section',
            classes: ['pm-section'],
        },
        allowedChildren: ['section', 'container', 'heading', 'text', 'image', 'button'],
        controls: [
            { key: 'name', label: 'Name', type: 'text', group: 'content', placeholder: 'Hero Section' },
            {
                key: 'tagName',
                label: 'HTML-Tag',
                type: 'select',
                group: 'advanced',
                options: [
                    { label: 'section', value: 'section' },
                    { label: 'header', value: 'header' },
                    { label: 'main', value: 'main' },
                    { label: 'footer', value: 'footer' },
                ],
            },
            {
                key: 'variant',
                label: 'Variante',
                type: 'select',
                group: 'style',
                options: [
                    { label: 'Default', value: 'default' },
                    { label: 'Accent', value: 'accent' },
                    { label: 'Muted', value: 'muted' },
                ],
            },
        ],
        renderEditor: ({ node, children, isSelected }) => (
            <div className={widgetClassName('section', isSelected, node)}>
                <div className="pm-widget__label">Section</div>
                <div className="pm-widget__body pm-widget__body--stack">{children}</div>
            </div>
        ),
        renderFrontend: ({ node, childrenHtml }) => ({
            tagName: readStringProp(node, 'tagName', 'section'),
            attributes: {
                class: `pm-section pm-section--${readStringProp(node, 'variant', 'default')}`,
            },
            html: childrenHtml,
        }),
    },
    {
        type: 'container',
        title: 'Container',
        category: 'layout',
        categoryLabel: 'Layout',
        icon: IconContainer,
        description: 'Generischer Wrapper fuer Layout, Gruppierung und Ausrichtung.',
        defaultProps: {
            tagName: 'div',
            direction: 'column',
            justify: 'start',
            align: 'stretch',
            gap: '16px',
            padding: '24px',
            background: '',
            radius: '0px',
        },
        defaultStyles: {
            desktop: {
                padding: '24px',
            },
        },
        defaultExport: {
            mode: 'semantic',
            tagName: 'div',
            classes: ['pm-container'],
        },
        allowedChildren: ['container', 'heading', 'text', 'image', 'button'],
        controls: [
            {
                key: 'direction',
                label: 'Richtung',
                type: 'segmented',
                group: 'layout',
                mode: 'style',
                options: [
                    { label: 'Vertikal', value: 'column' },
                    { label: 'Horizontal', value: 'row' },
                ],
            },
            {
                key: 'justify',
                label: 'Verteilung',
                type: 'select',
                group: 'layout',
                mode: 'style',
                options: [
                    { label: 'Start', value: 'start' },
                    { label: 'Zentriert', value: 'center' },
                    { label: 'Space Between', value: 'space-between' },
                    { label: 'Space Around', value: 'space-around' },
                ],
            },
            {
                key: 'align',
                label: 'Ausrichtung',
                type: 'select',
                group: 'layout',
                mode: 'style',
                options: [
                    { label: 'Stretch', value: 'stretch' },
                    { label: 'Start', value: 'start' },
                    { label: 'Center', value: 'center' },
                    { label: 'End', value: 'end' },
                ],
            },
            { key: 'gap', label: 'Gap', type: 'text', group: 'layout', mode: 'style', placeholder: '16px' },
            { key: 'padding', label: 'Padding', type: 'text', group: 'layout', mode: 'style', placeholder: '24px' },
            { key: 'background', label: 'Hintergrund', type: 'color', group: 'style', mode: 'style', placeholder: 'transparent' },
            { key: 'radius', label: 'Radius', type: 'text', group: 'style', mode: 'style', placeholder: '0px' },
        ],
        renderEditor: ({ node, children, isSelected, viewport }) => (
            <div className={widgetClassName('container', isSelected, node)} style={containerPreviewStyle(node, viewport)}>
                <div className="pm-widget__label">Container</div>
                <div className="pm-widget__body pm-widget__body--stack">{children}</div>
            </div>
        ),
        renderFrontend: ({ node, childrenHtml }) => ({
            tagName: readStringProp(node, 'tagName', 'div'),
            attributes: {
                class: 'pm-container',
            },
            html: childrenHtml,
        }),
    },
    {
        type: 'heading',
        title: 'Heading',
        category: 'content',
        categoryLabel: 'Inhalt',
        icon: IconHeading,
        description: 'Ueberschrift mit freier Level-Wahl und optionalem Eyebrow.',
        defaultProps: {
            level: 'h2',
            text: 'Neue Ueberschrift',
            eyebrow: '',
            align: 'left',
            color: '',
        },
        defaultExport: {
            mode: 'semantic',
            tagName: 'h2',
            classes: ['pm-heading'],
        },
        controls: [
            { key: 'text', label: 'Text', type: 'text', group: 'content', placeholder: 'Neue Ueberschrift' },
            { key: 'eyebrow', label: 'Eyebrow', type: 'text', group: 'content', placeholder: 'Optionaler Vorlauf' },
            {
                key: 'level',
                label: 'Level',
                type: 'segmented',
                group: 'content',
                options: [
                    { label: 'H1', value: 'h1' },
                    { label: 'H2', value: 'h2' },
                    { label: 'H3', value: 'h3' },
                    { label: 'H4', value: 'h4' },
                    { label: 'H5', value: 'h5' },
                    { label: 'H6', value: 'h6' },
                ],
            },
            {
                key: 'align',
                label: 'Ausrichtung',
                type: 'segmented',
                group: 'layout',
                mode: 'style',
                options: [
                    { label: 'Links', value: 'left' },
                    { label: 'Mitte', value: 'center' },
                    { label: 'Rechts', value: 'right' },
                ],
            },
            { key: 'color', label: 'Textfarbe', type: 'color', group: 'style', mode: 'style', placeholder: 'inherit' },
        ],
        renderEditor: ({ node, isSelected, viewport }) => (
            <div className={widgetClassName('heading', isSelected, node)} style={headingPreviewStyle(node, viewport)}>
                {readStringProp(node, 'eyebrow') !== '' && (
                    <span className="pm-widget-heading__eyebrow">{readStringProp(node, 'eyebrow')}</span>
                )}
                <strong className="pm-widget-heading__text">{readStringProp(node, 'text', 'Neue Ueberschrift')}</strong>
            </div>
        ),
        renderFrontend: ({ node }) => ({
            tagName: readHeadingTag(node),
            attributes: {
                class: 'pm-heading',
            },
            html: buildHeadingHtml(node),
        }),
    },
    {
        type: 'text',
        title: 'Text',
        category: 'content',
        categoryLabel: 'Inhalt',
        icon: IconText,
        description: 'Fliessender Text fuer Beschreibungen, Lead-Abschnitte und Copy.',
        defaultProps: {
            text: 'Beschreibe hier den Inhalt dieses Bereichs in zwei bis drei sauberen Saetzen.',
            align: 'left',
            size: 'md',
            color: '',
        },
        defaultExport: {
            mode: 'semantic',
            tagName: 'p',
            classes: ['pm-text'],
        },
        controls: [
            { key: 'text', label: 'Text', type: 'textarea', group: 'content', placeholder: 'Textinhalt' },
            {
                key: 'align',
                label: 'Ausrichtung',
                type: 'segmented',
                group: 'layout',
                mode: 'style',
                options: [
                    { label: 'Links', value: 'left' },
                    { label: 'Mitte', value: 'center' },
                    { label: 'Rechts', value: 'right' },
                ],
            },
            {
                key: 'size',
                label: 'Groesse',
                type: 'segmented',
                group: 'style',
                mode: 'style',
                options: [
                    { label: 'S', value: 'sm', hint: 'Klein' },
                    { label: 'M', value: 'md', hint: 'Standard' },
                    { label: 'L', value: 'lg', hint: 'Lead' },
                ],
            },
            { key: 'color', label: 'Textfarbe', type: 'color', group: 'style', mode: 'style', placeholder: 'inherit' },
        ],
        renderEditor: ({ node, isSelected, viewport }) => (
            <div className={widgetClassName('text', isSelected, node)} style={textPreviewStyle(node, viewport)}>
                <p className="pm-widget-text__content">{readStringProp(node, 'text', '')}</p>
            </div>
        ),
        renderFrontend: ({ node }) => ({
            tagName: 'p',
            attributes: {
                class: 'pm-text',
            },
            html: escapeHtml(readStringProp(node, 'text', '')),
        }),
    },
    {
        type: 'image',
        title: 'Bild',
        category: 'content',
        categoryLabel: 'Inhalt',
        icon: IconImage,
        description: 'Bild-Widget mit Quelle, Alt-Text und optionaler Caption.',
        defaultProps: {
            src: '',
            alt: 'Bildbeschreibung',
            caption: '',
        },
        defaultExport: {
            mode: 'semantic',
            tagName: 'figure',
            classes: ['pm-image'],
        },
        controls: [
            { key: 'src', label: 'Bildquelle', type: 'image', group: 'content', placeholder: 'https://…' },
            { key: 'alt', label: 'Alt-Text', type: 'text', group: 'content', placeholder: 'Beschreibender Alt-Text' },
            { key: 'caption', label: 'Caption', type: 'text', group: 'content', placeholder: 'Optional' },
        ],
        renderEditor: ({ node, isSelected }) => (
            <div className={widgetClassName('image', isSelected, node)}>
                {readStringProp(node, 'src') !== '' ? (
                    <img className="pm-widget-image__media" src={readStringProp(node, 'src')} alt={readStringProp(node, 'alt', '')} />
                ) : (
                    <div className="pm-widget-image__placeholder">Bildplatzhalter</div>
                )}
                {readStringProp(node, 'caption') !== '' && (
                    <span className="pm-widget-image__caption">{readStringProp(node, 'caption')}</span>
                )}
            </div>
        ),
        renderFrontend: ({ node }) => ({
            tagName: 'figure',
            attributes: {
                class: 'pm-image',
            },
            html: buildImageHtml(node),
        }),
    },
    {
        type: 'button',
        title: 'Button',
        category: 'content',
        categoryLabel: 'Inhalt',
        icon: IconButton,
        description: 'Handlungsstarker CTA mit Label, Ziel und Variantenstil.',
        defaultProps: {
            text: 'Jetzt starten',
            href: '#',
            variant: 'primary',
            size: 'md',
            fullWidth: 'false',
            target: '_self',
        },
        defaultExport: {
            mode: 'semantic',
            tagName: 'a',
            classes: ['pm-button'],
        },
        controls: [
            { key: 'text', label: 'Label', type: 'text', group: 'content', placeholder: 'Jetzt starten' },
            { key: 'href', label: 'Link', type: 'url', group: 'content', placeholder: 'https://example.com' },
            {
                key: 'variant',
                label: 'Variante',
                type: 'segmented',
                group: 'style',
                mode: 'style',
                options: [
                    { label: 'Primary', value: 'primary' },
                    { label: 'Soft', value: 'soft' },
                    { label: 'Ghost', value: 'ghost' },
                ],
            },
            {
                key: 'size',
                label: 'Groesse',
                type: 'segmented',
                group: 'layout',
                mode: 'style',
                options: [
                    { label: 'S', value: 'sm' },
                    { label: 'M', value: 'md' },
                    { label: 'L', value: 'lg' },
                ],
            },
            {
                key: 'fullWidth',
                label: 'Volle Breite',
                type: 'segmented',
                group: 'layout',
                mode: 'style',
                options: [
                    { label: 'Auto', value: 'false' },
                    { label: '100%', value: 'true' },
                ],
            },
            {
                key: 'target',
                label: 'Ziel',
                type: 'select',
                group: 'advanced',
                options: [
                    { label: 'Gleiches Fenster', value: '_self' },
                    { label: 'Neuer Tab', value: '_blank' },
                ],
            },
        ],
        renderEditor: ({ node, isSelected, viewport }) => (
            <div className={widgetClassName('button', isSelected, node)} style={buttonPreviewStyle(node, viewport)}>
                <span className="pm-widget-button__chip">Button</span>
                <button type="button" className="pm-btn pm-btn--primary pm-widget-button__preview">
                    {readStringProp(node, 'text', 'Jetzt starten')}
                </button>
            </div>
        ),
        renderFrontend: ({ node }) => ({
            tagName: 'a',
            attributes: {
                class: 'pm-button',
                href: readStringProp(node, 'href', '#'),
                target: readStringProp(node, 'target', '_self'),
                ...(readStringProp(node, 'target', '_self') === '_blank' ? { rel: 'noopener noreferrer' } : {}),
            },
            html: escapeHtml(readStringProp(node, 'text', 'Jetzt starten')),
        }),
    },
    {
        type: 'html',
        title: 'Custom HTML',
        category: 'content',
        categoryLabel: 'Inhalt',
        icon: IconImport,
        description: 'Fallback fuer importierte oder manuell uebernommene HTML-Strukturen.',
        defaultProps: {
            html: '<div>Custom HTML</div>',
            label: 'Custom HTML',
        },
        defaultExport: {
            mode: 'raw',
            tagName: 'div',
            classes: ['pm-html'],
        },
        controls: [
            { key: 'label', label: 'Label', type: 'text', group: 'content', placeholder: 'Custom HTML' },
            { key: 'html', label: 'Markup', type: 'textarea', group: 'content', placeholder: '<div>…</div>' },
        ],
        renderEditor: ({ node, isSelected }) => (
            <div className={widgetClassName('html', isSelected, node)}>
                <div className="pm-widget__label">Custom HTML</div>
                <pre
                    className="pm-widget-html__preview"
                    style={{
                        margin: 0,
                        whiteSpace: 'pre-wrap',
                        fontSize: 'var(--pm-font-size-xs)',
                        lineHeight: 1.5,
                        color: 'var(--pm-color-text-muted)',
                    }}
                >
                    {readStringProp(node, 'html', '')}
                </pre>
            </div>
        ),
        renderFrontend: ({ node }) => ({
            tagName: 'div',
            attributes: {
                class: 'pm-html',
            },
            html: readStringProp(node, 'html', ''),
        }),
    },
];

const DEFAULT_CATEGORY_ORDER = ['layout', 'content'];

const WIDGET_MAP = new Map<string, WidgetDefinition>();
const WIDGET_ORDER: string[] = [];

registerWidgets(BASE_WIDGETS);

export function defineWidget(definition: WidgetDefinition): WidgetDefinition {
    return normalizeWidgetDefinition(definition);
}

export function registerWidget(definition: WidgetDefinition): WidgetDefinition {
    const normalized = normalizeWidgetDefinition(definition);

    if (WIDGET_MAP.has(normalized.type)) {
        throw new Error(`Widget type "${normalized.type}" is already registered.`);
    }

    WIDGET_MAP.set(normalized.type, normalized);
    WIDGET_ORDER.push(normalized.type);

    return normalized;
}

export function registerWidgets(definitions: WidgetDefinition[]): WidgetDefinition[] {
    return definitions.map((definition) => registerWidget(definition));
}

export function getWidgetDefinition(type: string): WidgetDefinition | null {
    return WIDGET_MAP.get(type) ?? null;
}

export function getWidgetDefinitions(): WidgetDefinition[] {
    return WIDGET_ORDER
        .map((type) => WIDGET_MAP.get(type) ?? null)
        .filter((widget): widget is WidgetDefinition => widget !== null);
}

export function getWidgetsByCategory(category: WidgetCategory): WidgetDefinition[] {
    return getWidgetDefinitions().filter((widget) => widget.category === category);
}

export function getWidgetCategories(): WidgetCategoryDefinition[] {
    const labels = new Map<WidgetCategory, string>();

    getWidgetDefinitions().forEach((widget) => {
        if (!labels.has(widget.category)) {
            labels.set(widget.category, widget.categoryLabel?.trim() || formatCategoryLabel(widget.category));
        }
    });

    return Array.from(labels.entries())
        .map(([id, label]) => ({ id, label }))
        .sort((left, right) => {
            const leftOrder = DEFAULT_CATEGORY_ORDER.indexOf(left.id);
            const rightOrder = DEFAULT_CATEGORY_ORDER.indexOf(right.id);
            const normalizedLeftOrder = leftOrder === -1 ? Number.MAX_SAFE_INTEGER : leftOrder;
            const normalizedRightOrder = rightOrder === -1 ? Number.MAX_SAFE_INTEGER : rightOrder;

            if (normalizedLeftOrder !== normalizedRightOrder) {
                return normalizedLeftOrder - normalizedRightOrder;
            }

            return left.label.localeCompare(right.label);
        });
}

export function createWidgetNode(type: string, id: string, parentId: string | null = null): BuilderNode {
    const definition = getWidgetDefinition(type);
    const now = new Date().toISOString();

    if (!definition) {
        throw new Error(`Unknown widget type: ${type}`);
    }

    const styles = applyDefaultStyles(definition.defaultStyles);

    definition.controls.forEach((control) => {
        if (control.mode !== 'style' || styles.desktop[control.key] !== undefined) {
            return;
        }

        const defaultValue = definition.defaultProps[control.key];

        if (typeof defaultValue === 'string' || typeof defaultValue === 'number' || typeof defaultValue === 'boolean') {
            styles.desktop[control.key] = defaultValue;
        }
    });

    return {
        id,
        type: definition.type,
        label: definition.title,
        parentId,
        childIds: [],
        props: cloneJsonRecord(definition.defaultProps),
        styles,
        bindings: {},
        visibility: {
            desktop: true,
            tablet: true,
            mobile: true,
        },
        animation: {},
        export: definition.defaultExport ? cloneJsonRecord(definition.defaultExport) as ExportMapping : undefined,
        meta: {
            createdAt: now,
            updatedAt: now,
            customName: definition.title,
            locked: false,
            hidden: false,
        },
    };
}

function applyDefaultStyles(defaultStyles: WidgetDefinition['defaultStyles']): ResponsiveNodeStyles {
    const styles = createEmptyResponsiveStyles();

    if (!defaultStyles) {
        return styles;
    }

    return {
        desktop: {
            ...styles.desktop,
            ...cloneJsonRecord(defaultStyles.desktop ?? {}),
        },
        tablet: {
            ...styles.tablet,
            ...cloneJsonRecord(defaultStyles.tablet ?? {}),
        },
        mobile: {
            ...styles.mobile,
            ...cloneJsonRecord(defaultStyles.mobile ?? {}),
        },
    };
}

function normalizeWidgetDefinition(definition: WidgetDefinition): WidgetDefinition {
    if (definition.type.trim() === '') {
        throw new Error('Widget definitions require a non-empty type.');
    }

    if (definition.title.trim() === '') {
        throw new Error(`Widget "${definition.type}" requires a non-empty title.`);
    }

    if (definition.category.trim() === '') {
        throw new Error(`Widget "${definition.type}" requires a non-empty category.`);
    }

    if (definition.description.trim() === '') {
        throw new Error(`Widget "${definition.type}" requires a description.`);
    }

    if (typeof definition.renderEditor !== 'function' || typeof definition.renderFrontend !== 'function') {
        throw new Error(`Widget "${definition.type}" requires editor and frontend renderers.`);
    }

    const duplicateControlKeys = new Set<string>();
    const seenControlKeys = new Set<string>();

    definition.controls.forEach((control) => {
        if (seenControlKeys.has(control.key)) {
            duplicateControlKeys.add(control.key);
        }

        seenControlKeys.add(control.key);
    });

    if (duplicateControlKeys.size > 0) {
        throw new Error(`Widget "${definition.type}" has duplicate control keys: ${Array.from(duplicateControlKeys).join(', ')}.`);
    }

    return {
        ...definition,
        type: definition.type.trim(),
        title: definition.title.trim(),
        category: definition.category.trim(),
        categoryLabel: definition.categoryLabel?.trim(),
        icon: definition.icon ?? IconBlocks,
        description: definition.description.trim(),
        keywords: definition.keywords?.map((keyword) => keyword.trim()).filter((keyword) => keyword !== ''),
        defaultProps: cloneJsonRecord(definition.defaultProps),
        defaultStyles: definition.defaultStyles ? cloneJsonRecord(definition.defaultStyles) as Partial<ResponsiveNodeStyles> : undefined,
        defaultExport: definition.defaultExport ? cloneJsonRecord(definition.defaultExport) as ExportMapping : undefined,
        controls: definition.controls.map((control) => ({
            ...control,
            key: control.key.trim(),
            label: control.label.trim(),
        })),
    };
}

function cloneJsonRecord<T>(value: T): T {
    return JSON.parse(JSON.stringify(value)) as T;
}

function formatCategoryLabel(category: string): string {
    if (category === '') {
        return 'Widgets';
    }

    return category
        .split(/[-_\s]+/)
        .filter(Boolean)
        .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
        .join(' ');
}

function readStringProp(node: BuilderNode, key: string, fallback = ''): string {
    const value = node.props[key];

    return typeof value === 'string' ? value : fallback;
}

function readHeadingTag(node: BuilderNode): string {
    const level = readStringProp(node, 'level', 'h2');

    return /^h[1-6]$/.test(level) ? level : 'h2';
}

function widgetClassName(type: string, isSelected: boolean, node: BuilderNode): string {
    const states = [
        'pm-widget',
        `pm-widget--${type}`,
        isSelected ? 'is-selected' : '',
        node.meta.hidden ? 'is-hidden' : '',
    ].filter(Boolean);

    return states.join(' ');
}

function headingPreviewStyle(node: BuilderNode, viewport: BreakpointName): Record<string, string> {
    const style: Record<string, string> = {};
    const align = resolveResponsiveStringValue(node.styles, viewport, 'align').stringValue || readStringProp(node, 'align');
    const color = resolveResponsiveStringValue(node.styles, viewport, 'color').stringValue || readStringProp(node, 'color');

    if (align !== '') {
        style.textAlign = align;
    }

    if (color !== '') {
        style.color = color;
    }

    return style;
}

function textPreviewStyle(node: BuilderNode, viewport: BreakpointName): Record<string, string> {
    const style: Record<string, string> = {};
    const align = resolveResponsiveStringValue(node.styles, viewport, 'align').stringValue || readStringProp(node, 'align');
    const color = resolveResponsiveStringValue(node.styles, viewport, 'color').stringValue || readStringProp(node, 'color');
    const size = resolveResponsiveStringValue(node.styles, viewport, 'size').stringValue || readStringProp(node, 'size');

    if (align !== '') {
        style.textAlign = align;
    }

    if (color !== '') {
        style.color = color;
    }

    if (size === 'sm') {
        style.fontSize = '0.95rem';
    }

    if (size === 'lg') {
        style.fontSize = '1.2rem';
    }

    return style;
}

function containerPreviewStyle(node: BuilderNode, viewport: BreakpointName): Record<string, string> {
    const style: Record<string, string> = {};
    const background = resolveResponsiveStringValue(node.styles, viewport, 'background').stringValue || readStringProp(node, 'background');
    const radius = resolveResponsiveStringValue(node.styles, viewport, 'radius').stringValue || readStringProp(node, 'radius');
    const padding = resolveResponsiveStringValue(node.styles, viewport, 'padding').stringValue || readStringProp(node, 'padding');
    const gap = resolveResponsiveStringValue(node.styles, viewport, 'gap').stringValue || readStringProp(node, 'gap');
    const direction = resolveResponsiveStringValue(node.styles, viewport, 'direction').stringValue || readStringProp(node, 'direction', 'column');
    const justify = resolveResponsiveStringValue(node.styles, viewport, 'justify').stringValue || readStringProp(node, 'justify', 'start');
    const align = resolveResponsiveStringValue(node.styles, viewport, 'align').stringValue || readStringProp(node, 'align', 'stretch');

    if (background !== '') {
        style.background = background;
    }

    if (radius !== '') {
        style.borderRadius = radius;
    }

    if (padding !== '') {
        style.padding = padding;
    }

    if (gap !== '') {
        style.gap = gap;
    }

    style.display = 'flex';
    style.flexDirection = direction === 'row' ? 'row' : 'column';
    style.justifyContent = mapJustifyValue(justify);
    style.alignItems = mapAlignValue(align);

    return style;
}

function buttonPreviewStyle(node: BuilderNode, viewport: BreakpointName): Record<string, string> {
    const style: Record<string, string> = {};
    const size = resolveResponsiveStringValue(node.styles, viewport, 'size').stringValue || readStringProp(node, 'size', 'md');
    const fullWidth = resolveResponsiveStringValue(node.styles, viewport, 'fullWidth').stringValue || readStringProp(node, 'fullWidth', 'false');

    if (size === 'sm') {
        style.padding = '0.55rem 0.9rem';
        style.fontSize = '0.875rem';
    } else if (size === 'lg') {
        style.padding = '0.9rem 1.4rem';
        style.fontSize = '1rem';
    } else {
        style.padding = '0.72rem 1.1rem';
        style.fontSize = '0.95rem';
    }

    if (fullWidth === 'true') {
        style.width = '100%';
    }

    return style;
}

function mapJustifyValue(value: string): string {
    switch (value) {
        case 'center':
            return 'center';
        case 'space-between':
            return 'space-between';
        case 'space-around':
            return 'space-around';
        default:
            return 'flex-start';
    }
}

function mapAlignValue(value: string): string {
    switch (value) {
        case 'start':
            return 'flex-start';
        case 'center':
            return 'center';
        case 'end':
            return 'flex-end';
        default:
            return 'stretch';
    }
}

function buildImageHtml(node: BuilderNode): string {
    const src = readStringProp(node, 'src');
    const alt = escapeHtml(readStringProp(node, 'alt', ''));
    const caption = readStringProp(node, 'caption');

    if (src === '') {
        return '<div class="pm-image__placeholder">Bildplatzhalter</div>';
    }

    const media = `<img src="${escapeAttribute(src)}" alt="${alt}" loading="lazy" />`;

    if (caption === '') {
        return media;
    }

    return `${media}<figcaption>${escapeHtml(caption)}</figcaption>`;
}

function buildHeadingHtml(node: BuilderNode): string {
    const eyebrow = readStringProp(node, 'eyebrow');
    const text = escapeHtml(readStringProp(node, 'text', 'Neue Ueberschrift'));

    if (eyebrow === '') {
        return `<span class="pm-heading__text">${text}</span>`;
    }

    return [
        `<span class="pm-heading__eyebrow">${escapeHtml(eyebrow)}</span>`,
        `<span class="pm-heading__text">${text}</span>`,
    ].join('');
}

function escapeAttribute(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}