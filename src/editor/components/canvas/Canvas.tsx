import { useMemo, useState, type CSSProperties, type DragEvent, type ReactNode } from 'react';

import { IconBlocks, IconImport, IconWand } from '@components/icons/Icons';
import { tokensToCssVariables } from '@editor/design-system/designTokens';
import { DND_MIME_TYPE, parseDragPayload, serializeDragPayload, type DragPayload } from '@editor/dnd/dragPayload';
import { isVisibleAtBreakpoint } from '@editor/responsive/responsiveEngine';
import type { BuilderNode, BuilderPageModel } from '@editor/types/pageModel';
import { getWidgetDefinition } from '@editor/widgets/widgetRegistry';
import type { Viewport } from '@stores/editorStore';

type CanvasProps = {
    viewport: Viewport;
    page: BuilderPageModel;
    selectedNodeId: string | null;
    onSelectNode: (nodeId: string) => void;
    onInsertWidget: (widgetType: string) => void;
    onInsertWidgetAt: (widgetType: string, targetParentId: string | null, targetIndex: number) => void;
    onMoveNode: (nodeId: string, targetParentId: string | null, targetIndex: number) => void;
};

export function Canvas({
    viewport,
    page,
    selectedNodeId,
    onSelectNode,
    onInsertWidget,
    onInsertWidgetAt,
    onMoveNode,
}: CanvasProps): JSX.Element {
    const [activeDropKey, setActiveDropKey] = useState<string | null>(null);
    const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);

    const rootNodes = useMemo(() => (
        page.rootNodeIds
            .map((rootNodeId) => page.nodes[rootNodeId])
            .filter((node): node is BuilderNode => Boolean(node) && ! node.meta.hidden && isVisibleAtBreakpoint(node.visibility, viewport))
    ), [page, viewport]);

    const tokenStyle = useMemo<CSSProperties>(
        () => tokensToCssVariables(page.designTokens) as CSSProperties,
        [page.designTokens]
    );

    const handleDragEnd = (): void => {
        setActiveDropKey(null);
        setDraggingNodeId(null);
    };

    const handleDragOverTarget = (
        event: DragEvent<HTMLElement>,
        parentId: string | null,
        index: number
    ): void => {
        const payload = readDragPayload(event);

        if (! payload || ! canDropPayload(page, payload, parentId)) {
            event.dataTransfer.dropEffect = 'none';

            return;
        }

        event.preventDefault();
        event.dataTransfer.dropEffect = payload.kind === 'new-widget' ? 'copy' : 'move';
        setActiveDropKey(buildDropKey(parentId, index));
    };

    const handleDropZoneLeave = (event: DragEvent<HTMLElement>): void => {
        const nextTarget = event.relatedTarget;

        if (nextTarget instanceof Node && event.currentTarget.contains(nextTarget)) {
            return;
        }

        setActiveDropKey(null);
    };

    const handleDropToTarget = (
        event: DragEvent<HTMLElement>,
        parentId: string | null,
        index: number
    ): void => {
        const payload = readDragPayload(event);

        event.preventDefault();
        event.stopPropagation();
        setActiveDropKey(null);

        if (! payload || ! canDropPayload(page, payload, parentId)) {
            return;
        }

        if (payload.kind === 'new-widget') {
            onInsertWidgetAt(payload.widgetType, parentId, index);

            return;
        }

        onMoveNode(payload.nodeId, parentId, index);
    };

    const handleNodeDragStart = (event: DragEvent<HTMLElement>, node: BuilderNode): void => {
        event.stopPropagation();
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData(DND_MIME_TYPE, serializeDragPayload({
            kind: 'existing-node',
            nodeId: node.id,
            nodeType: node.type,
        }));
        event.dataTransfer.setData('text/plain', node.type);
        setDraggingNodeId(node.id);
    };

    return (
        <section className="pm-canvas" aria-label="Editor-Canvas">
            <div className="pm-canvas__frame" data-viewport={viewport} style={tokenStyle}>
                {rootNodes.length === 0 ? (
                    <CanvasPlaceholder
                        onInsertWidget={onInsertWidget}
                        isActive={activeDropKey === buildDropKey(null, 0)}
                        onDropToRoot={(event) => handleDropToTarget(event, null, 0)}
                        onDragOverRoot={(event) => handleDragOverTarget(event, null, 0)}
                        onDropZoneLeave={handleDropZoneLeave}
                    />
                ) : (
                    <div className="pm-canvas__surface">
                        <CanvasDropList
                            parentId={null}
                            nodes={rootNodes}
                            page={page}
                            viewport={viewport}
                            selectedNodeId={selectedNodeId}
                            activeDropKey={activeDropKey}
                            draggingNodeId={draggingNodeId}
                            onSelectNode={onSelectNode}
                            onDropToTarget={handleDropToTarget}
                            onDragOverTarget={handleDragOverTarget}
                            onDropZoneLeave={handleDropZoneLeave}
                            onNodeDragStart={handleNodeDragStart}
                            onNodeDragEnd={handleDragEnd}
                        />
                    </div>
                )}
            </div>
        </section>
    );
}

