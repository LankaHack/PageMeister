import {
    memo,
    useCallback,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
    type CSSProperties,
    type DragEvent,
    type ReactNode,
} from 'react';

import { IconBlocks, IconImport, IconWand } from '@components/icons/Icons';
import { tokensToCssVariables } from '@editor/design-system/designTokens';
import { DND_MIME_TYPE, parseDragPayload, serializeDragPayload, type DragPayload } from '@editor/dnd/dragPayload';
import { isVisibleAtBreakpoint } from '@editor/responsive/responsiveEngine';
import type { BuilderNode, BuilderPageModel } from '@editor/types/pageModel';
import { getWidgetDefinition } from '@editor/widgets/widgetRegistry';
import type { Viewport } from '@stores/editorStore';

type CanvasProps = {
    viewport: Viewport;
    wireframeMode: boolean;
    page: BuilderPageModel;
    selectedNodeId: string | null;
    onSelectNode: (nodeId: string) => void;
    onOpenImport: () => void;
    onInsertWidget: (widgetType: string) => void;
    onInsertWidgetAt: (widgetType: string, targetParentId: string | null, targetIndex: number) => void;
    onMoveNode: (nodeId: string, targetParentId: string | null, targetIndex: number) => void;
};

export function Canvas({
    viewport,
    wireframeMode,
    page,
    selectedNodeId,
    onSelectNode,
    onOpenImport,
    onInsertWidget,
    onInsertWidgetAt,
    onMoveNode,
}: CanvasProps): JSX.Element {
    const [activeDropKey, setActiveDropKey] = useState<string | null>(null);
    const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
    const frameRef = useRef<HTMLDivElement | null>(null);

    const rootNodes = useMemo(() => (
        page.rootNodeIds
            .map((rootNodeId) => page.nodes[rootNodeId])
            .filter((node): node is BuilderNode => Boolean(node) && ! node.meta.hidden && isVisibleAtBreakpoint(node.visibility, viewport))
    ), [page, viewport]);

    const selectedNode = selectedNodeId ? page.nodes[selectedNodeId] ?? null : null;
    const selectionLabel = selectedNode ? buildSelectionLabel(selectedNode) : null;

    const tokenStyle = useMemo<CSSProperties>(
        () => tokensToCssVariables(page.designTokens) as CSSProperties,
        [page.designTokens]
    );

    const handleDragEnd = useCallback((): void => {
        setActiveDropKey(null);
        setDraggingNodeId(null);
    }, []);

    const handleDragOverTarget = useCallback((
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
    }, [page]);

    const handleDropZoneLeave = useCallback((event: DragEvent<HTMLElement>): void => {
        const nextTarget = event.relatedTarget;

        if (nextTarget instanceof Node && event.currentTarget.contains(nextTarget)) {
            return;
        }

        setActiveDropKey(null);
    }, []);

    const handleDropToTarget = useCallback((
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
    }, [onInsertWidgetAt, onMoveNode, page]);

    const handleNodeDragStart = useCallback((event: DragEvent<HTMLElement>, node: BuilderNode): void => {
        event.stopPropagation();
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData(DND_MIME_TYPE, serializeDragPayload({
            kind: 'existing-node',
            nodeId: node.id,
            nodeType: node.type,
        }));
        event.dataTransfer.setData('text/plain', node.type);
        setDraggingNodeId(node.id);
    }, []);

    const renderedTree = useMemo(() => {
        if (rootNodes.length === 0) {
            return (
                <CanvasPlaceholder
                    onOpenImport={onOpenImport}
                    onInsertWidget={onInsertWidget}
                    isActive={activeDropKey === buildDropKey(null, 0)}
                    onDropToRoot={(event) => handleDropToTarget(event, null, 0)}
                    onDragOverRoot={(event) => handleDragOverTarget(event, null, 0)}
                    onDropZoneLeave={handleDropZoneLeave}
                />
            );
        }

        return (
            <div className="pm-canvas__surface">
                <CanvasDropList
                    parentId={null}
                    nodes={rootNodes}
                    page={page}
                    viewport={viewport}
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
        );
    }, [
        activeDropKey,
        draggingNodeId,
        handleDragEnd,
        handleDragOverTarget,
        handleDropToTarget,
        handleDropZoneLeave,
        handleNodeDragStart,
        onInsertWidget,
        onOpenImport,
        onSelectNode,
        page,
        rootNodes,
        viewport,
    ]);

    return (
        <section className="pm-canvas" aria-label="Editor-Canvas">
            <div
                ref={frameRef}
                className={`pm-canvas__frame${wireframeMode ? ' is-wireframe' : ''}`}
                data-viewport={viewport}
                data-render-mode={wireframeMode ? 'wireframe' : 'visual'}
                style={tokenStyle}
            >
                {renderedTree}
                <SelectionOverlay
                    frameRef={frameRef}
                    selectedNodeId={selectedNodeId}
                    label={selectionLabel}
                    layoutVersion={`${page.meta.updatedAt}:${viewport}:${wireframeMode ? 'wireframe' : 'visual'}`}
                />
            </div>
        </section>
    );
}

