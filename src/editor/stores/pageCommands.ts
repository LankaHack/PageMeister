import {
    clonePageModel,
    createHistorySnapshot,
    type BreakpointName,
    type BuilderEditorDocument,
    type BuilderNode,
    type BuilderNodeMeta,
    type BuilderPageModel,
    type DesignToken,
    type DesignTokenRegistry,
    type EditorSelectionState,
    type HistorySnapshot,
    type HistoryState,
    type JsonValue,
    type ReusableNodeLink,
    type StyleValue,
    type TemplateFragment,
    type TokenCollectionName,
} from '@editor/types/pageModel';
import { applyPageTemplateToPage, insertTemplateFragment } from '@editor/reusable/reusableContent';
import { createWidgetNode, getWidgetDefinition } from '@editor/widgets/widgetRegistry';

export type PageCommandType = 'addNode' | 'insertFragment' | 'replacePageTemplate' | 'moveNode' | 'updateNodeProps' | 'updateNodeStyles' | 'updateNodeMeta' | 'updateNodeVisibility' | 'deleteNode' | 'upsertDesignToken' | 'deleteDesignToken';

export type AddNodeCommand = {
    type: 'addNode';
    widgetType: string;
    parentId: string | null;
    index: number;
    label?: string;
};

export type MoveNodeCommand = {
    type: 'moveNode';
    nodeId: string;
    parentId: string | null;
    index: number;
    label?: string;
};

export type UpdateNodePropsCommand = {
    type: 'updateNodeProps';
    nodeId: string;
    changes: Record<string, JsonValue>;
    label?: string;
};

export type UpdateNodeStylesCommand = {
    type: 'updateNodeStyles';
    nodeId: string;
    breakpoint: BreakpointName;
    changes: Record<string, StyleValue | undefined>;
    label?: string;
};

export type UpdateNodeMetaCommand = {
    type: 'updateNodeMeta';
    nodeId: string;
    changes: Partial<Pick<BuilderNodeMeta, 'customName' | 'hidden' | 'locked' | 'notes'>>;
    label?: string;
};

export type UpdateNodeVisibilityCommand = {
    type: 'updateNodeVisibility';
    nodeId: string;
    breakpoint: BreakpointName;
    visible: boolean;
    label?: string;
};

export type DeleteNodeCommand = {
    type: 'deleteNode';
    nodeId: string;
    label?: string;
};

export type InsertFragmentCommand = {
    type: 'insertFragment';
    fragment: TemplateFragment;
    parentId: string | null;
    index: number;
    lockNodes?: boolean;
    reusableSource?: ReusableNodeLink;
    label?: string;
};

export type ReplacePageTemplateCommand = {
    type: 'replacePageTemplate';
    templatePage: BuilderPageModel;
    label?: string;
};

export type UpsertDesignTokenCommand = {
    type: 'upsertDesignToken';
    collection: TokenCollectionName;
    tokenId: string;
    token: DesignToken;
    label?: string;
};

export type DeleteDesignTokenCommand = {
    type: 'deleteDesignToken';
    collection: TokenCollectionName;
    tokenId: string;
    label?: string;
};

export type PageCommand =
    | AddNodeCommand
    | InsertFragmentCommand
    | ReplacePageTemplateCommand
    | MoveNodeCommand
    | UpdateNodePropsCommand
    | UpdateNodeStylesCommand
    | UpdateNodeMetaCommand
    | UpdateNodeVisibilityCommand
    | DeleteNodeCommand
    | UpsertDesignTokenCommand
    | DeleteDesignTokenCommand;

export type PageHistoryEntry = {
    id: string;
    label: string;
    createdAt: string;
    commandType?: string;
    source: HistorySnapshot['source'];
    state: 'past' | 'current' | 'future';
    isUndoTarget: boolean;
    isRedoTarget: boolean;
};

type CommandResult = {
    page: BuilderPageModel;
    selectedNodeId: string | null;
    label: string;
    statusMessage?: string;
};

export function executePageCommand(document: BuilderEditorDocument, command: PageCommand): BuilderEditorDocument | null {
    const result = applyCommand(document.page, document.selection, command);

    if (! result) {
        return null;
    }

    const previousCurrent = syncSnapshotWithPage(document.history.current, document.page);
    const nextSnapshot = createHistorySnapshot(result.page, result.label, 'command', command.type);

    return {
        ...document,
        dirty: true,
        page: result.page,
        history: {
            current: nextSnapshot,
            past: [...document.history.past, previousCurrent],
            future: [],
        },
        selection: {
            ...document.selection,
            selectedNodeId: normalizeSelectedNodeId(result.selectedNodeId, result.page),
        },
    };
}

