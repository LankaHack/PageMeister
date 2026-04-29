import type {
    BuilderNode,
    BuilderPageModel,
    EntityId,
    ReusableLibraryItem,
    ReusableNodeLink,
    TemplateFragment,
} from '@editor/types/pageModel';
import { clonePageModel } from '@editor/types/pageModel';
import { getWidgetDefinition } from '@editor/widgets/widgetRegistry';

export function extractTemplateFragment(page: BuilderPageModel, rootNodeIds: string[]): TemplateFragment {
    const queue = [...rootNodeIds];
    const visited = new Set<string>();
    const nodes: Record<string, BuilderNode> = {};

    while (queue.length > 0) {
        const nodeId = queue.pop();

        if (! nodeId || visited.has(nodeId)) {
            continue;
        }

        const node = page.nodes[nodeId];

        if (! node) {
            continue;
        }

        visited.add(nodeId);
        nodes[nodeId] = cloneNode(node);

        node.childIds.forEach((childId) => {
            queue.push(childId);
        });
    }

    Object.values(nodes).forEach((node) => {
        node.childIds = node.childIds.filter((childId) => visited.has(childId));
    });

    return {
        rootNodeIds: rootNodeIds.filter((rootNodeId) => visited.has(rootNodeId)),
        nodes,
    };
}

export function createPageTemplatePage(page: BuilderPageModel): BuilderPageModel {
    const templatePage = clonePageModel(page);

    templatePage.status = 'template';

    return templatePage;
}

export function insertTemplateFragment(
    page: BuilderPageModel,
    fragment: TemplateFragment,
    parentId: string | null,
    index: number,
    options: {
        lockNodes?: boolean;
        reusableSource?: ReusableNodeLink;
    } = {}
): { page: BuilderPageModel; insertedRootIds: string[] } | null {
    if (fragment.rootNodeIds.length === 0) {
        return null;
    }

    const parentNode = parentId ? page.nodes[parentId] : null;

    if (parentId !== null && ! parentNode) {
        return null;
    }

    const cloned = cloneFragment(fragment, parentId, options);

    if (cloned.rootNodeIds.length === 0) {
        return null;
    }

    for (const rootNodeId of cloned.rootNodeIds) {
        const rootNode = cloned.nodes[rootNodeId];

        if (! rootNode) {
            return null;
        }

        if (! canInsertNodeType(page, parentId, rootNode.type)) {
            return null;
        }
    }

    const nextPage = clonePageModel(page);
    nextPage.nodes = {
        ...nextPage.nodes,
        ...cloned.nodes,
    };

    if (parentId === null) {
        nextPage.rootNodeIds = insertManyAtIndex(nextPage.rootNodeIds, cloned.rootNodeIds, index);
    } else {
        const nextParent = nextPage.nodes[parentId];

        if (! nextParent) {
            return null;
        }

        nextParent.childIds = insertManyAtIndex(nextParent.childIds, cloned.rootNodeIds, index);
        nextParent.meta.updatedAt = new Date().toISOString();
    }

    touchPageMeta(nextPage);

    return {
        page: nextPage,
        insertedRootIds: cloned.rootNodeIds,
    };
}

export function applyPageTemplateToPage(currentPage: BuilderPageModel, templatePage: BuilderPageModel): BuilderPageModel {
    const now = new Date().toISOString();
    const nextPage = clonePageModel(templatePage);

    nextPage.id = currentPage.id;
    nextPage.title = currentPage.title;
    nextPage.slug = currentPage.slug;
    nextPage.status = currentPage.status;
    nextPage.meta = {
        ...currentPage.meta,
        updatedAt: now,
        revision: currentPage.meta.revision + 1,
    };

    return nextPage;
}

export function refreshLinkedGlobalComponents(
    page: BuilderPageModel,
    libraryItems: ReusableLibraryItem[]
): BuilderPageModel {
    const libraryMap = new Map(
        libraryItems
            .filter((item) => item.kind === 'global-component')
            .map((item) => [item.id, item])
    );

    let nextPage = clonePageModel(page);
    let hasChanges = false;

    Object.values(page.nodes).forEach((node) => {
        const reusableSource = node.meta.reusableSource;

        if (! reusableSource || reusableSource.kind !== 'global-component' || reusableSource.syncMode !== 'linked') {
            return;
        }

        const libraryItem = libraryMap.get(reusableSource.libraryId);
        const fragment = libraryItem?.payload.fragment;

        if (! libraryItem || ! isSingleRootFragment(fragment)) {
            return;
        }

        if (reusableSource.updatedAt && reusableSource.updatedAt === libraryItem.updatedAt) {
            return;
        }

        const refreshed = replaceLinkedSubtree(nextPage, node.id, fragment, libraryItem);

        if (refreshed) {
            nextPage = refreshed;
            hasChanges = true;
        }
    });

    return hasChanges ? nextPage : page;
}

