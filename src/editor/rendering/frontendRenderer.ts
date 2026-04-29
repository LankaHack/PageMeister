import {
    getButtonTokenValue,
    getTypographyTokenValue,
    isTokenReference,
    tokenCssVariableName,
    tokensToCssVariables,
} from '@editor/design-system/designTokens';
import type {
    BreakpointDefinition,
    BreakpointName,
    BuilderNode,
    BuilderPageModel,
    ExportAssetHint,
    JsonValue,
    NodeStyleMap,
    StyleValue,
    TokenReference,
} from '@editor/types/pageModel';
import { getWidgetDefinition } from '@editor/widgets/widgetRegistry';

export type RenderedFrontendPage = {
    html: string;
    css: string;
    documentHtml: string;
    assetHints: ExportAssetHint[];
    usedWidgets: string[];
    warnings: string[];
};

export type FrontendRenderOptions = {
    includeCssTag?: boolean;
    title?: string;
};

export function renderFrontendPage(
    page: BuilderPageModel,
    options: FrontendRenderOptions = {}
): RenderedFrontendPage {
    const warnings: string[] = [];
    const usedWidgets = new Set<string>();
    const assetHints = new Map<string, ExportAssetHint>();

    const html = page.rootNodeIds
        .map((rootNodeId) => renderNode(rootNodeId, page, warnings, usedWidgets, assetHints))
        .filter(Boolean)
        .join('');

    const css = buildFrontendCss(page);
    const documentHtml = renderDocumentHtml(page, html, css, options);

    return {
        html,
        css,
        documentHtml,
        assetHints: Array.from(assetHints.values()),
        usedWidgets: Array.from(usedWidgets.values()),
        warnings,
    };
}

function renderNode(
    nodeId: string,
    page: BuilderPageModel,
    warnings: string[],
    usedWidgets: Set<string>,
    assetHints: Map<string, ExportAssetHint>
): string {
    const node = page.nodes[nodeId];

    if (! node) {
        warnings.push(`Node "${nodeId}" fehlt im Seitenmodell.`);

        return '';
    }

    if (! node.visibility.desktop && ! node.visibility.tablet && ! node.visibility.mobile) {
        return '';
    }

    const definition = getWidgetDefinition(node.type);
    const childrenHtml = node.childIds
        .map((childId) => renderNode(childId, page, warnings, usedWidgets, assetHints))
        .filter(Boolean)
        .join('');

    if (! definition) {
        warnings.push(`Widget "${node.type}" ist nicht registriert.`);

        return childrenHtml;
    }

    usedWidgets.add(node.type);
    (node.export?.assetHints ?? []).forEach((hint) => {
        assetHints.set(`${hint.kind}:${hint.handle}`, hint);
    });

    const fragment = definition.renderFrontend({
        node,
        childrenHtml,
    });
    const tagName = sanitizeTagName(node.export?.tagName ?? fragment.tagName);
    const attributes = mergeAttributes(node, fragment.attributes);

    mergeExportAttributes(attributes, node.export?.attributes);

    return createElement(tagName, attributes, fragment.html);
}

function mergeAttributes(node: BuilderNode, attributes: Record<string, string>): Record<string, string> {
    const nextAttributes = normalizeAttributes(attributes);
    const classNames = new Set(splitClasses(nextAttributes.class));

    classNames.add(`pm-node-${slugify(node.id)}`);

    nextAttributes.class = Array.from(classNames).join(' ').trim();

    return nextAttributes;
}

function mergeExportAttributes(
    attributes: Record<string, string>,
    exportAttributes: Record<string, JsonValue> | undefined
): void {
    if (! exportAttributes) {
        return;
    }

    Object.entries(exportAttributes).forEach(([key, value]) => {
        if (value === null || value === undefined) {
            return;
        }

        if (key === 'class') {
            const existing = splitClasses(attributes.class);
            const appended = splitClasses(String(value));

            attributes.class = Array.from(new Set([...existing, ...appended])).join(' ').trim();

            return;
        }

        attributes[key] = String(value);
    });
}

function normalizeAttributes(attributes: Record<string, string>): Record<string, string> {
    return Object.entries(attributes).reduce<Record<string, string>>((acc, [key, value]) => {
        if (value === '') {
            return acc;
        }

        acc[key] = value;

        return acc;
    }, {});
}