export function undoPageCommand(document: BuilderEditorDocument): BuilderEditorDocument | null {
    if (document.history.past.length === 0) {
        return null;
    }

    const past = [...document.history.past];
    const nextCurrent = past.pop();

    if (! nextCurrent) {
        return null;
    }

    const currentSnapshot = syncSnapshotWithPage(document.history.current, document.page);
    const nextPage = clonePageModel(nextCurrent.page);

    return {
        ...document,
        dirty: true,
        page: nextPage,
        history: {
            current: nextCurrent,
            past,
            future: [...document.history.future, currentSnapshot],
        },
        selection: {
            ...document.selection,
            selectedNodeId: normalizeSelectedNodeId(document.selection.selectedNodeId, nextPage),
        },
    };
}

export function redoPageCommand(document: BuilderEditorDocument): BuilderEditorDocument | null {
    if (document.history.future.length === 0) {
        return null;
    }

    const future = [...document.history.future];
    const nextCurrent = future.pop();

    if (! nextCurrent) {
        return null;
    }

    const currentSnapshot = syncSnapshotWithPage(document.history.current, document.page);
    const nextPage = clonePageModel(nextCurrent.page);

    return {
        ...document,
        dirty: true,
        page: nextPage,
        history: {
            current: nextCurrent,
            past: [...document.history.past, currentSnapshot],
            future,
        },
        selection: {
            ...document.selection,
            selectedNodeId: normalizeSelectedNodeId(document.selection.selectedNodeId, nextPage),
        },
    };
}

export function syncHistoryWithPage(history: HistoryState, page: BuilderPageModel): HistoryState {
    return {
        ...history,
        current: syncSnapshotWithPage(history.current, page),
    };
}

export function getPageHistoryEntries(history: HistoryState): PageHistoryEntry[] {
    const undoTargetId = history.past[history.past.length - 1]?.id;
    const redoTargetId = history.future[history.future.length - 1]?.id;

    return [
        ...history.future.slice().reverse().map((snapshot) => toHistoryEntry(snapshot, 'future', snapshot.id === redoTargetId, false)),
        toHistoryEntry(history.current, 'current', false, false),
        ...history.past.slice().reverse().map((snapshot) => toHistoryEntry(snapshot, 'past', false, snapshot.id === undoTargetId)),
    ];
}

function toHistoryEntry(
    snapshot: HistorySnapshot,
    state: PageHistoryEntry['state'],
    isRedoTarget: boolean,
    isUndoTarget: boolean
): PageHistoryEntry {
    return {
        id: snapshot.id,
        label: snapshot.label,
        createdAt: snapshot.createdAt,
        commandType: snapshot.commandType,
        source: snapshot.source,
        state,
        isRedoTarget,
        isUndoTarget,
    };
}

function syncSnapshotWithPage(snapshot: HistorySnapshot, page: BuilderPageModel): HistorySnapshot {
    return {
        ...snapshot,
        page: clonePageModel(page),
    };
}

function applyCommand(
    page: BuilderPageModel,
    selection: EditorSelectionState,
    command: PageCommand
): CommandResult | null {
    switch (command.type) {
        case 'addNode':
            return addNode(page, command);
        case 'insertFragment':
            return insertFragment(page, command);
        case 'replacePageTemplate':
            return replacePageTemplate(page, command);
        case 'moveNode':
            return moveNode(page, command);
        case 'updateNodeProps':
            return updateNodeProps(page, command);
        case 'updateNodeStyles':
            return updateNodeStyles(page, command);
        case 'updateNodeMeta':
            return updateNodeMeta(page, command);
        case 'updateNodeVisibility':
            return updateNodeVisibility(page, command);
        case 'deleteNode':
            return deleteNode(page, selection, command);
        case 'upsertDesignToken':
            return upsertDesignToken(page, selection, command);
        case 'deleteDesignToken':
            return deleteDesignToken(page, selection, command);
        default:
            return null;
    }
}

