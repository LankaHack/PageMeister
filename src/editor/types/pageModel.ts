import { createDefaultDesignTokens } from '@editor/design-system/designTokens';

export const BREAKPOINTS = ['desktop', 'tablet', 'mobile'] as const;

export type BreakpointName = (typeof BREAKPOINTS)[number];
export type ViewportName = BreakpointName;
export type EntityId = string;
export type Timestamp = string;

export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

export type TokenCollectionName =
    | 'colors'
    | 'typography'
    | 'spacing'
    | 'radius'
    | 'shadow'
    | 'border'
    | 'motion'
    | 'buttons';

export type TokenReference = {
    kind: 'token';
    collection: TokenCollectionName;
    tokenId: string;
    fallback?: JsonPrimitive;
};

export type StyleValue = JsonPrimitive | TokenReference | Array<JsonPrimitive | TokenReference>;

export type BreakpointDefinition = {
    id: BreakpointName;
    label: string;
    width: number;
    icon: 'desktop' | 'tablet' | 'mobile';
};

export type NodeStyleMap = Record<string, StyleValue | undefined>;
export type ResponsiveNodeStyles = Record<BreakpointName, NodeStyleMap>;
export type ResponsiveVisibility = Record<BreakpointName, boolean>;

export type BuilderNodeBinding = {
    source: 'static' | 'wordpress' | 'query' | 'meta' | 'custom';
    path: string;
    fallback?: JsonValue;
    transform?: string;
};

export type ImportTrace = {
    source: 'manual' | 'template' | 'component' | 'html-import';
    sourceId?: string;
    domPath?: string;
    preservedAttributes?: Record<string, string>;
    warnings: string[];
};

export type ExportAssetHint = {
    kind: 'style' | 'script' | 'image' | 'font';
    handle: string;
};

export type ExportMapping = {
    mode: 'semantic' | 'raw' | 'omit';
    tagName?: string;
    classes?: string[];
    attributes?: Record<string, JsonValue>;
    assetHints?: ExportAssetHint[];
};

export type ReusableLibraryKind = 'page-template' | 'section-template' | 'global-component';

export type ReusableLibraryScope = 'personal' | 'team' | 'system';

export type ReusableNodeLink = {
    kind: 'section-template' | 'global-component';
    libraryId: string;
    syncMode: 'detached' | 'linked';
    label?: string;
    updatedAt?: string;
};

export type BuilderNodeMeta = {
    createdAt: Timestamp;
    updatedAt: Timestamp;
    customName?: string;
    notes?: string;
    locked: boolean;
    hidden: boolean;
    reusableSource?: ReusableNodeLink;
};

export type BuilderNode = {
    id: EntityId;
    type: string;
    label: string;
    parentId: EntityId | null;
    childIds: EntityId[];
    props: Record<string, JsonValue>;
    styles: ResponsiveNodeStyles;
    bindings: Record<string, BuilderNodeBinding>;
    visibility: ResponsiveVisibility;
    animation: Record<string, JsonValue>;
    importTrace?: ImportTrace;
    export?: ExportMapping;
    meta: BuilderNodeMeta;
};

export type DesignTokenMeta = {
    createdAt: Timestamp;
    updatedAt: Timestamp;
    scope: 'global' | 'theme' | 'component';
    description?: string;
};

export type DesignToken<TValue extends JsonValue = JsonValue> = {
    id: string;
    label: string;
    value: TValue;
    aliases?: string[];
    meta: DesignTokenMeta;
};

export type DesignTokenRegistry = Record<TokenCollectionName, Record<string, DesignToken>>;

export type TemplateFragment = {
    rootNodeIds: EntityId[];
    nodes: Record<EntityId, BuilderNode>;
};

export type ReusableLibraryPayload = {
    page?: BuilderPageModel;
    fragment?: TemplateFragment;
};

export type ReusableLibraryItem = {
    id: string;
    wpId: number;
    kind: ReusableLibraryKind;
    title: string;
    slug: string;
    description: string;
    scope: ReusableLibraryScope;
    createdAt: Timestamp;
    updatedAt: Timestamp;
    payload: ReusableLibraryPayload;
};

export type HtmlImportReportItem = {
    level: 'info' | 'warning';
    code: string;
    message: string;
    domPath?: string;
};

export type HtmlImportReport = {
    sourceLength: number;
    mappedNodeCount: number;
    fallbackNodeCount: number;
    customHtmlNodeCount: number;
    ignoredTagCount: number;
    items: HtmlImportReportItem[];
};

export type HtmlImportResult = {
    page: BuilderPageModel;
    report: HtmlImportReport;
};

export type HtmlExportReport = {
    pageId: string;
    title: string;
    generatedAt: Timestamp;
    assetBasePath: string;
    fileCount: number;
    generatedFiles: string[];
    usedWidgets: string[];
    warnings: string[];
    cssAssetCount: number;
    jsAssetCount: number;
    packageBytes: number;
};

export type HtmlExportResult = {
    fileName: string;
    archiveBase64: string;
    report: HtmlExportReport;
};

