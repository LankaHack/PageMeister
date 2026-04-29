import { useCallback, useEffect, useMemo, useState } from 'react';

import {
    createPageTemplatePage,
    extractTemplateFragment,
    refreshLinkedGlobalComponents,
} from '@editor/reusable/reusableContent';
import {
    createDefaultPageModel,
    createInitialEditorDocument,
    type BreakpointName,
    type BuilderNode,
    type BuilderEditorDocument,
    type BuilderPageModel,
    type DesignToken,
    type JsonValue,
    type ReusableLibraryItem,
    type ReusableLibraryScope,
    type ReusableNodeLink,
    type StyleValue,
    type TemplateFragment,
    type TokenCollectionName,
} from '@editor/types/pageModel';
import type { EditorBootState } from '@stores/editorStore';
import {
    executePageCommand,
    getPageHistoryEntries,
    redoPageCommand,
    syncHistoryWithPage,
    type PageCommand,
    type PageHistoryEntry,
    undoPageCommand,
} from '@stores/pageCommands';
import { getWidgetDefinition } from '@editor/widgets/widgetRegistry';

type StoreStatus = 'idle' | 'loading' | 'saving' | 'error';

type PageModelApiResponse = {
    postId: number;
    page: BuilderPageModel;
    savedAt?: string;
};

type LibraryItemsApiResponse = {
    items: ReusableLibraryItem[];
};

type LibraryItemApiResponse = {
    item: ReusableLibraryItem;
};

export type PageDocumentStore = {
    document: BuilderEditorDocument;
    selectedNode: BuilderNode | null;
    historyEntries: PageHistoryEntry[];
    libraryItems: ReusableLibraryItem[];
    activeBreakpoint: BreakpointName;
    isLoading: boolean;
    isSaving: boolean;
    isLibraryLoading: boolean;
    canPersist: boolean;
    canUndo: boolean;
    canRedo: boolean;
    statusMessage: string;
    errorMessage: string | null;
    libraryErrorMessage: string | null;
    selectNode: (nodeId: string | null) => void;
    setActiveBreakpoint: (breakpoint: BreakpointName) => void;
    updateNodeProp: (nodeId: string, key: string, value: string) => void;
    updateNodeProps: (nodeId: string, changes: Record<string, JsonValue>) => void;
    updateNodeStyle: (nodeId: string, breakpoint: BreakpointName, key: string, value: StyleValue | undefined) => void;
    updateNodeStyles: (nodeId: string, breakpoint: BreakpointName, changes: Record<string, StyleValue | undefined>) => void;
    renameNode: (nodeId: string, name: string) => void;
    setNodeHidden: (nodeId: string, hidden: boolean) => void;
    setNodeLocked: (nodeId: string, locked: boolean) => void;
    setNodeVisibility: (nodeId: string, breakpoint: BreakpointName, visible: boolean) => void;
    upsertDesignToken: (collection: TokenCollectionName, tokenId: string, token: DesignToken) => void;
    deleteDesignToken: (collection: TokenCollectionName, tokenId: string) => void;
    insertWidget: (widgetType: string) => void;
    insertWidgetAt: (widgetType: string, targetParentId: string | null, targetIndex: number) => void;
    moveNode: (nodeId: string, targetParentId: string | null, targetIndex: number) => void;
    deleteNode: (nodeId: string) => void;
    createPageTemplate: (title: string, description?: string, scope?: ReusableLibraryScope) => Promise<boolean>;
    createSectionTemplateFromSelection: (title: string, description?: string, scope?: ReusableLibraryScope) => Promise<boolean>;
    createGlobalComponentFromSelection: (title: string, description?: string, scope?: ReusableLibraryScope) => Promise<boolean>;
    applyPageTemplate: (itemId: string) => void;
    insertSectionTemplate: (itemId: string) => void;
    insertGlobalComponent: (itemId: string, syncMode: 'detached' | 'linked') => void;
    undo: () => void;
    redo: () => void;
    loadDocument: () => Promise<void>;
    saveDocument: () => Promise<void>;
    loadLibrary: () => Promise<void>;
};