function buildFrontendCss(page: BuilderPageModel): string {
    const rules: string[] = [];
    const tokenVariables = tokensToCssVariables(page.designTokens);

    if (Object.keys(tokenVariables).length > 0) {
        rules.push(createRule(':root', tokenVariables));
    }

    rules.push(BASE_FRONTEND_CSS);

    Object.values(page.nodes).forEach((node) => {
        const className = `.pm-node-${slugify(node.id)}`;
        const desktopDeclarations = buildNodeDeclarations(node, node.styles.desktop, page);

        if (Object.keys(desktopDeclarations).length > 0) {
            rules.push(createRule(className, desktopDeclarations));
        }

        appendVisibilityRule(rules, className, node, 'desktop');
        appendResponsiveRule(rules, className, node, 'tablet', page);
        appendResponsiveRule(rules, className, node, 'mobile', page);
    });

    if (page.settings.customCss.trim() !== '') {
        rules.push(page.settings.customCss.trim());
    }

    return rules.filter(Boolean).join('\n\n');
}

function appendResponsiveRule(
    rules: string[],
    className: string,
    node: BuilderNode,
    breakpoint: Extract<BreakpointName, 'tablet' | 'mobile'>,
    page: BuilderPageModel
): void {
    const declarations = buildNodeDeclarations(node, node.styles[breakpoint], page);
    const visibilityDeclarations = buildVisibilityDeclarations(node, breakpoint);
    const mediaWidth = getBreakpointWidth(page.breakpoints, breakpoint);
    const merged = {
        ...declarations,
        ...visibilityDeclarations,
    };

    if (! mediaWidth || Object.keys(merged).length === 0) {
        return;
    }

    rules.push(`@media (max-width: ${mediaWidth}px) {\n${indent(createRule(className, merged))}\n}`);
}

function appendVisibilityRule(
    rules: string[],
    className: string,
    node: BuilderNode,
    breakpoint: 'desktop'
): void {
    const declarations = buildVisibilityDeclarations(node, breakpoint);

    if (Object.keys(declarations).length === 0) {
        return;
    }

    rules.push(createRule(className, declarations));
}

function buildVisibilityDeclarations(
    node: BuilderNode,
    breakpoint: BreakpointName
): Record<string, string> {
    if (breakpoint === 'desktop') {
        return node.visibility.desktop === false ? { display: 'none' } : {};
    }

    const previousBreakpoint = breakpoint === 'tablet' ? 'desktop' : 'tablet';
    const previousVisible = node.visibility[previousBreakpoint];
    const currentVisible = node.visibility[breakpoint];

    if (currentVisible === previousVisible) {
        return {};
    }

    return currentVisible === false
        ? { display: 'none' }
        : { display: defaultDisplayForNode(node.type) };
}

function buildNodeDeclarations(
    node: BuilderNode,
    styles: NodeStyleMap,
    page: BuilderPageModel
): Record<string, string> {
    const declarations: Record<string, string> = {};

    Object.entries(styles).forEach(([key, value]) => {
        Object.assign(declarations, mapStyleKeyToDeclarations(node, key, value, page));
    });

    if (node.type === 'button' && declarations.display === undefined) {
        declarations.display = 'inline-flex';
        declarations.alignItems = 'center';
        declarations.justifyContent = 'center';
        declarations.textDecoration = 'none';
    }

    return declarations;
}

function mapStyleKeyToDeclarations(
    node: BuilderNode,
    key: string,
    value: StyleValue | undefined,
    page: BuilderPageModel
): Record<string, string> {
    if (value === undefined) {
        return {};
    }

    if (key === 'typography') {
        return mapTypographyDeclarations(value, page);
    }

    if (key === 'variant' && node.type === 'button') {
        return mapButtonVariantDeclarations(value, page);
    }

    if (key === 'size' && node.type === 'button') {
        return mapButtonSizeDeclarations(styleValueToCssExpression(value));
    }

    if (key === 'size' && node.type === 'text') {
        return mapTextSizeDeclarations(styleValueToCssExpression(value));
    }

    if (key === 'fullWidth' && node.type === 'button') {
        return styleValueToCssExpression(value) === 'true'
            ? { display: 'flex', width: '100%' }
            : { display: 'inline-flex' };
    }

    if (key === 'direction') {
        const direction = styleValueToCssExpression(value);

        return direction === 'row' || direction === 'column'
            ? {
                display: 'flex',
                flexDirection: direction,
            }
            : {};
    }

    if (key === 'justify') {
        return { justifyContent: mapJustifyValue(styleValueToCssExpression(value)) };
    }

    if (key === 'align') {
        if (node.type === 'container' || node.type === 'section') {
            return { alignItems: mapAlignValue(styleValueToCssExpression(value)) };
        }

        return { textAlign: styleValueToCssExpression(value) };
    }

    const propertyName = STYLE_PROPERTY_MAP[key];

    if (! propertyName) {
        return {};
    }

    const cssValue = styleValueToCssExpression(value);

    if (cssValue === '') {
        return {};
    }

    return { [propertyName]: cssValue };
}