function insertFragment(page: BuilderPageModel, command: InsertFragmentCommand): CommandResult | null {
    const inserted = insertTemplateFragment(page, command.fragment, command.parentId, command.index, {
        lockNodes: command.lockNodes,
        reusableSource: command.reusableSource,
    });

    if (! inserted) {
        return null;
    }

    return {
        page: inserted.page,
        selectedNodeId: inserted.insertedRootIds[0] ?? null,
        label: command.label ?? 'Vorlage eingefuegt',
        statusMessage: command.label ?? 'Vorlage eingefuegt',
    };
}

function replacePageTemplate(page: BuilderPageModel, command: ReplacePageTemplateCommand): CommandResult {
    const nextPage = applyPageTemplateToPage(page, command.templatePage);

    return {
        page: nextPage,
        selectedNodeId: nextPage.rootNodeIds[0] ?? null,
        label: command.label ?? 'Seitenvorlage angewendet',
        statusMessage: command.label ?? 'Seitenvorlage angewendet',
    };
}

function addNode(page: BuilderPageModel, command: AddNodeCommand): CommandResult | null {
    const definition = getWidgetDefinition(command.widgetType);

    if (! definition) {
        return null;
    }

    const target = resolveNormalizedInsertionTarget(page, command.parentId, command.index, command.widgetType);

    if (! target) {
        return null;
    }

    const nodeId = createNodeId(command.widgetType);
    const nextNode = createWidgetNode(command.widgetType, nodeId, target.parentId);
    const now = nextNode.meta.createdAt;
    const nextMeta = nextPageMeta(page, now);

    if (target.parentId === null) {
        return {
            page: {
                ...page,
                rootNodeIds: insertAtIndex(page.rootNodeIds, nodeId, target.index),
                meta: nextMeta,
                nodes: {
                    ...page.nodes,
                    [nodeId]: nextNode,
                },
            },
            selectedNodeId: nodeId,
            label: command.label ?? `${definition.title} eingefuegt`,
            statusMessage: `${definition.title} eingefuegt`,
        };
    }

    const parentNode = page.nodes[target.parentId];

    if (! parentNode || parentNode.meta.locked) {
        return null;
    }

    return {
        page: {
            ...page,
            meta: nextMeta,
            nodes: {
                ...page.nodes,
                [target.parentId]: {
                    ...parentNode,
                    childIds: insertAtIndex(parentNode.childIds, nodeId, target.index),
                    meta: {
                        ...parentNode.meta,
                        updatedAt: now,
                    },
                },
                [nodeId]: nextNode,
            },
        },
        selectedNodeId: nodeId,
        label: command.label ?? `${definition.title} eingefuegt`,
        statusMessage: `${definition.title} eingefuegt`,
    };
}