export function usePageDocumentStore(bootState: EditorBootState): PageDocumentStore {
    const [document, setDocument] = useState<BuilderEditorDocument>(() => createFallbackDocument(bootState));
    const [libraryItems, setLibraryItems] = useState<ReusableLibraryItem[]>([]);
    const [status, setStatus] = useState<StoreStatus>('idle');
    const [isLibraryLoading, setIsLibraryLoading] = useState<boolean>(false);
    const [statusMessage, setStatusMessage] = useState<string>('Lokales Seitenmodell bereit');
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [libraryErrorMessage, setLibraryErrorMessage] = useState<string | null>(null);

    const canPersist = bootState.postId > 0 && bootState.restApiBase !== '' && bootState.restNonce !== '';
    const endpoint = useMemo(() => buildPageEndpoint(bootState.restApiBase, bootState.postId), [bootState.restApiBase, bootState.postId]);
    const libraryEndpoint = useMemo(() => buildLibraryEndpoint(bootState.restApiBase), [bootState.restApiBase]);
    const runtimePostId = bootState.postId;
    const runtimeSchemaVersion = bootState.pageModelVersion;
    const runtimeNonce = bootState.restNonce;

    const runCommand = useCallback((command: PageCommand): void => {
        let nextStatusLabel: string | null = null;

        setDocument((previousDocument) => {
            const nextDocument = executePageCommand(previousDocument, command);

            if (! nextDocument) {
                return previousDocument;
            }

            nextStatusLabel = nextDocument.history.current.label;

            return nextDocument;
        });

        if (nextStatusLabel !== null) {
            setStatus('idle');
            setErrorMessage(null);
            setStatusMessage(nextStatusLabel);
        }
    }, []);

    const loadLibrary = useCallback(async (): Promise<void> => {
        if (! canPersist || libraryEndpoint === null) {
            setLibraryItems([]);
            setLibraryErrorMessage(null);

            return;
        }

        setIsLibraryLoading(true);
        setLibraryErrorMessage(null);

        try {
            const response = await fetch(libraryEndpoint, {
                method: 'GET',
                headers: {
                    'X-WP-Nonce': runtimeNonce,
                },
            });

            const payload = await parseLibraryItemsResponse(response);
            setLibraryItems(payload.items);
        } catch (error) {
            setLibraryErrorMessage(toErrorMessage(error));
        } finally {
            setIsLibraryLoading(false);
        }
    }, [canPersist, libraryEndpoint, runtimeNonce]);

    const createLibraryEntry = useCallback(async (
        entry: {
            kind: ReusableLibraryItem['kind'];
            title: string;
            description?: string;
            scope?: ReusableLibraryScope;
            payload: ReusableLibraryItem['payload'];
        }
    ): Promise<boolean> => {
        if (! canPersist || libraryEndpoint === null) {
            setErrorMessage('Bibliothek ist ohne Post-Kontext nicht verfuegbar.');
            setStatusMessage('Bibliothek nicht verfuegbar');

            return false;
        }

        setLibraryErrorMessage(null);

        try {
            const response = await fetch(libraryEndpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-WP-Nonce': runtimeNonce,
                },
                body: JSON.stringify({
                    kind: entry.kind,
                    title: entry.title,
                    description: entry.description ?? '',
                    scope: entry.scope ?? 'personal',
                    payload: entry.payload,
                }),
            });

            const payload = await parseLibraryItemResponse(response);
            setStatus('idle');
            setErrorMessage(null);
            setStatusMessage(`${payload.item.title} gespeichert`);
            await loadLibrary();

            return true;
        } catch (error) {
            const nextErrorMessage = toErrorMessage(error);
            setLibraryErrorMessage(nextErrorMessage);
            setErrorMessage(nextErrorMessage);
            setStatus('error');
            setStatusMessage('Bibliotheksspeicherung fehlgeschlagen');

            return false;
        }
    }, [canPersist, libraryEndpoint, loadLibrary, runtimeNonce]);

    const loadDocument = useCallback(async (): Promise<void> => {
        if (! canPersist || endpoint === null) {
            setStatus('idle');
            setErrorMessage(null);
            setStatusMessage('Kein Post-Kontext vorhanden. Arbeite im lokalen Entwurfsmodus.');

            return;
        }

        setStatus('loading');
        setErrorMessage(null);
        setStatusMessage('Lade Seitenmodell …');

        try {
            const response = await fetch(endpoint, {
                method: 'GET',
                headers: {
                    'X-WP-Nonce': runtimeNonce,
                },
            });

            const payload = await parseApiResponse(response);

            setDocument(createDocumentFromApi(payload.page, runtimePostId, runtimeSchemaVersion));
            setStatus('idle');
            setStatusMessage('Seitenmodell geladen');
        } catch (error) {
            setStatus('error');
            setErrorMessage(toErrorMessage(error));
            setStatusMessage('Laden fehlgeschlagen');
        }
    }, [canPersist, endpoint, runtimeNonce, runtimePostId, runtimeSchemaVersion]);

    const saveDocument = useCallback(async (): Promise<void> => {
        if (! canPersist || endpoint === null) {
            setStatusMessage('Speichern nicht verfuegbar: Post-Kontext fehlt.');

            return;
        }

        setStatus('saving');
        setErrorMessage(null);
        setStatusMessage('Speichere Seitenmodell …');

        try {
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-WP-Nonce': runtimeNonce,
                },
                body: JSON.stringify({
                    page: document.page,
                }),
            });

            const payload = await parseApiResponse(response);

            setDocument((previousDocument) => ({
                ...previousDocument,
                page: payload.page,
                history: syncHistoryWithPage(previousDocument.history, payload.page),
                dirty: false,
            }));
            setStatus('idle');
            setStatusMessage('Gespeichert');
        } catch (error) {
            setStatus('error');
            setErrorMessage(toErrorMessage(error));
            setStatusMessage('Speichern fehlgeschlagen');
        }
    }, [canPersist, document.page, endpoint, runtimeNonce]);

    const selectNode = useCallback((nodeId: string | null): void => {
        setDocument((previousDocument) => ({
            ...previousDocument,
            selection: {
                ...previousDocument.selection,
                selectedNodeId: nodeId,
            },
        }));
    }, []);

    const setActiveBreakpoint = useCallback((breakpoint: BreakpointName): void => {
        setDocument((previousDocument) => {
            if (previousDocument.selection.activeBreakpoint === breakpoint) {
                return previousDocument;
            }

            return {
                ...previousDocument,
                selection: {
                    ...previousDocument.selection,
                    activeBreakpoint: breakpoint,
                },
            };
        });
    }, []);

    const updateNodeProp = useCallback((nodeId: string, key: string, value: string): void => {
        runCommand({
            type: 'updateNodeProps',
            nodeId,
            changes: {
                [key]: value,
            },
        });
    }, [runCommand]);

    const updateNodeProps = useCallback((nodeId: string, changes: Record<string, JsonValue>): void => {
        runCommand({
            type: 'updateNodeProps',
            nodeId,
            changes,
        });
    }, [runCommand]);

    const updateNodeStyle = useCallback((
        nodeId: string,
        breakpoint: BreakpointName,
        key: string,
        value: StyleValue | undefined
    ): void => {
        runCommand({
            type: 'updateNodeStyles',
            nodeId,
            breakpoint,
            changes: {
                [key]: value,
            },
        });
    }, [runCommand]);

    const updateNodeStyles = useCallback((
        nodeId: string,
        breakpoint: BreakpointName,
        changes: Record<string, StyleValue | undefined>
    ): void => {
        runCommand({
            type: 'updateNodeStyles',
            nodeId,
            breakpoint,
            changes,
        });
    }, [runCommand]);

    const renameNode = useCallback((nodeId: string, name: string): void => {
        runCommand({
            type: 'updateNodeMeta',
            nodeId,
            changes: {
                customName: name,
            },
        });
    }, [runCommand]);

    const setNodeHidden = useCallback((nodeId: string, hidden: boolean): void => {
        runCommand({
            type: 'updateNodeMeta',
            nodeId,
            changes: {
                hidden,
            },
        });
    }, [runCommand]);

    const setNodeLocked = useCallback((nodeId: string, locked: boolean): void => {
        runCommand({
            type: 'updateNodeMeta',
            nodeId,
            changes: {
                locked,
            },
        });
    }, [runCommand]);

    const setNodeVisibility = useCallback((nodeId: string, breakpoint: BreakpointName, visible: boolean): void => {
        runCommand({
            type: 'updateNodeVisibility',
            nodeId,
            breakpoint,
            visible,
        });
    }, [runCommand]);

    const upsertDesignToken = useCallback((collection: TokenCollectionName, tokenId: string, token: DesignToken): void => {
        runCommand({
            type: 'upsertDesignToken',
            collection,
            tokenId,
            token,
        });
    }, [runCommand]);

    const deleteDesignToken = useCallback((collection: TokenCollectionName, tokenId: string): void => {
        runCommand({
            type: 'deleteDesignToken',
            collection,
            tokenId,
        });
    }, [runCommand]);

    const insertWidgetAt = useCallback((widgetType: string, targetParentId: string | null, targetIndex: number): void => {
        runCommand({
            type: 'addNode',
            widgetType,
            parentId: targetParentId,
            index: targetIndex,
        });
    }, [runCommand]);

    const insertWidget = useCallback((widgetType: string): void => {
        const definition = getWidgetDefinition(widgetType);

        if (! definition) {
            return;
        }

        let nextStatusLabel: string | null = null;

        setDocument((previousDocument) => {
            const parentId = resolveInsertionParent(previousDocument.page, previousDocument.selection.selectedNodeId, widgetType);
            const siblingIds = parentId === null
                ? previousDocument.page.rootNodeIds
                : previousDocument.page.nodes[parentId]?.childIds ?? [];
            const nextDocument = executePageCommand(previousDocument, {
                type: 'addNode',
                widgetType,
                parentId,
                index: siblingIds.length,
                label: `${definition.title} eingefuegt`,
            });

            if (! nextDocument) {
                return previousDocument;
            }

            nextStatusLabel = nextDocument.history.current.label;

            return nextDocument;
        });

        if (nextStatusLabel !== null) {
            setStatus('idle');
            setErrorMessage(null);
            setStatusMessage(nextStatusLabel);
        }
    }, []);

    const moveNode = useCallback((nodeId: string, targetParentId: string | null, targetIndex: number): void => {
        runCommand({
            type: 'moveNode',
            nodeId,
            parentId: targetParentId,
            index: targetIndex,
        });
    }, [runCommand]);

    const deleteNode = useCallback((nodeId: string): void => {
        runCommand({
            type: 'deleteNode',
            nodeId,
        });
    }, [runCommand]);

    const createPageTemplate = useCallback(async (
        title: string,
        description = '',
        scope: ReusableLibraryScope = 'personal'
    ): Promise<boolean> => createLibraryEntry({
        kind: 'page-template',
        title,
        description,
        scope,
        payload: {
            page: createPageTemplatePage(document.page),
        },
    }), [createLibraryEntry, document.page]);

    const createSectionTemplateFromSelection = useCallback(async (
        title: string,
        description = '',
        scope: ReusableLibraryScope = 'personal'
    ): Promise<boolean> => {
        const fragment = extractSelectionFragment(document.page, document.selection.selectedNodeId);

        if (! fragment) {
            setErrorMessage('Waehle zuerst einen Abschnitt oder Container aus.');
            setStatus('error');
            setStatusMessage('Keine Auswahl fuer Abschnittsvorlage');

            return false;
        }

        return createLibraryEntry({
            kind: 'section-template',
            title,
            description,
            scope,
            payload: {
                fragment,
            },
        });
    }, [createLibraryEntry, document.page, document.selection.selectedNodeId]);

    const createGlobalComponentFromSelection = useCallback(async (
        title: string,
        description = '',
        scope: ReusableLibraryScope = 'personal'
    ): Promise<boolean> => {
        const fragment = extractSelectionFragment(document.page, document.selection.selectedNodeId);

        if (! fragment || fragment.rootNodeIds.length !== 1) {
            setErrorMessage('Waehle genau einen Komponenten-Root aus, um eine globale Komponente zu speichern.');
            setStatus('error');
            setStatusMessage('Keine gueltige Auswahl fuer globale Komponente');

            return false;
        }

        return createLibraryEntry({
            kind: 'global-component',
            title,
            description,
            scope,
            payload: {
                fragment,
            },
        });
    }, [createLibraryEntry, document.page, document.selection.selectedNodeId]);

    const applyPageTemplate = useCallback((itemId: string): void => {
        const item = libraryItems.find((candidate) => candidate.id === itemId && candidate.kind === 'page-template');

        if (! item?.payload.page) {
            return;
        }

        runCommand({
            type: 'replacePageTemplate',
            templatePage: item.payload.page,
            label: `Seitenvorlage ${item.title} angewendet`,
        });
    }, [libraryItems, runCommand]);

    const insertReusableFragment = useCallback((
        item: ReusableLibraryItem,
        options: {
            label: string;
            lockNodes?: boolean;
            reusableSource?: ReusableNodeLink;
        }
    ): void => {
        const fragment = item.payload.fragment;

        if (! fragment) {
            return;
        }

        let nextStatusLabel: string | null = null;

        setDocument((previousDocument) => {
            const target = resolveFragmentInsertionTarget(previousDocument.page, previousDocument.selection.selectedNodeId, fragment);
            const nextDocument = executePageCommand(previousDocument, {
                type: 'insertFragment',
                fragment,
                parentId: target.parentId,
                index: target.index,
                lockNodes: options.lockNodes,
                reusableSource: options.reusableSource,
                label: options.label,
            });

            if (! nextDocument) {
                return previousDocument;
            }

            nextStatusLabel = nextDocument.history.current.label;

            return nextDocument;
        });

        if (nextStatusLabel !== null) {
            setStatus('idle');
            setErrorMessage(null);
            setStatusMessage(nextStatusLabel);
        }
    }, []);

    const insertSectionTemplate = useCallback((itemId: string): void => {
        const item = libraryItems.find((candidate) => candidate.id === itemId && candidate.kind === 'section-template');

        if (! item?.payload.fragment) {
            return;
        }

        insertReusableFragment(item, {
            label: `Abschnittsvorlage ${item.title} eingefuegt`,
            reusableSource: {
                kind: 'section-template',
                libraryId: item.id,
                syncMode: 'detached',
                label: item.title,
                updatedAt: item.updatedAt,
            },
        });
    }, [insertReusableFragment, libraryItems]);

    const insertGlobalComponent = useCallback((itemId: string, syncMode: 'detached' | 'linked'): void => {
        const item = libraryItems.find((candidate) => candidate.id === itemId && candidate.kind === 'global-component');

        if (! item?.payload.fragment) {
            return;
        }

        insertReusableFragment(item, {
            label: syncMode === 'linked'
                ? `Globale Komponente ${item.title} verknuepft eingefuegt`
                : `Globale Komponente ${item.title} als Kopie eingefuegt`,
            lockNodes: syncMode === 'linked',
            reusableSource: {
                kind: 'global-component',
                libraryId: item.id,
                syncMode,
                label: item.title,
                updatedAt: item.updatedAt,
            },
        });
    }, [insertReusableFragment, libraryItems]);

    const undo = useCallback((): void => {
        let nextLabel: string | null = null;

        setDocument((previousDocument) => {
            const nextDocument = undoPageCommand(previousDocument);

            if (! nextDocument) {
                return previousDocument;
            }

            nextLabel = nextDocument.history.current.label;

            return nextDocument;
        });

        if (nextLabel !== null) {
            setStatus('idle');
            setErrorMessage(null);
            setStatusMessage(`Rueckgaengig: ${nextLabel}`);
        }
    }, []);

    const redo = useCallback((): void => {
        let nextLabel: string | null = null;

        setDocument((previousDocument) => {
            const nextDocument = redoPageCommand(previousDocument);

            if (! nextDocument) {
                return previousDocument;
            }

            nextLabel = nextDocument.history.current.label;

            return nextDocument;
        });

        if (nextLabel !== null) {
            setStatus('idle');
            setErrorMessage(null);
            setStatusMessage(`Wiederhergestellt: ${nextLabel}`);
        }
    }, []);

    useEffect(() => {
        void loadDocument();
    }, [loadDocument]);

    useEffect(() => {
        void loadLibrary();
    }, [loadLibrary]);

    useEffect(() => {
        if (libraryItems.length === 0) {
            return;
        }

        setDocument((previousDocument) => {
            const refreshedPage = refreshLinkedGlobalComponents(previousDocument.page, libraryItems);

            if (refreshedPage === previousDocument.page) {
                return previousDocument;
            }

            return {
                ...previousDocument,
                page: refreshedPage,
                history: syncHistoryWithPage(previousDocument.history, refreshedPage),
                dirty: false,
            };
        });
    }, [libraryItems]);

    const selectedNode = document.selection.selectedNodeId
        ? document.page.nodes[document.selection.selectedNodeId] ?? null
        : null;
    const historyEntries = useMemo(() => getPageHistoryEntries(document.history), [document.history]);

    return {
        document,
        selectedNode,
        historyEntries,
        libraryItems,
        activeBreakpoint: document.selection.activeBreakpoint,
        isLoading: status === 'loading',
        isSaving: status === 'saving',
        isLibraryLoading,
        canPersist,
        canUndo: document.history.past.length > 0,
        canRedo: document.history.future.length > 0,
        statusMessage,
        errorMessage,
        libraryErrorMessage,
        selectNode,
        setActiveBreakpoint,
        updateNodeProp,
        updateNodeProps,
        updateNodeStyle,
        updateNodeStyles,
        renameNode,
        setNodeHidden,
        setNodeLocked,
        setNodeVisibility,
        upsertDesignToken,
        deleteDesignToken,
        insertWidget,
        insertWidgetAt,
        moveNode,
        deleteNode,
        createPageTemplate,
        createSectionTemplateFromSelection,
        createGlobalComponentFromSelection,
        applyPageTemplate,
        insertSectionTemplate,
        insertGlobalComponent,
        undo,
        redo,
        loadDocument,
        saveDocument,
        loadLibrary,
    };
}