function cloneFragment(
    fragment: TemplateFragment,
    parentId: string | null,
    options: {
        lockNodes?: boolean;
        reusableSource?: ReusableNodeLink;
    }
): TemplateFragment {
    const idMap = new Map<string, string>();
    const now = new Date().toISOString();

    Object.keys(fragment.nodes).forEach((nodeId) => {
        const node = fragment.nodes[nodeId];
        idMap.set(nodeId, createGeneratedNodeId(node?.type ?? 'node'));
    });

    const nodes: Record<string, BuilderNode> = {};
    const rootNodeIdSet = new Set(fragment.rootNodeIds);

    Object.entries(fragment.nodes).forEach(([nodeId, node]) => {
        const nextId = idMap.get(nodeId);

        if (! nextId) {
            return;
        }

        const nextNode = cloneNode(node);
        nextNode.id = nextId;
        nextNode.parentId = rootNodeIdSet.has(nodeId)
            ? parentId
            : resolveMappedId(idMap, node.parentId);
        nextNode.childIds = node.childIds.map((childId) => resolveMappedId(idMap, childId)).filter((childId): childId is string => childId !== null);
        nextNode.meta = {
            ...nextNode.meta,
            createdAt: now,
            updatedAt: now,
            locked: options.lockNodes ? true : nextNode.meta.locked,
            reusableSource: rootNodeIdSet.has(nodeId) ? options.reusableSource : undefined,
        };
        nodes[nextId] = nextNode;
    });

    return {
        rootNodeIds: fragment.rootNodeIds.map((rootNodeId) => resolveMappedId(idMap, rootNodeId)).filter((nodeId): nodeId is string => nodeId !== null),
        nodes,
    };
}

function replaceLinkedSubtree(
    page: BuilderPageModel,
    rootNodeId: string,
    fragment: TemplateFragment,
    libraryItem: ReusableLibraryItem
): BuilderPageModel | null {
    const currentRoot = page.nodes[rootNodeId];

    if (! currentRoot) {
        return null;
    }

    const templateRootId = fragment.rootNodeIds[0];
    const templateRoot = fragment.nodes[templateRootId];

    if (! templateRoot) {
        return null;
    }

    const now = new Date().toISOString();
    const nextPage = clonePageModel(page);
    const removableIds = collectSubtreeNodeIds(nextPage, rootNodeId).filter((nodeId) => nodeId !== rootNodeId);

    removableIds.forEach((nodeId) => {
        delete nextPage.nodes[nodeId];
    });

    const idMap = new Map<string, string>();
    Object.keys(fragment.nodes).forEach((nodeId) => {
        idMap.set(nodeId, nodeId === templateRootId ? rootNodeId : createGeneratedNodeId(fragment.nodes[nodeId]?.type ?? 'node'));
    });

    Object.entries(fragment.nodes).forEach(([nodeId, node]) => {
        const nextId = idMap.get(nodeId);

        if (! nextId) {
            return;
        }

        const nextNode = cloneNode(node);
        nextNode.id = nextId;
        nextNode.parentId = nodeId === templateRootId
            ? currentRoot.parentId
            : resolveMappedId(idMap, node.parentId);
        nextNode.childIds = node.childIds.map((childId) => resolveMappedId(idMap, childId)).filter((childId): childId is string => childId !== null);
        nextNode.meta = {
            ...nextNode.meta,
            createdAt: nodeId === templateRootId ? currentRoot.meta.createdAt : now,
            updatedAt: now,
            locked: true,
            reusableSource: nodeId === templateRootId
                ? {
                    kind: 'global-component',
                    libraryId: libraryItem.id,
                    syncMode: 'linked',
                    label: libraryItem.title,
                    updatedAt: libraryItem.updatedAt,
                }
                : undefined,
        };
        nextPage.nodes[nextId] = nextNode;
    });

    touchPageMeta(nextPage);

    return nextPage;
}

function isSingleRootFragment(fragment: unknown): fragment is TemplateFragment {
    return Boolean(
        fragment
        && typeof fragment === 'object'
        && Array.isArray((fragment as TemplateFragment).rootNodeIds)
        && (fragment as TemplateFragment).rootNodeIds.length === 1
        && typeof (fragment as TemplateFragment).nodes === 'object'
    );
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

        node.childIds.forEach((childId) => {
            queue.push(childId);
        });
    }

    return visited;
}

function canInsertNodeType(page: BuilderPageModel, parentId: string | null, childType: string): boolean {
    if (parentId === null) {
        return true;
    }

    const parentNode = page.nodes[parentId];
    const definition = parentNode ? getWidgetDefinition(parentNode.type) : null;

    return Boolean(definition?.allowedChildren?.includes(childType));
}

function insertManyAtIndex(items: string[], insertedItems: string[], index: number): string[] {
    const safeIndex = Math.max(0, Math.min(Math.floor(index), items.length));

    return [
        ...items.slice(0, safeIndex),
        ...insertedItems,
        ...items.slice(safeIndex),
    ];
}

function touchPageMeta(page: BuilderPageModel): void {
    const now = new Date().toISOString();
    page.meta.updatedAt = now;
    page.meta.revision += 1;
}

function resolveMappedId(idMap: Map<string, string>, nodeId: string | null): string | null {
    if (! nodeId) {
        return null;
    }

    return idMap.get(nodeId) ?? null;
}

function createGeneratedNodeId(type: string): EntityId {
    return `node_${type}_${Math.random().toString(36).slice(2, 10)}`;
}

function cloneNode(node: BuilderNode): BuilderNode {
    return JSON.parse(JSON.stringify(node)) as BuilderNode;
}