function moveNode(page: BuilderPageModel, command: MoveNodeCommand): CommandResult | null {
    const movingNode = page.nodes[command.nodeId];

    if (! movingNode || movingNode.meta.locked || command.parentId === command.nodeId) {
        return null;
    }

    if (movingNode.parentId !== null) {
        const sourceParentNode = page.nodes[movingNode.parentId];

        if (! sourceParentNode || sourceParentNode.meta.locked) {
            return null;
        }
    }

    if (command.parentId !== null && isNodeInsideSubtree(page, command.parentId, command.nodeId)) {
        return null;
    }

    const target = resolveNormalizedInsertionTarget(page, command.parentId, command.index, movingNode.type);

    if (! target) {
        return null;
    }

    if (target.parentId !== null) {
        const targetParentNode = page.nodes[target.parentId];

        if (! targetParentNode || targetParentNode.meta.locked) {
            return null;
        }
    }

    const sourceParentId = movingNode.parentId;
    const sourceSiblings = sourceParentId === null
        ? page.rootNodeIds
        : page.nodes[sourceParentId]?.childIds;

    if (! sourceSiblings) {
        return null;
    }

    const sourceIndex = sourceSiblings.indexOf(command.nodeId);

    if (sourceIndex < 0) {
        return null;
    }

    const sameParent = sourceParentId === target.parentId;
    const sourceWithoutNode = sourceSiblings.filter((candidateId) => candidateId !== command.nodeId);
    const targetSiblings = sameParent
        ? sourceWithoutNode
        : target.parentId === null
            ? page.rootNodeIds.filter((candidateId) => candidateId !== command.nodeId)
            : page.nodes[target.parentId]?.childIds.filter((candidateId) => candidateId !== command.nodeId);

    if (! targetSiblings) {
        return null;
    }

    const normalizedTargetIndex = sameParent && target.index > sourceIndex
        ? target.index - 1
        : target.index;
    const safeTargetIndex = clampIndex(normalizedTargetIndex, targetSiblings.length);
    const nextTargetSiblings = insertAtIndex(targetSiblings, command.nodeId, safeTargetIndex);

    if (sameParent && sourceSiblings.every((candidateId, index) => nextTargetSiblings[index] === candidateId)) {
        return null;
    }

    const now = new Date().toISOString();
    const nextNodes: BuilderPageModel['nodes'] = {
        ...page.nodes,
        [command.nodeId]: {
            ...movingNode,
            parentId: target.parentId,
            meta: {
                ...movingNode.meta,
                updatedAt: now,
            },
        },
    };
    let nextRootNodeIds = page.rootNodeIds;

    if (sameParent) {
        if (target.parentId === null) {
            nextRootNodeIds = nextTargetSiblings;
        } else {
            const parentNode = page.nodes[target.parentId];

            if (! parentNode) {
                return null;
            }

            nextNodes[target.parentId] = {
                ...parentNode,
                childIds: nextTargetSiblings,
                meta: {
                    ...parentNode.meta,
                    updatedAt: now,
                },
            };
        }
    } else {
        if (sourceParentId === null) {
            nextRootNodeIds = sourceWithoutNode;
        } else {
            const sourceParentNode = page.nodes[sourceParentId];

            if (! sourceParentNode) {
                return null;
            }

            nextNodes[sourceParentId] = {
                ...sourceParentNode,
                childIds: sourceWithoutNode,
                meta: {
                    ...sourceParentNode.meta,
                    updatedAt: now,
                },
            };
        }

        if (target.parentId === null) {
            nextRootNodeIds = nextTargetSiblings;
        } else {
            const targetParentNode = page.nodes[target.parentId];

            if (! targetParentNode) {
                return null;
            }

            nextNodes[target.parentId] = {
                ...targetParentNode,
                childIds: nextTargetSiblings,
                meta: {
                    ...targetParentNode.meta,
                    updatedAt: now,
                },
            };
        }
    }

    return {
        page: {
            ...page,
            rootNodeIds: nextRootNodeIds,
            meta: nextPageMeta(page, now),
            nodes: nextNodes,
        },
        selectedNodeId: command.nodeId,
        label: command.label ?? `${resolveNodeLabel(movingNode)} verschoben`,
        statusMessage: `${resolveNodeLabel(movingNode)} verschoben`,
    };
}

function updateNodeProps(page: BuilderPageModel, command: UpdateNodePropsCommand): CommandResult | null {
    const targetNode = page.nodes[command.nodeId];

    if (! targetNode || targetNode.meta.locked) {
        return null;
    }

    const hasChanges = Object.entries(command.changes).some(([key, value]) => !isEqualValue(targetNode.props[key], value));

    if (! hasChanges) {
        return null;
    }

    const now = new Date().toISOString();
    const changedKeys = Object.keys(command.changes);

    return {
        page: {
            ...page,
            meta: nextPageMeta(page, now),
            nodes: {
                ...page.nodes,
                [command.nodeId]: {
                    ...targetNode,
                    props: {
                        ...targetNode.props,
                        ...command.changes,
                    },
                    meta: {
                        ...targetNode.meta,
                        updatedAt: now,
                    },
                },
            },
        },
        selectedNodeId: command.nodeId,
        label: command.label ?? buildPropertyLabel(resolveNodeLabel(targetNode), changedKeys),
    };
}