function CanvasNode({
    node,
    page,
    viewport,
    selectedNodeId,
    activeDropKey,
    draggingNodeId,
    onSelectNode,
    onDropToTarget,
    onDragOverTarget,
    onDropZoneLeave,
    onNodeDragStart,
    onNodeDragEnd,
}: {
    node: BuilderNode;
    page: BuilderPageModel;
    viewport: Viewport;
    selectedNodeId: string | null;
    activeDropKey: string | null;
    draggingNodeId: string | null;
    onSelectNode: (nodeId: string) => void;
    onDropToTarget: (event: DragEvent<HTMLElement>, parentId: string | null, index: number) => void;
    onDragOverTarget: (event: DragEvent<HTMLElement>, parentId: string | null, index: number) => void;
    onDropZoneLeave: (event: DragEvent<HTMLElement>) => void;
    onNodeDragStart: (event: DragEvent<HTMLElement>, node: BuilderNode) => void;
    onNodeDragEnd: () => void;
}): JSX.Element {
    const definition = getWidgetDefinition(node.type);
    const childNodes = node.childIds
        .map((childId) => page.nodes[childId])
        .filter((childNode): childNode is BuilderNode => Boolean(childNode) && ! childNode.meta.hidden && isVisibleAtBreakpoint(childNode.visibility, viewport));

    const canHaveChildren = Boolean(definition?.allowedChildren?.length);
    const children: ReactNode = canHaveChildren
        ? (
            <CanvasDropList
                parentId={node.id}
                nodes={childNodes}
                page={page}
                viewport={viewport}
                selectedNodeId={selectedNodeId}
                activeDropKey={activeDropKey}
                draggingNodeId={draggingNodeId}
                onSelectNode={onSelectNode}
                onDropToTarget={onDropToTarget}
                onDragOverTarget={onDragOverTarget}
                onDropZoneLeave={onDropZoneLeave}
                onNodeDragStart={onNodeDragStart}
                onNodeDragEnd={onNodeDragEnd}
            />
        )
        : null;

    if (! definition) {
        return (
            <article
                className={`pm-node-frame${selectedNodeId === node.id ? ' is-selected' : ''}${draggingNodeId === node.id ? ' is-dragging' : ''}`}
                onClick={() => onSelectNode(node.id)}
                draggable
                onDragStart={(event) => onNodeDragStart(event, node)}
                onDragEnd={onNodeDragEnd}
            >
                <div className="pm-widget pm-widget--unsupported">
                    <div className="pm-widget__label">Unbekanntes Widget</div>
                    <code>{node.type}</code>
                </div>
            </article>
        );
    }

    const isLocked = node.meta.locked;

    return (
        <article
            className={`pm-node-frame${selectedNodeId === node.id ? ' is-selected' : ''}${draggingNodeId === node.id ? ' is-dragging' : ''}`}
            onClick={(event) => {
                event.stopPropagation();
                onSelectNode(node.id);
            }}
            onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    event.stopPropagation();
                    onSelectNode(node.id);
                }
            }}
            role="button"
            tabIndex={0}
            aria-pressed={selectedNodeId === node.id}
            aria-label={`${definition.title} auswaehlen`}
            draggable={! isLocked}
            onDragStart={(event) => {
                if (isLocked) {
                    event.preventDefault();

                    return;
                }

                onNodeDragStart(event, node);
            }}
            onDragEnd={onNodeDragEnd}
        >
            {definition.renderEditor({
                node,
                viewport,
                isSelected: selectedNodeId === node.id,
                children,
            })}
        </article>
    );
}