export type PageMeta = {
    createdAt: Timestamp;
    updatedAt: Timestamp;
    authorId: number | null;
    postId: number | null;
    revision: number;
    source: 'builder' | 'import';
    importedFrom?: string;
};

export type PageSettings = {
    htmlAttributes: Record<string, JsonValue>;
    bodyAttributes: Record<string, JsonValue>;
    customCss: string;
    customJs: string;
};

export type PageExportSettings = {
    enabled: boolean;
    mode: 'standalone' | 'wordpress' | 'template';
    assetBasePath: string;
};

export type BuilderPageModel = {
    schemaVersion: number;
    id: EntityId;
    title: string;
    slug: string;
    status: 'draft' | 'published' | 'template';
    locale: string;
    rootNodeIds: EntityId[];
    nodes: Record<EntityId, BuilderNode>;
    breakpoints: BreakpointDefinition[];
    designTokens: DesignTokenRegistry;
    meta: PageMeta;
    settings: PageSettings;
    export: PageExportSettings;
};

export type HistorySnapshot = {
    id: string;
    label: string;
    source: 'bootstrap' | 'command' | 'manual' | 'autosave' | 'import';
    commandType?: string;
    createdAt: Timestamp;
    page: BuilderPageModel;
};

export type HistoryState = {
    current: HistorySnapshot;
    past: HistorySnapshot[];
    future: HistorySnapshot[];
};

export type EditorSelectionState = {
    selectedNodeId: EntityId | null;
    hoveredNodeId: EntityId | null;
    activeBreakpoint: BreakpointName;
};

export type BuilderEditorDocument = {
    page: BuilderPageModel;
    history: HistoryState;
    selection: EditorSelectionState;
    dirty: boolean;
};

export const DEFAULT_BREAKPOINTS: BreakpointDefinition[] = [
    { id: 'desktop', label: 'Desktop', width: 1280, icon: 'desktop' },
    { id: 'tablet', label: 'Tablet', width: 834, icon: 'tablet' },
    { id: 'mobile', label: 'Mobil', width: 412, icon: 'mobile' },
];

export function createEmptyResponsiveStyles(): ResponsiveNodeStyles {
    return {
        desktop: {},
        tablet: {},
        mobile: {},
    };
}

export function createDefaultPageModel(overrides: Partial<BuilderPageModel> = {}): BuilderPageModel {
    const now = new Date().toISOString();
    const rootId = 'node_root_section';

    const rootNode: BuilderNode = {
        id: rootId,
        type: 'section',
        label: 'Hero Section',
        parentId: null,
        childIds: [],
        props: {
            tagName: 'section',
            variant: 'default',
        },
        styles: createEmptyResponsiveStyles(),
        bindings: {},
        visibility: {
            desktop: true,
            tablet: true,
            mobile: true,
        },
        animation: {},
        export: {
            mode: 'semantic',
            tagName: 'section',
            classes: ['pm-section'],
        },
        meta: {
            createdAt: now,
            updatedAt: now,
            locked: false,
            hidden: false,
            customName: 'Startbereich',
        },
    };

    return {
        schemaVersion: 1,
        id: 'page_home',
        title: 'Unbenannte Seite',
        slug: 'unbenannte-seite',
        status: 'draft',
        locale: 'de_DE',
        rootNodeIds: [rootId],
        nodes: {
            [rootId]: rootNode,
        },
        breakpoints: DEFAULT_BREAKPOINTS,
        designTokens: createEmptyDesignTokens(now),
        meta: {
            createdAt: now,
            updatedAt: now,
            authorId: null,
            postId: null,
            revision: 1,
            source: 'builder',
        },
        settings: {
            htmlAttributes: {},
            bodyAttributes: {},
            customCss: '',
            customJs: '',
        },
        export: {
            enabled: true,
            mode: 'wordpress',
            assetBasePath: 'assets/',
        },
        ...overrides,
    };
}

export function createInitialEditorDocument(page: BuilderPageModel): BuilderEditorDocument {
    const snapshot = createHistorySnapshot(page, 'Initialzustand', 'bootstrap');

    return {
        page,
        history: {
            current: snapshot,
            past: [],
            future: [],
        },
        selection: {
            selectedNodeId: page.rootNodeIds[0] ?? null,
            hoveredNodeId: null,
            activeBreakpoint: 'desktop',
        },
        dirty: false,
    };
}

export function createHistorySnapshot(
    page: BuilderPageModel,
    label: string,
    source: HistorySnapshot['source'],
    commandType?: string
): HistorySnapshot {
    return {
        id: `snapshot_${page.meta.revision}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
        label,
        source,
        commandType,
        createdAt: new Date().toISOString(),
        page: clonePageModel(page),
    };
}

function createEmptyDesignTokens(now: Timestamp): DesignTokenRegistry {
    return createDefaultDesignTokens(now);
}

export function clonePageModel(page: BuilderPageModel): BuilderPageModel {
    return JSON.parse(JSON.stringify(page)) as BuilderPageModel;
}