const CanvasNode = memo(function CanvasNode({
    node,
    page,
    viewport,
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
                className={`pm-node-frame${draggingNodeId === node.id ? ' is-dragging' : ''}`}
                data-node-id={node.id}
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
            className={`pm-node-frame${draggingNodeId === node.id ? ' is-dragging' : ''}`}
            data-node-id={node.id}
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
            aria-pressed="false"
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
                isSelected: false,
                children,
            })}
        </article>
    );
});

function CanvasDropList({
    parentId,
    nodes,
    page,
    viewport,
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
    onOpenImport,
    onInsertWidget,
    isActive,
    onDropToRoot,
    onDragOverRoot,
    onDropZoneLeave,
}: {
    onOpenImport: () => void;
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
                <button type="button" className="pm-btn pm-btn--soft pm-btn--lg" onClick={onOpenImport}>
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

const SelectionOverlay = memo(function SelectionOverlay({
    frameRef,
    selectedNodeId,
    label,
    layoutVersion,
}: {
    frameRef: React.RefObject<HTMLDivElement | null>;
    selectedNodeId: string | null;
    label: string | null;
    layoutVersion: string;
}): JSX.Element | null {
    const [box, setBox] = useState<{ top: number; left: number; width: number; height: number } | null>(null);

    useLayoutEffect(() => {
        const frame = frameRef.current;

        if (! frame || ! selectedNodeId) {
            setBox(null);

            return;
        }

        let rafId: number | null = null;
        let observedNode: HTMLElement | null = null;
        const resizeObserver = new ResizeObserver(() => {
            queueMeasure();
        });
        const measure = (): void => {
            const currentFrame = frameRef.current;

            if (! currentFrame || ! selectedNodeId) {
                setBox(null);

                return;
            }

            const escapedId = typeof window.CSS !== 'undefined' && typeof window.CSS.escape === 'function'
                ? window.CSS.escape(selectedNodeId)
                : selectedNodeId.replace(/"/g, '\\"');
            const selectedElement = currentFrame.querySelector<HTMLElement>(`[data-node-id="${escapedId}"]`);

            if (! selectedElement) {
                setBox(null);

                return;
            }

            if (observedNode !== selectedElement) {
                if (observedNode) {
                    resizeObserver.unobserve(observedNode);
                }

                observedNode = selectedElement;
                resizeObserver.observe(selectedElement);
            }

            const frameRect = currentFrame.getBoundingClientRect();
            const targetRect = selectedElement.getBoundingClientRect();
            setBox({
                top: targetRect.top - frameRect.top,
                left: targetRect.left - frameRect.left,
                width: targetRect.width,
                height: targetRect.height,
            });
        };
        const queueMeasure = (): void => {
            if (rafId !== null) {
                window.cancelAnimationFrame(rafId);
            }

            rafId = window.requestAnimationFrame(() => {
                measure();
            });
        };

        resizeObserver.observe(frame);
        queueMeasure();

        const scrollContainer = frame.closest('.pm-canvas');

        scrollContainer?.addEventListener('scroll', queueMeasure, { passive: true });
        window.addEventListener('resize', queueMeasure, { passive: true });

        return () => {
            if (rafId !== null) {
                window.cancelAnimationFrame(rafId);
            }

            scrollContainer?.removeEventListener('scroll', queueMeasure);
            window.removeEventListener('resize', queueMeasure);
            resizeObserver.disconnect();
        };
    }, [frameRef, selectedNodeId, layoutVersion]);

    if (! selectedNodeId || ! box) {
        return null;
    }

    return (
        <div
            key={selectedNodeId}
            className="pm-selection-overlay"
            style={{
                top: `${box.top}px`,
                left: `${box.left}px`,
                width: `${box.width}px`,
                height: `${box.height}px`,
            }}
            aria-hidden="true"
        >
            {label && <span className="pm-selection-overlay__label">{label}</span>}
        </div>
    );
});

function buildSelectionLabel(node: BuilderNode): string {
    const definition = getWidgetDefinition(node.type);
    const widgetTitle = definition?.title ?? node.type;
    const nodeName = node.meta.customName || node.label;

    return `${widgetTitle} · ${nodeName}`;
}