function updateNodeStyles(page: BuilderPageModel, command: UpdateNodeStylesCommand): CommandResult | null {
    const targetNode = page.nodes[command.nodeId];

    if (! targetNode || targetNode.meta.locked) {
        return null;
    }

    const currentStyles = targetNode.styles[command.breakpoint];
    const nextBreakpointStyles = { ...currentStyles };
    let hasChanges = false;

    for (const [key, value] of Object.entries(command.changes)) {
        if (value === undefined) {
            if (key in nextBreakpointStyles) {
                delete nextBreakpointStyles[key];
                hasChanges = true;
            }

            continue;
        }

        if (! isEqualValue(currentStyles[key], value)) {
            nextBreakpointStyles[key] = value;
            hasChanges = true;
        }
    }

    if (! hasChanges) {
        return null;
    }

    const now = new Date().toISOString();
    const changedKeys = Object.keys(command.changes);

    return {
        page: {
            ...page,
            meta: nextPageMeta(page, now),
            nodes: {
                ...page.nodes,
                [command.nodeId]: {
                    ...targetNode,
                    styles: {
                        ...targetNode.styles,
                        [command.breakpoint]: nextBreakpointStyles,
                    },
                    meta: {
                        ...targetNode.meta,
                        updatedAt: now,
                    },
                },
            },
        },
        selectedNodeId: command.nodeId,
        label: command.label ?? buildStyleLabel(resolveNodeLabel(targetNode), command.breakpoint, changedKeys),
    };
}

function updateNodeMeta(page: BuilderPageModel, command: UpdateNodeMetaCommand): CommandResult | null {
    const targetNode = page.nodes[command.nodeId];

    if (! targetNode) {
        return null;
    }

    const metaChanges = normalizeNodeMetaChanges(command.changes);
    const changedKeys = Object.keys(metaChanges) as Array<keyof typeof metaChanges>;

    if (changedKeys.length === 0) {
        return null;
    }

    const hasChanges = changedKeys.some((key) => !isEqualValue(targetNode.meta[key], metaChanges[key]));

    if (! hasChanges) {
        return null;
    }

    const now = new Date().toISOString();

    return {
        page: {
            ...page,
            meta: nextPageMeta(page, now),
            nodes: {
                ...page.nodes,
                [command.nodeId]: {
                    ...targetNode,
                    meta: {
                        ...targetNode.meta,
                        ...metaChanges,
                        updatedAt: now,
                    },
                },
            },
        },
        selectedNodeId: command.nodeId,
        label: command.label ?? buildMetaLabel(resolveNodeLabel(targetNode), metaChanges),
    };
}

function updateNodeVisibility(page: BuilderPageModel, command: UpdateNodeVisibilityCommand): CommandResult | null {
    const targetNode = page.nodes[command.nodeId];

    if (! targetNode || targetNode.meta.locked) {
        return null;
    }

    if (targetNode.visibility[command.breakpoint] === command.visible) {
        return null;
    }

    const now = new Date().toISOString();

    return {
        page: {
            ...page,
            meta: nextPageMeta(page, now),
            nodes: {
                ...page.nodes,
                [command.nodeId]: {
                    ...targetNode,
                    visibility: {
                        ...targetNode.visibility,
                        [command.breakpoint]: command.visible,
                    },
                    meta: {
                        ...targetNode.meta,
                        updatedAt: now,
                    },
                },
            },
        },
        selectedNodeId: command.nodeId,
        label: command.label ?? buildVisibilityLabel(resolveNodeLabel(targetNode), command.breakpoint, command.visible),
    };
}

function deleteNode(
    page: BuilderPageModel,
    selection: EditorSelectionState,
    command: DeleteNodeCommand
): CommandResult | null {
    const targetNode = page.nodes[command.nodeId];

    if (! targetNode || targetNode.meta.locked) {
        return null;
    }

    if (targetNode.parentId !== null) {
        const parentNode = page.nodes[targetNode.parentId];

        if (! parentNode || parentNode.meta.locked) {
            return null;
        }
    }

    const subtreeIds = collectSubtreeNodeIds(page, command.nodeId);
    const siblingIds = targetNode.parentId === null
        ? page.rootNodeIds
        : page.nodes[targetNode.parentId]?.childIds;

    if (! siblingIds) {
        return null;
    }

    const targetIndex = siblingIds.indexOf(command.nodeId);
    const nextSelectionCandidate = siblingIds[targetIndex + 1] ?? siblingIds[targetIndex - 1] ?? targetNode.parentId ?? null;
    const now = new Date().toISOString();
    const nextNodes = { ...page.nodes };

    for (const subtreeId of subtreeIds) {
        delete nextNodes[subtreeId];
    }

    let nextRootNodeIds = page.rootNodeIds;

    if (targetNode.parentId === null) {
        nextRootNodeIds = page.rootNodeIds.filter((nodeId) => nodeId !== command.nodeId);
    } else {
        const parentNode = page.nodes[targetNode.parentId];

        if (! parentNode) {
            return null;
        }

        nextNodes[targetNode.parentId] = {
            ...parentNode,
            childIds: parentNode.childIds.filter((nodeId) => nodeId !== command.nodeId),
            meta: {
                ...parentNode.meta,
                updatedAt: now,
            },
        };
    }

    const nextPage: BuilderPageModel = {
        ...page,
        rootNodeIds: nextRootNodeIds,
        meta: nextPageMeta(page, now),
        nodes: nextNodes,
    };

    return {
        page: nextPage,
        selectedNodeId: selection.selectedNodeId === command.nodeId ? nextSelectionCandidate : selection.selectedNodeId,
        label: command.label ?? `${resolveNodeLabel(targetNode)} entfernt`,
        statusMessage: `${resolveNodeLabel(targetNode)} entfernt`,
    };
}