function mapTypographyDeclarations(value: StyleValue, page: BuilderPageModel): Record<string, string> {
    if (! isTokenReference(value)) {
        return {};
    }

    const typography = getTypographyTokenValue(page.designTokens, value);

    if (! typography) {
        return {};
    }

    return {
        fontFamily: typography.fontFamily,
        fontSize: typography.fontSize,
        fontWeight: typography.fontWeight,
        lineHeight: typography.lineHeight,
        ...(typography.letterSpacing ? { letterSpacing: typography.letterSpacing } : {}),
        ...(typography.textTransform ? { textTransform: typography.textTransform } : {}),
    };
}

function mapButtonVariantDeclarations(value: StyleValue, page: BuilderPageModel): Record<string, string> {
    const tokenRef = resolveButtonTokenReference(value, page);

    if (tokenRef) {
        const buttonToken = getButtonTokenValue(page.designTokens, tokenRef);

        if (buttonToken) {
            return {
                background: `var(${tokenCssVariableName(tokenRef.collection, tokenRef.tokenId)}, ${buttonToken.background})`,
                color: buttonToken.color,
                padding: `${buttonToken.paddingY} ${buttonToken.paddingX}`,
                borderRadius: buttonToken.borderRadius,
                fontWeight: buttonToken.fontWeight,
                fontSize: buttonToken.fontSize,
                ...(buttonToken.border ? { border: buttonToken.border } : {}),
                ...(buttonToken.boxShadow ? { boxShadow: buttonToken.boxShadow } : {}),
            };
        }
    }

    switch (styleValueToCssExpression(value)) {
        case 'ghost':
            return {
                background: 'transparent',
                color: 'var(--pm-token-colors-primary, #0f4c5c)',
                border: '1px solid var(--pm-token-colors-border, #d8cdb8)',
            };
        case 'soft':
            return {
                background: 'var(--pm-token-colors-primarySoft, #1a6c80)',
                color: '#ffffff',
            };
        case 'primary':
        default:
            return {
                background: 'var(--pm-token-colors-primary, #0f4c5c)',
                color: '#ffffff',
            };
    }
}

function resolveButtonTokenReference(value: StyleValue, page: BuilderPageModel): TokenReference | null {
    if (isTokenReference(value) && value.collection === 'buttons') {
        return value;
    }

    if (typeof value === 'string' && page.designTokens.buttons[value]) {
        return {
            kind: 'token',
            collection: 'buttons',
            tokenId: value,
        };
    }

    return null;
}

function mapButtonSizeDeclarations(value: string): Record<string, string> {
    switch (value) {
        case 'sm':
            return { padding: '0.55rem 0.9rem', fontSize: '0.875rem' };
        case 'lg':
            return { padding: '0.9rem 1.4rem', fontSize: '1rem' };
        case 'md':
        default:
            return { padding: '0.72rem 1.1rem', fontSize: '0.95rem' };
    }
}

function mapTextSizeDeclarations(value: string): Record<string, string> {
    switch (value) {
        case 'sm':
            return { fontSize: '0.95rem' };
        case 'lg':
            return { fontSize: '1.2rem' };
        default:
            return {};
    }
}

function styleValueToCssExpression(value: StyleValue): string {
    if (Array.isArray(value)) {
        return value
            .map((item) => styleValueToCssExpression(item))
            .filter(Boolean)
            .join(' ');
    }

    if (isTokenReference(value)) {
        const variableName = tokenCssVariableName(value.collection, value.tokenId);
        const fallback = primitiveToString(value.fallback);

        return fallback ? `var(${variableName}, ${fallback})` : `var(${variableName})`;
    }

    if (value === null || value === undefined) {
        return '';
    }

    return String(value);
}

function renderDocumentHtml(
    page: BuilderPageModel,
    html: string,
    css: string,
    options: FrontendRenderOptions
): string {
    const htmlAttributes = serializeAttributes({
        lang: page.locale || 'de',
        ...jsonAttributesToStrings(page.settings.htmlAttributes),
    });
    const bodyAttributes = serializeAttributes({
        class: `pm-page pm-page--${slugify(page.slug || page.id)}`,
        ...jsonAttributesToStrings(page.settings.bodyAttributes),
    });
    const title = escapeHtml(options.title ?? page.title);
    const styleTag = options.includeCssTag === false ? '' : `<style>${css}</style>`;
    const scriptTag = page.settings.customJs.trim() === '' ? '' : `<script>${page.settings.customJs}</script>`;

    return [
        '<!doctype html>',
        `<html${htmlAttributes ? ` ${htmlAttributes}` : ''}>`,
        '<head>',
        '<meta charset="utf-8" />',
        '<meta name="viewport" content="width=device-width, initial-scale=1" />',
        `<title>${title}</title>`,
        styleTag,
        '</head>',
        `<body${bodyAttributes ? ` ${bodyAttributes}` : ''}>`,
        html,
        scriptTag,
        '</body>',
        '</html>',
    ].filter(Boolean).join('');
}