function CanvasDropList({
    parentId,
    nodes,
    page,
    viewport,
    selectedNodeId,
    activeDropKey,
    draggingNodeId,
    onSelectNode,
    onDropToTarget,
    onDragOverTarget,
    onDropZoneLeave,
    onNodeDragStart,
    onNodeDragEnd,
}: {
    parentId: string | null;
    nodes: BuilderNode[];
    page: BuilderPageModel;
    viewport: Viewport;
    selectedNodeId: string | null;
    activeDropKey: string | null;
    draggingNodeId: string | null;
    onSelectNode: (nodeId: string) => void;
    onDropToTarget: (event: DragEvent<HTMLElement>, parentId: string | null, index: number) => void;
    onDragOverTarget: (event: DragEvent<HTMLElement>, parentId: string | null, index: number) => void;
    onDropZoneLeave: (event: DragEvent<HTMLElement>) => void;
    onNodeDragStart: (event: DragEvent<HTMLElement>, node: BuilderNode) => void;
    onNodeDragEnd: () => void;
}): JSX.Element {
    const isEmpty = nodes.length === 0;

    return (
        <div className={`pm-drop-list${isEmpty ? ' pm-drop-list--empty' : ''}`}>
            <DropZone
                parentId={parentId}
                index={0}
                isActive={activeDropKey === buildDropKey(parentId, 0)}
                onDropToTarget={onDropToTarget}
                onDragOverTarget={onDragOverTarget}
                onDropZoneLeave={onDropZoneLeave}
            />

            {isEmpty && <div className="pm-widget__empty">Leerer Bereich. Ziehe ein Widget hierhin.</div>}

            {nodes.map((node, index) => (
                <div key={node.id}>
                    <CanvasNode
                        node={node}
                        page={page}
                        viewport={viewport}
                        selectedNodeId={selectedNodeId}
                        activeDropKey={activeDropKey}
                        draggingNodeId={draggingNodeId}
                        onSelectNode={onSelectNode}
                        onDropToTarget={onDropToTarget}
                        onDragOverTarget={onDragOverTarget}
                        onDropZoneLeave={onDropZoneLeave}
                        onNodeDragStart={onNodeDragStart}
                        onNodeDragEnd={onNodeDragEnd}
                    />
                    <DropZone
                        parentId={parentId}
                        index={index + 1}
                        isActive={activeDropKey === buildDropKey(parentId, index + 1)}
                        onDropToTarget={onDropToTarget}
                        onDragOverTarget={onDragOverTarget}
                        onDropZoneLeave={onDropZoneLeave}
                    />
                </div>
            ))}
        </div>
    );
}