function buildPropertyLabel(nodeLabel: string, changedKeys: string[]): string {
    return changedKeys.length === 1
        ? `${nodeLabel}: ${changedKeys[0]} aktualisiert`
        : `${nodeLabel}: ${changedKeys.length} Eigenschaften aktualisiert`;
}

function buildStyleLabel(nodeLabel: string, breakpoint: BreakpointName, changedKeys: string[]): string {
    return changedKeys.length === 1
        ? `${nodeLabel}: ${changedKeys[0]} auf ${breakpoint} aktualisiert`
        : `${nodeLabel}: ${changedKeys.length} Styles auf ${breakpoint} aktualisiert`;
}

function buildMetaLabel(
    nodeLabel: string,
    changes: Partial<Pick<BuilderNodeMeta, 'customName' | 'hidden' | 'locked' | 'notes'>>
): string {
    const changedKeys = Object.keys(changes);

    if (changedKeys.length === 1 && Object.prototype.hasOwnProperty.call(changes, 'customName')) {
        return `${nodeLabel} umbenannt`;
    }

    if (changedKeys.length === 1 && typeof changes.hidden === 'boolean') {
        return changes.hidden ? `${nodeLabel} ausgeblendet` : `${nodeLabel} eingeblendet`;
    }

    if (changedKeys.length === 1 && typeof changes.locked === 'boolean') {
        return changes.locked ? `${nodeLabel} gesperrt` : `${nodeLabel} entsperrt`;
    }

    return `${nodeLabel}: Metadaten aktualisiert`;
}

function buildVisibilityLabel(nodeLabel: string, breakpoint: BreakpointName, visible: boolean): string {
    return visible
        ? `${nodeLabel} auf ${breakpoint} eingeblendet`
        : `${nodeLabel} auf ${breakpoint} ausgeblendet`;
}

function upsertDesignToken(
    page: BuilderPageModel,
    selection: EditorSelectionState,
    command: UpsertDesignTokenCommand
): CommandResult | null {
    const collectionTokens = page.designTokens[command.collection] ?? {};
    const previous = collectionTokens[command.tokenId];
    const now = new Date().toISOString();

    const nextToken: DesignToken = {
        ...command.token,
        id: command.tokenId,
        meta: {
            ...command.token.meta,
            createdAt: previous?.meta.createdAt ?? command.token.meta.createdAt ?? now,
            updatedAt: now,
        },
    };

    const nextTokens: DesignTokenRegistry = {
        ...page.designTokens,
        [command.collection]: {
            ...collectionTokens,
            [command.tokenId]: nextToken,
        },
    };

    const verb = previous ? 'aktualisiert' : 'angelegt';

    return {
        page: {
            ...page,
            designTokens: nextTokens,
            meta: nextPageMeta(page, now),
        },
        selectedNodeId: selection.selectedNodeId,
        label: command.label ?? `Token "${nextToken.label}" ${verb}`,
    };
}

function deleteDesignToken(
    page: BuilderPageModel,
    selection: EditorSelectionState,
    command: DeleteDesignTokenCommand
): CommandResult | null {
    const collectionTokens = page.designTokens[command.collection];

    if (! collectionTokens || ! collectionTokens[command.tokenId]) {
        return null;
    }

    const removed = collectionTokens[command.tokenId];
    const { [command.tokenId]: _omit, ...remaining } = collectionTokens;
    void _omit;

    const nextTokens: DesignTokenRegistry = {
        ...page.designTokens,
        [command.collection]: remaining,
    };
    const now = new Date().toISOString();

    return {
        page: {
            ...page,
            designTokens: nextTokens,
            meta: nextPageMeta(page, now),
        },
        selectedNodeId: selection.selectedNodeId,
        label: command.label ?? `Token "${removed.label}" entfernt`,
    };
}