function createFallbackDocument(bootState: EditorBootState): BuilderEditorDocument {
    const fallbackPage = createDefaultPageModel({ schemaVersion: bootState.pageModelVersion });

    fallbackPage.meta.postId = bootState.postId > 0 ? bootState.postId : null;

    return createInitialEditorDocument(fallbackPage);
}

function createDocumentFromApi(
    page: BuilderPageModel,
    runtimePostId: number,
    runtimeSchemaVersion: number
): BuilderEditorDocument {
    const normalizedPage: BuilderPageModel = {
        ...page,
        schemaVersion: typeof page.schemaVersion === 'number' ? page.schemaVersion : runtimeSchemaVersion,
        meta: {
            ...page.meta,
            postId: runtimePostId,
        },
    };

    return createInitialEditorDocument(normalizedPage);
}

function buildPageEndpoint(restApiBase: string, postId: number): string | null {
    if (restApiBase === '' || postId < 1) {
        return null;
    }

    return `${restApiBase.replace(/\/+$/, '')}/pages/${postId}`;
}

function buildLibraryEndpoint(restApiBase: string): string | null {
    if (restApiBase === '') {
        return null;
    }

    return `${restApiBase.replace(/\/+$/, '')}/library`;
}

async function parseApiResponse(response: Response): Promise<PageModelApiResponse> {
    const payload = (await response.json()) as unknown;

    if (! response.ok) {
        throw new Error(readApiErrorMessage(payload, response.status));
    }

    if (! isApiResponse(payload)) {
        throw new Error('Ungueltige API-Antwort vom PageMeister-Endpoint.');
    }

    return payload;
}