function jsonAttributesToStrings(attributes: Record<string, JsonValue>): Record<string, string> {
    return Object.entries(attributes).reduce<Record<string, string>>((acc, [key, value]) => {
        if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
            acc[key] = String(value);
        }

        return acc;
    }, {});
}

function createElement(tagName: string, attributes: Record<string, string>, html: string): string {
    const serializedAttributes = serializeAttributes(attributes);

    return `<${tagName}${serializedAttributes ? ` ${serializedAttributes}` : ''}>${html}</${tagName}>`;
}

function serializeAttributes(attributes: Record<string, string>): string {
    return Object.entries(attributes)
        .filter(([, value]) => value !== '')
        .map(([key, value]) => `${key}="${escapeAttribute(value)}"`)
        .join(' ');
}

function createRule(selector: string, declarations: Record<string, string>): string {
    const body = Object.entries(declarations)
        .filter(([, value]) => value !== '')
        .map(([property, value]) => `    ${toKebabCase(property)}: ${value};`)
        .join('\n');

    if (body === '') {
        return '';
    }

    return `${selector} {\n${body}\n}`;
}

function getBreakpointWidth(
    breakpoints: BreakpointDefinition[],
    breakpoint: Extract<BreakpointName, 'tablet' | 'mobile'>
): number | null {
    return breakpoints.find((candidate) => candidate.id === breakpoint)?.width ?? null;
}

function sanitizeTagName(tagName: string): string {
    return /^[a-z][a-z0-9-]*$/i.test(tagName) ? tagName.toLowerCase() : 'div';
}

function primitiveToString(value: TokenReference['fallback']): string {
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        return String(value);
    }

    return '';
}

function splitClasses(value: string | undefined): string[] {
    return typeof value === 'string' ? value.split(/\s+/).filter(Boolean) : [];
}

function slugify(value: string): string {
    return value.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '-');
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

function indent(value: string): string {
    return value.split('\n').map((line) => `    ${line}`).join('\n');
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

function defaultDisplayForNode(nodeType: BuilderNode['type']): string {
    switch (nodeType) {
        case 'button':
            return 'inline-flex';
        case 'container':
            return 'flex';
        default:
            return 'block';
    }
}

function toKebabCase(value: string): string {
    return value.replace(/[A-Z]/g, (match) => `-${match.toLowerCase()}`);
}

const STYLE_PROPERTY_MAP: Record<string, string> = {
    background: 'background',
    color: 'color',
    gap: 'gap',
    padding: 'padding',
    margin: 'margin',
    radius: 'borderRadius',
    borderRadius: 'borderRadius',
    border: 'border',
    boxShadow: 'boxShadow',
    width: 'width',
    minWidth: 'minWidth',
    maxWidth: 'maxWidth',
    height: 'height',
    minHeight: 'minHeight',
    maxHeight: 'maxHeight',
};

const BASE_FRONTEND_CSS = [
    'body {',
    '    margin: 0;',
    '    color: var(--pm-token-colors-text, #2c4248);',
    '    background: var(--pm-token-colors-canvas, #ffffff);',
    '    font-family: Inter, system-ui, sans-serif;',
    '}',
    '.pm-section {',
    '    position: relative;',
    '}',
    '.pm-section--accent {',
    '    background: var(--pm-token-colors-primary, #0f4c5c);',
    '    color: #ffffff;',
    '}',
    '.pm-section--muted {',
    '    background: var(--pm-token-colors-surfaceMuted, #f4ede1);',
    '}',
    '.pm-container {',
    '    display: flex;',
    '    flex-direction: column;',
    '}',
    '.pm-heading {',
    '    margin: 0;',
    '    color: inherit;',
    '}',
    '.pm-heading__eyebrow {',
    '    display: block;',
    '    margin-bottom: 0.35rem;',
    '    font-size: 0.875rem;',
    '    letter-spacing: 0.08em;',
    '    text-transform: uppercase;',
    '    color: var(--pm-token-colors-textMuted, #5d7176);',
    '}',
    '.pm-heading__text {',
    '    display: block;',
    '}',
    '.pm-text {',
    '    margin: 0;',
    '}',
    '.pm-image {',
    '    margin: 0;',
    '}',
    '.pm-image img {',
    '    display: block;',
    '    max-width: 100%;',
    '    height: auto;',
    '}',
    '.pm-image figcaption {',
    '    margin-top: 0.75rem;',
    '    color: var(--pm-token-colors-textMuted, #5d7176);',
    '    font-size: 0.875rem;',
    '}',
    '.pm-button {',
    '    display: inline-flex;',
    '    align-items: center;',
    '    justify-content: center;',
    '    gap: 0.5rem;',
    '    text-decoration: none;',
    '    border-radius: 10px;',
    '    transition: background-color 160ms ease, color 160ms ease, border-color 160ms ease, box-shadow 160ms ease;',
    '}',
].join('\n');