function normalizeNodeMetaChanges(
    changes: Partial<Pick<BuilderNodeMeta, 'customName' | 'hidden' | 'locked' | 'notes'>>
): Partial<Pick<BuilderNodeMeta, 'customName' | 'hidden' | 'locked' | 'notes'>> {
    const next: Partial<Pick<BuilderNodeMeta, 'customName' | 'hidden' | 'locked' | 'notes'>> = {};

    if (Object.prototype.hasOwnProperty.call(changes, 'customName')) {
        next.customName = normalizeCustomName(changes.customName);
    }

    if (typeof changes.hidden === 'boolean') {
        next.hidden = changes.hidden;
    }

    if (typeof changes.locked === 'boolean') {
        next.locked = changes.locked;
    }

    if (Object.prototype.hasOwnProperty.call(changes, 'notes')) {
        next.notes = changes.notes;
    }

    return next;
}

function normalizeCustomName(value: string | undefined): string | undefined {
    const normalized = (value ?? '').trim();

    return normalized === '' ? undefined : normalized;
}

function resolveNodeLabel(node: BuilderNode): string {
    return node.meta.customName || node.label || node.type;
}

function nextPageMeta(page: BuilderPageModel, now: string): BuilderPageModel['meta'] {
    return {
        ...page.meta,
        updatedAt: now,
        revision: page.meta.revision + 1,
    };
}

function normalizeSelectedNodeId(nodeId: string | null, page: BuilderPageModel): string | null {
    if (nodeId && page.nodes[nodeId]) {
        return nodeId;
    }

    return page.rootNodeIds[0] ?? null;
}

function createNodeId(widgetType: string): string {
    return `node_${widgetType}_${Math.random().toString(36).slice(2, 10)}`;
}

function resolveNormalizedInsertionTarget(
    page: BuilderPageModel,
    parentId: string | null,
    index: number,
    childType: string
): { parentId: string | null; index: number } | null {
    if (parentId === null) {
        return {
            parentId: null,
            index: clampIndex(index, page.rootNodeIds.length),
        };
    }

    const parentNode = page.nodes[parentId];

    if (! parentNode || ! canAcceptChild(parentNode.type, childType)) {
        return null;
    }

    return {
        parentId,
        index: clampIndex(index, parentNode.childIds.length),
    };
}

function canAcceptChild(parentType: string, childType: string): boolean {
    const definition = getWidgetDefinition(parentType);

    if (! definition?.allowedChildren) {
        return false;
    }

    return definition.allowedChildren.includes(childType);
}

function collectSubtreeNodeIds(page: BuilderPageModel, rootNodeId: string): string[] {
    const queue = [rootNodeId];
    const visited: string[] = [];

    while (queue.length > 0) {
        const nodeId = queue.pop();

        if (! nodeId) {
            continue;
        }

        visited.push(nodeId);

        const node = page.nodes[nodeId];

        if (! node) {
            continue;
        }

        for (const childId of node.childIds) {
            queue.push(childId);
        }
    }

    return visited;
}

function insertAtIndex(nodeIds: string[], nodeId: string, index: number): string[] {
    return [
        ...nodeIds.slice(0, index),
        nodeId,
        ...nodeIds.slice(index),
    ];
}

function clampIndex(index: number, maxLength: number): number {
    if (! Number.isFinite(index)) {
        return maxLength;
    }

    if (index < 0) {
        return 0;
    }

    if (index > maxLength) {
        return maxLength;
    }

    return Math.floor(index);
}

function isNodeInsideSubtree(page: BuilderPageModel, nodeId: string, subtreeRootId: string): boolean {
    let currentParentId = page.nodes[nodeId]?.parentId ?? null;

    while (currentParentId !== null) {
        if (currentParentId === subtreeRootId) {
            return true;
        }

        currentParentId = page.nodes[currentParentId]?.parentId ?? null;
    }

    return false;
}

function isEqualValue(left: unknown, right: unknown): boolean {
    return JSON.stringify(left) === JSON.stringify(right);
}