async function parseLibraryItemsResponse(response: Response): Promise<LibraryItemsApiResponse> {
    const payload = (await response.json()) as unknown;

    if (! response.ok) {
        throw new Error(readApiErrorMessage(payload, response.status));
    }

    if (! isLibraryItemsResponse(payload)) {
        throw new Error('Ungueltige API-Antwort vom PageMeister-Bibliotheksendpoint.');
    }

    return payload;
}

async function parseLibraryItemResponse(response: Response): Promise<LibraryItemApiResponse> {
    const payload = (await response.json()) as unknown;

    if (! response.ok) {
        throw new Error(readApiErrorMessage(payload, response.status));
    }

    if (! isLibraryItemResponse(payload)) {
        throw new Error('Ungueltige API-Antwort vom PageMeister-Bibliotheksendpoint.');
    }

    return payload;
}

function isApiResponse(payload: unknown): payload is PageModelApiResponse {
    if (! payload || typeof payload !== 'object') {
        return false;
    }

    const candidate = payload as Partial<PageModelApiResponse>;

    return typeof candidate.postId === 'number' && Boolean(candidate.page) && typeof candidate.page === 'object';
}

function isLibraryItemsResponse(payload: unknown): payload is LibraryItemsApiResponse {
    if (! payload || typeof payload !== 'object') {
        return false;
    }

    return Array.isArray((payload as Partial<LibraryItemsApiResponse>).items);
}