function DropZone({
    parentId,
    index,
    isActive,
    onDropToTarget,
    onDragOverTarget,
    onDropZoneLeave,
}: {
    parentId: string | null;
    index: number;
    isActive: boolean;
    onDropToTarget: (event: DragEvent<HTMLElement>, parentId: string | null, index: number) => void;
    onDragOverTarget: (event: DragEvent<HTMLElement>, parentId: string | null, index: number) => void;
    onDropZoneLeave: (event: DragEvent<HTMLElement>) => void;
}): JSX.Element {
    return (
        <div
            className={`pm-drop-zone${isActive ? ' is-active' : ''}`}
            data-parent-id={parentId ?? 'root'}
            data-index={index}
            onDrop={(event) => onDropToTarget(event, parentId, index)}
            onDragOver={(event) => onDragOverTarget(event, parentId, index)}
            onDragLeave={onDropZoneLeave}
        />
    );
}

function CanvasPlaceholder({
    onInsertWidget,
    isActive,
    onDropToRoot,
    onDragOverRoot,
    onDropZoneLeave,
}: {
    onInsertWidget: (widgetType: string) => void;
    isActive: boolean;
    onDropToRoot: (event: DragEvent<HTMLElement>) => void;
    onDragOverRoot: (event: DragEvent<HTMLElement>) => void;
    onDropZoneLeave: (event: DragEvent<HTMLElement>) => void;
}): JSX.Element {
    return (
        <div
            className={`pm-canvas__placeholder${isActive ? ' is-drop-active' : ''}`}
            onDrop={onDropToRoot}
            onDragOver={onDragOverRoot}
            onDragLeave={onDropZoneLeave}
        >
            <span className="pm-canvas__placeholder-icon" aria-hidden="true">
                <IconWand size={26} />
            </span>
            <h2 className="pm-canvas__placeholder-title">Beginne mit einem leeren Canvas</h2>
            <p className="pm-canvas__placeholder-text">
                Ziehe ein Element aus der Bibliothek, waehle eine Vorlage oder importiere bestehendes HTML.
                PageMeister verwandelt deine Inhalte in ein sauberes, portables Seitenmodell.
            </p>
            <div className="pm-canvas__placeholder-actions">
                <button
                    type="button"
                    className="pm-btn pm-btn--primary pm-btn--lg"
                    onClick={() => onInsertWidget('section')}
                >
                    <IconBlocks /> Element einfuegen
                </button>
                <button type="button" className="pm-btn pm-btn--soft pm-btn--lg">
                    <IconImport /> HTML importieren
                </button>
            </div>
        </div>
    );
}

function buildDropKey(parentId: string | null, index: number): string {
    return `${parentId ?? 'root'}:${index}`;
}

function readDragPayload(event: DragEvent<HTMLElement>): DragPayload | null {
    const rawPayload = event.dataTransfer.getData(DND_MIME_TYPE);

    if (rawPayload === '') {
        return null;
    }

    return parseDragPayload(rawPayload);
}

function canDropPayload(page: BuilderPageModel, payload: DragPayload, parentId: string | null): boolean {
    const childType = payload.kind === 'new-widget' ? payload.widgetType : payload.nodeType;

    if (! canParentAcceptType(page, parentId, childType)) {
        return false;
    }

    if (parentId !== null && page.nodes[parentId]?.meta.locked) {
        return false;
    }

    if (payload.kind === 'existing-node') {
        const movingNode = page.nodes[payload.nodeId];

        if (! movingNode || movingNode.meta.locked) {
            return false;
        }

        if (movingNode.parentId !== null && page.nodes[movingNode.parentId]?.meta.locked) {
            return false;
        }

        if (parentId === payload.nodeId) {
            return false;
        }

        if (parentId !== null && isNodeInsideSubtree(page, parentId, payload.nodeId)) {
            return false;
        }
    }

    return true;
}

function canParentAcceptType(page: BuilderPageModel, parentId: string | null, childType: string): boolean {
    if (parentId === null) {
        return true;
    }

    const parentNode = page.nodes[parentId];

    if (! parentNode) {
        return false;
    }

    if (parentNode.meta.locked) {
        return false;
    }

    const parentDefinition = getWidgetDefinition(parentNode.type);

    if (! parentDefinition?.allowedChildren) {
        return false;
    }

    return parentDefinition.allowedChildren.includes(childType);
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