function isLibraryItemResponse(payload: unknown): payload is LibraryItemApiResponse {
    if (! payload || typeof payload !== 'object') {
        return false;
    }

    const candidate = payload as Partial<LibraryItemApiResponse>;

    return Boolean(candidate.item) && typeof candidate.item === 'object';
}

function readApiErrorMessage(payload: unknown, status: number): string {
    if (payload && typeof payload === 'object') {
        const candidate = payload as { message?: unknown };

        if (typeof candidate.message === 'string' && candidate.message !== '') {
            return candidate.message;
        }
    }

    return `REST-Request fehlgeschlagen (HTTP ${status}).`;
}

function toErrorMessage(error: unknown): string {
    if (error instanceof Error) {
        return error.message;
    }

    return 'Unbekannter Fehler beim Verarbeiten des Seitenmodells.';
}

function extractSelectionFragment(page: BuilderPageModel, selectedNodeId: string | null): TemplateFragment | null {
    if (! selectedNodeId || ! page.nodes[selectedNodeId]) {
        return null;
    }

    return extractTemplateFragment(page, [selectedNodeId]);
}

function resolveFragmentInsertionTarget(
    page: BuilderPageModel,
    selectedNodeId: string | null,
    fragment: TemplateFragment
): { parentId: string | null; index: number } {
    const rootTypes = fragment.rootNodeIds
        .map((rootNodeId) => pageNodeTypeFromFragment(fragment, rootNodeId))
        .filter((nodeType): nodeType is string => nodeType !== null);
    const candidateIds = [selectedNodeId, selectedNodeId ? page.nodes[selectedNodeId]?.parentId ?? null : null]
        .filter((candidate, index, values): candidate is string => typeof candidate === 'string' && values.indexOf(candidate) === index);

    for (const candidateId of candidateIds) {
        const candidateNode = page.nodes[candidateId];

        if (! candidateNode) {
            continue;
        }

        if (rootTypes.every((rootType) => canAcceptChild(candidateNode.type, rootType))) {
            return {
                parentId: candidateId,
                index: candidateNode.childIds.length,
            };
        }
    }

    return {
        parentId: null,
        index: page.rootNodeIds.length,
    };
}

function pageNodeTypeFromFragment(fragment: TemplateFragment, rootNodeId: string): string | null {
    return fragment.nodes[rootNodeId]?.type ?? null;
}

function resolveInsertionParent(page: BuilderPageModel, selectedNodeId: string | null, widgetType: string): string | null {
    const candidates = [selectedNodeId, selectedNodeId ? page.nodes[selectedNodeId]?.parentId ?? null : null]
        .filter((candidate, index, values): candidate is string => typeof candidate === 'string' && values.indexOf(candidate) === index);

    for (const candidate of candidates) {
        const candidateNode = page.nodes[candidate];

        if (candidateNode && canAcceptChild(candidateNode.type, widgetType)) {
            return candidate;
        }
    }

    for (const rootNodeId of page.rootNodeIds) {
        const rootNode = page.nodes[rootNodeId];

        if (rootNode && canAcceptChild(rootNode.type, widgetType)) {
            return rootNodeId;
        }
    }

    return widgetType === 'section' ? null : page.rootNodeIds[0] ?? null;
}

function canAcceptChild(parentType: string, childType: string): boolean {
    const definition = getWidgetDefinition(parentType);

    if (! definition?.allowedChildren) {
        return false;
    }

    return definition.allowedChildren.includes(childType);
}