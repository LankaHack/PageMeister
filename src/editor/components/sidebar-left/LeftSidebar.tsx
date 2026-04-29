import { useMemo, useState, type DragEvent, type KeyboardEvent } from 'react';

import {
    IconBlocks,
    IconChevronDown,
    IconComponents,
    IconEdit,
    IconEye,
    IconEyeOff,
    IconLayers,
    IconLock,
    IconSearch,
    IconTemplate,
    IconUnlock,
} from '@components/icons/Icons';
import { DND_MIME_TYPE, parseDragPayload, serializeDragPayload, type DragPayload } from '@editor/dnd/dragPayload';
import type { BuilderNode, BuilderPageModel, ReusableLibraryItem, ReusableLibraryScope } from '@editor/types/pageModel';
import { getWidgetCategories, getWidgetDefinition, getWidgetDefinitions, type WidgetDefinition } from '@editor/widgets/widgetRegistry';

type SidebarTab = 'elements' | 'navigator' | 'templates' | 'globals';

type LeftSidebarProps = {
    page: BuilderPageModel;
    libraryItems: ReusableLibraryItem[];
    isLibraryLoading: boolean;
    libraryErrorMessage: string | null;
    selectedNodeId: string | null;
    onSelectNode: (nodeId: string) => void;
    onRenameNode: (nodeId: string, name: string) => void;
    onSetNodeHidden: (nodeId: string, hidden: boolean) => void;
    onSetNodeLocked: (nodeId: string, locked: boolean) => void;
    onInsertWidget: (widgetType: string) => void;
    onInsertWidgetAt: (widgetType: string, targetParentId: string | null, targetIndex: number) => void;
    onMoveNode: (nodeId: string, targetParentId: string | null, targetIndex: number) => void;
    onCreatePageTemplate: (title: string, description?: string, scope?: ReusableLibraryScope) => Promise<boolean>;
    onCreateSectionTemplateFromSelection: (title: string, description?: string, scope?: ReusableLibraryScope) => Promise<boolean>;
    onCreateGlobalComponentFromSelection: (title: string, description?: string, scope?: ReusableLibraryScope) => Promise<boolean>;
    onApplyPageTemplate: (itemId: string) => void;
    onInsertSectionTemplate: (itemId: string) => void;
    onInsertGlobalComponent: (itemId: string, syncMode: 'detached' | 'linked') => void;
};

const LIBRARY_SCOPE_LABELS: Record<ReusableLibraryScope, string> = {
    personal: 'Persoenlich',
    team: 'Team',
    system: 'System',
};

const TABS: Array<{ id: SidebarTab; label: string; Icon: typeof IconBlocks }> = [
    { id: 'elements', label: 'Elemente', Icon: IconBlocks },
    { id: 'navigator', label: 'Navigator', Icon: IconLayers },
    { id: 'templates', label: 'Vorlagen', Icon: IconTemplate },
    { id: 'globals', label: 'Komponenten', Icon: IconComponents },
];

export function LeftSidebar({
    page,
    libraryItems,
    isLibraryLoading,
    libraryErrorMessage,
    selectedNodeId,
    onSelectNode,
    onRenameNode,
    onSetNodeHidden,
    onSetNodeLocked,
    onInsertWidget,
    onInsertWidgetAt,
    onMoveNode,
    onCreatePageTemplate,
    onCreateSectionTemplateFromSelection,
    onCreateGlobalComponentFromSelection,
    onApplyPageTemplate,
    onInsertSectionTemplate,
    onInsertGlobalComponent,
}: LeftSidebarProps): JSX.Element {
    const [activeTab, setActiveTab] = useState<SidebarTab>('elements');
    const [query, setQuery] = useState<string>('');

    const filteredGroups = useMemo(() => {
        const filterTerm = query.trim().toLowerCase();
        const widgets = getWidgetDefinitions().filter((widget) => {
            if (filterTerm === '') {
                return true;
            }

            return `${widget.title} ${widget.description} ${(widget.keywords ?? []).join(' ')}`.toLowerCase().includes(filterTerm);
        });

        const categories = getWidgetCategories();

        return categories
            .map((category) => ({
                title: category.label,
                items: widgets.filter((widget) => widget.category === category.id),
            }))
            .filter((group) => group.items.length > 0);
    }, [query]);

    return (
        <aside className="pm-sidebar pm-sidebar--left" aria-label="Bibliothek und Struktur">
            <div className="pm-sidebar__tabs" role="tablist" aria-label="Linke Seitenleiste">
                {TABS.map(({ id, label, Icon }) => (
                    <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={activeTab === id}
                        className="pm-sidebar__tab"
                        onClick={() => setActiveTab(id)}
                    >
                        <Icon size={14} />
                        {label}
                    </button>
                ))}
            </div>

            <div className="pm-sidebar__search">
                <label className="pm-search">
                    <span className="pm-search__icon"><IconSearch size={14} /></span>
                    <input
                        type="search"
                        className="pm-search__input"
                        placeholder={activeTab === 'navigator' ? 'Knoten suchen…' : 'Bibliothek durchsuchen…'}
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        aria-label="Seitenleiste durchsuchen"
                    />
                </label>
            </div>

            <div className="pm-sidebar__body" role="tabpanel" key={activeTab}>
                {activeTab === 'elements' && (
                    <ElementsPanel groups={filteredGroups} hasQuery={query.trim() !== ''} onInsertWidget={onInsertWidget} />
                )}
                {activeTab === 'navigator' && (
                    <NavigatorPanel
                        page={page}
                        selectedNodeId={selectedNodeId}
                        filter={query}
                        onSelectNode={onSelectNode}
                        onRenameNode={onRenameNode}
                        onSetNodeHidden={onSetNodeHidden}
                        onSetNodeLocked={onSetNodeLocked}
                        onInsertWidgetAt={onInsertWidgetAt}
                        onMoveNode={onMoveNode}
                    />
                )}
                {activeTab === 'templates' && (
                    <TemplatesPanel
                        items={libraryItems}
                        filter={query}
                        selectedNodeId={selectedNodeId}
                        isLoading={isLibraryLoading}
                        errorMessage={libraryErrorMessage}
                        onCreatePageTemplate={onCreatePageTemplate}
                        onCreateSectionTemplateFromSelection={onCreateSectionTemplateFromSelection}
                        onApplyPageTemplate={onApplyPageTemplate}
                        onInsertSectionTemplate={onInsertSectionTemplate}
                    />
                )}
                {activeTab === 'globals' && (
                    <GlobalsPanel
                        items={libraryItems}
                        filter={query}
                        selectedNodeId={selectedNodeId}
                        isLoading={isLibraryLoading}
                        errorMessage={libraryErrorMessage}
                        onCreateGlobalComponentFromSelection={onCreateGlobalComponentFromSelection}
                        onInsertGlobalComponent={onInsertGlobalComponent}
                    />
                )}
            </div>
        </aside>
    );
}

function ElementsPanel({
    groups,
    hasQuery,
    onInsertWidget,
}: {
    groups: Array<{ title: string; items: WidgetDefinition[] }>;
    hasQuery: boolean;
    onInsertWidget: (widgetType: string) => void;
}): JSX.Element {
    if (groups.length === 0) {
        return (
            <div className="pm-empty-state pm-empty-state--compact">
                <span className="pm-empty-state__icon" aria-hidden="true"><IconBlocks size={20} /></span>
                <h4 className="pm-empty-state__title">{hasQuery ? 'Nichts gefunden' : 'Bibliothek leer'}</h4>
                <p className="pm-empty-state__text">
                    {hasQuery
                        ? 'Kein Widget passt zu deiner Suche. Versuche einen anderen Begriff.'
                        : 'Sobald Widgets registriert sind, erscheinen sie hier kategorisiert.'}
                </p>
            </div>
        );
    }

    return (
        <>
            {groups.map((group) => (
                <section key={group.title}>
                    <h3 className="pm-sidebar__section-title">{group.title}</h3>
                    <div className="pm-element-grid">
                        {group.items.map((widget) => {
                            const Icon = widget.icon ?? IconBlocks;

                            return (
                                <button
                                    key={widget.type}
                                    type="button"
                                    className="pm-element-card"
                                    onClick={() => onInsertWidget(widget.type)}
                                    draggable
                                    onDragStart={(event) => startWidgetDrag(event, widget.type)}
                                >
                                    <span className="pm-element-card__icon"><Icon size={16} /></span>
                                    <span className="pm-element-card__label">{widget.title}</span>
                                    <span className="pm-element-card__hint">{widget.description}</span>
                                </button>
                            );
                        })}
                    </div>
                </section>
            ))}
        </>
    );
}

function NavigatorPanel({
    page,
    selectedNodeId,
    filter,
    onSelectNode,
    onRenameNode,
    onSetNodeHidden,
    onSetNodeLocked,
    onInsertWidgetAt,
    onMoveNode,
}: {
    page: BuilderPageModel;
    selectedNodeId: string | null;
    filter: string;
    onSelectNode: (nodeId: string) => void;
    onRenameNode: (nodeId: string, name: string) => void;
    onSetNodeHidden: (nodeId: string, hidden: boolean) => void;
    onSetNodeLocked: (nodeId: string, locked: boolean) => void;
    onInsertWidgetAt: (widgetType: string, targetParentId: string | null, targetIndex: number) => void;
    onMoveNode: (nodeId: string, targetParentId: string | null, targetIndex: number) => void;
}): JSX.Element {
    const [collapsedNodeIds, setCollapsedNodeIds] = useState<Record<string, boolean>>({});
    const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
    const [draftName, setDraftName] = useState<string>('');
    const [activeDropKey, setActiveDropKey] = useState<string | null>(null);
    const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);

    const filterTerm = filter.trim().toLowerCase();
    const isFiltering = filterTerm !== '';

    const rootNodes = page.rootNodeIds
        .map((rootNodeId) => page.nodes[rootNodeId])
        .filter((node): node is BuilderNode => Boolean(node));

    const nodeMatchesFilter = (node: BuilderNode): boolean => {
        if (! isFiltering) {
            return true;
        }

        const ownLabel = `${node.meta.customName || node.label || node.type} ${node.type}`.toLowerCase();

        if (ownLabel.includes(filterTerm)) {
            return true;
        }

        return node.childIds.some((childId) => {
            const childNode = page.nodes[childId];

            return childNode ? nodeMatchesFilter(childNode) : false;
        });
    };

    const visibleRootNodes = rootNodes.filter((node) => nodeMatchesFilter(node));

    const toggleCollapse = (nodeId: string): void => {
        setCollapsedNodeIds((previousState) => ({
            ...previousState,
            [nodeId]: ! previousState[nodeId],
        }));
    };

    const startRename = (node: BuilderNode): void => {
        setEditingNodeId(node.id);
        setDraftName(node.meta.customName || node.label || node.type);
    };

    const cancelRename = (): void => {
        setEditingNodeId(null);
        setDraftName('');
    };

    const commitRename = (): void => {
        if (! editingNodeId) {
            return;
        }

        onRenameNode(editingNodeId, draftName);
        setEditingNodeId(null);
        setDraftName('');
    };

    const handleDropZoneLeave = (event: DragEvent<HTMLElement>): void => {
        const nextTarget = event.relatedTarget;

        if (nextTarget instanceof Node && event.currentTarget.contains(nextTarget)) {
            return;
        }

        setActiveDropKey(null);
    };

    const handleDragEnd = (): void => {
        setActiveDropKey(null);
        setDraggingNodeId(null);
    };

    const handleDragOverTarget = (event: DragEvent<HTMLElement>, parentId: string | null, index: number): void => {
        if (isFiltering) {
            return;
        }

        const payload = readDragPayload(event);

        if (! payload || ! canDropPayload(page, payload, parentId)) {
            event.dataTransfer.dropEffect = 'none';

            return;
        }

        event.preventDefault();
        event.dataTransfer.dropEffect = payload.kind === 'new-widget' ? 'copy' : 'move';
        setActiveDropKey(buildDropKey(parentId, index));
    };

    const handleDropToTarget = (event: DragEvent<HTMLElement>, parentId: string | null, index: number): void => {
        if (isFiltering) {
            return;
        }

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

    const handleDragOverNode = (event: DragEvent<HTMLDivElement>, node: BuilderNode): void => {
        if (isFiltering) {
            return;
        }

        const payload = readDragPayload(event);

        if (! payload || ! canDropPayload(page, payload, node.id)) {
            event.dataTransfer.dropEffect = 'none';

            return;
        }

        event.preventDefault();
        event.stopPropagation();
        event.dataTransfer.dropEffect = payload.kind === 'new-widget' ? 'copy' : 'move';
        setActiveDropKey(buildNestDropKey(node.id));
    };

    const handleDropToNode = (event: DragEvent<HTMLDivElement>, node: BuilderNode): void => {
        if (isFiltering) {
            return;
        }

        const payload = readDragPayload(event);

        event.preventDefault();
        event.stopPropagation();
        setActiveDropKey(null);

        if (! payload || ! canDropPayload(page, payload, node.id)) {
            return;
        }

        const insertionIndex = node.childIds.length;

        if (payload.kind === 'new-widget') {
            onInsertWidgetAt(payload.widgetType, node.id, insertionIndex);

            return;
        }

        onMoveNode(payload.nodeId, node.id, insertionIndex);
    };

    const renderTreeNodes = (nodes: BuilderNode[], parentId: string | null): JSX.Element[] => {
        const renderedNodes = nodes.filter((node) => nodeMatchesFilter(node));

        return renderedNodes.map((node, index) => {
            const childNodes = node.childIds
                .map((childId) => page.nodes[childId])
                .filter((childNode): childNode is BuilderNode => Boolean(childNode));
            const visibleChildren = childNodes.filter((childNode) => nodeMatchesFilter(childNode));
            const hasChildren = visibleChildren.length > 0;
            const isCollapsed = collapsedNodeIds[node.id] ?? false;
            const isEditing = editingNodeId === node.id;
            const canDrag = ! isFiltering && ! node.meta.locked;

            return (
                <div className="pm-tree__node" key={node.id}>
                    {! isFiltering && (
                        <NavigatorDropZone
                            parentId={parentId}
                            index={index}
                            isActive={activeDropKey === buildDropKey(parentId, index)}
                            onDropToTarget={handleDropToTarget}
                            onDragOverTarget={handleDragOverTarget}
                            onDropZoneLeave={handleDropZoneLeave}
                        />
                    )}

                    <div
                        className={`pm-tree__item${selectedNodeId === node.id ? ' is-selected' : ''}${node.meta.hidden ? ' is-hidden' : ''}${node.meta.locked ? ' is-locked' : ''}${draggingNodeId === node.id ? ' is-dragging' : ''}${activeDropKey === buildNestDropKey(node.id) ? ' is-drop-target' : ''}`}
                        onClick={() => onSelectNode(node.id)}
                        draggable={canDrag}
                        onDragStart={(event) => {
                            startNodeDrag(event, node);
                            setDraggingNodeId(node.id);
                        }}
                        onDragEnd={handleDragEnd}
                        onDragOver={(event) => handleDragOverNode(event, node)}
                        onDrop={(event) => handleDropToNode(event, node)}
                        onDragLeave={handleDropZoneLeave}
                    >
                        <button
                            type="button"
                            className="pm-tree__chevron"
                            aria-label={hasChildren ? (isCollapsed ? 'Knoten ausklappen' : 'Knoten einklappen') : 'Kein Unterknoten'}
                            onClick={(event) => {
                                event.stopPropagation();

                                if (hasChildren) {
                                    toggleCollapse(node.id);
                                }
                            }}
                            disabled={! hasChildren}
                        >
                            {hasChildren ? <IconChevronDown size={12} className={isCollapsed ? 'is-collapsed' : ''} /> : null}
                        </button>

                        <div className="pm-tree__content">
                            {isEditing ? (
                                <input
                                    autoFocus
                                    type="text"
                                    value={draftName}
                                    className="pm-tree__rename-input"
                                    onClick={(event) => event.stopPropagation()}
                                    onChange={(event) => setDraftName(event.target.value)}
                                    onBlur={commitRename}
                                    onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
                                        if (event.key === 'Enter') {
                                            event.preventDefault();
                                            commitRename();

                                            return;
                                        }

                                        if (event.key === 'Escape') {
                                            event.preventDefault();
                                            cancelRename();
                                        }
                                    }}
                                />
                            ) : (
                                <button
                                    type="button"
                                    className="pm-tree__label"
                                    onClick={(event) => {
                                        event.stopPropagation();
                                        onSelectNode(node.id);
                                    }}
                                    onDoubleClick={(event) => {
                                        event.stopPropagation();
                                        startRename(node);
                                    }}
                                >
                                    {node.meta.customName || node.label}
                                </button>
                            )}

                            <span className="pm-tree__meta">{node.type}</span>
                        </div>

                        <div className="pm-tree__actions" role="group" aria-label="Knotenaktionen">
                            <button
                                type="button"
                                className="pm-tree__action-btn"
                                aria-label="Umbenennen"
                                title="Umbenennen"
                                onClick={(event) => {
                                    event.stopPropagation();
                                    startRename(node);
                                }}
                            >
                                <IconEdit size={14} />
                            </button>
                            <button
                                type="button"
                                className="pm-tree__action-btn"
                                aria-label={node.meta.hidden ? 'Einblenden' : 'Ausblenden'}
                                title={node.meta.hidden ? 'Einblenden' : 'Ausblenden'}
                                onClick={(event) => {
                                    event.stopPropagation();
                                    onSetNodeHidden(node.id, ! node.meta.hidden);
                                }}
                            >
                                {node.meta.hidden ? <IconEyeOff size={14} /> : <IconEye size={14} />}
                            </button>
                            <button
                                type="button"
                                className="pm-tree__action-btn"
                                aria-label={node.meta.locked ? 'Entsperren' : 'Sperren'}
                                title={node.meta.locked ? 'Entsperren' : 'Sperren'}
                                onClick={(event) => {
                                    event.stopPropagation();
                                    onSetNodeLocked(node.id, ! node.meta.locked);
                                }}
                            >
                                {node.meta.locked ? <IconLock size={14} /> : <IconUnlock size={14} />}
                            </button>
                        </div>
                    </div>

                    {hasChildren && ! isCollapsed && (
                        <div className="pm-tree__children">
                            {renderTreeNodes(visibleChildren, node.id)}
                            {! isFiltering && (
                                <NavigatorDropZone
                                    parentId={node.id}
                                    index={visibleChildren.length}
                                    isActive={activeDropKey === buildDropKey(node.id, visibleChildren.length)}
                                    onDropToTarget={handleDropToTarget}
                                    onDragOverTarget={handleDragOverTarget}
                                    onDropZoneLeave={handleDropZoneLeave}
                                />
                            )}
                        </div>
                    )}
                </div>
            );
        });
    };

    return (
        <div className="pm-tree" aria-label="Seitenstruktur">
            {isFiltering && (
                <p className="pm-tree__filter-hint">Filter aktiv: Drag-and-Drop ist waehrend der Suche deaktiviert.</p>
            )}

            {visibleRootNodes.length === 0 ? (
                <div className="pm-tree__empty">
                    {! isFiltering && (
                        <NavigatorDropZone
                            parentId={null}
                            index={0}
                            isActive={activeDropKey === buildDropKey(null, 0)}
                            onDropToTarget={handleDropToTarget}
                            onDragOverTarget={handleDragOverTarget}
                            onDropZoneLeave={handleDropZoneLeave}
                        />
                    )}
                    <div className="pm-empty-state pm-empty-state--compact">
                        <span className="pm-empty-state__icon" aria-hidden="true"><IconLayers size={20} /></span>
                        <h4 className="pm-empty-state__title">
                            {isFiltering ? 'Keine Treffer' : 'Seite ist leer'}
                        </h4>
                        <p className="pm-empty-state__text">
                            {isFiltering
                                ? 'Kein Knoten entspricht deinem Filter.'
                                : 'Ziehe ein Element aus der Bibliothek in den Canvas, um die Struktur aufzubauen.'}
                        </p>
                    </div>
                </div>
            ) : (
                <>
                    {renderTreeNodes(visibleRootNodes, null)}
                    {! isFiltering && (
                        <NavigatorDropZone
                            parentId={null}
                            index={visibleRootNodes.length}
                            isActive={activeDropKey === buildDropKey(null, visibleRootNodes.length)}
                            onDropToTarget={handleDropToTarget}
                            onDragOverTarget={handleDragOverTarget}
                            onDropZoneLeave={handleDropZoneLeave}
                        />
                    )}
                </>
            )}
        </div>
    );
}

function NavigatorDropZone({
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
            className={`pm-tree__drop-zone${isActive ? ' is-active' : ''}`}
            data-parent-id={parentId ?? 'root'}
            data-index={index}
            onDrop={(event) => onDropToTarget(event, parentId, index)}
            onDragOver={(event) => onDragOverTarget(event, parentId, index)}
            onDragLeave={onDropZoneLeave}
        />
    );
}

function TemplatesPanel({
    items,
    filter,
    selectedNodeId,
    isLoading,
    errorMessage,
    onCreatePageTemplate,
    onCreateSectionTemplateFromSelection,
    onApplyPageTemplate,
    onInsertSectionTemplate,
}: {
    items: ReusableLibraryItem[];
    filter: string;
    selectedNodeId: string | null;
    isLoading: boolean;
    errorMessage: string | null;
    onCreatePageTemplate: (title: string, description?: string, scope?: ReusableLibraryScope) => Promise<boolean>;
    onCreateSectionTemplateFromSelection: (title: string, description?: string, scope?: ReusableLibraryScope) => Promise<boolean>;
    onApplyPageTemplate: (itemId: string) => void;
    onInsertSectionTemplate: (itemId: string) => void;
}): JSX.Element {
    const pageTemplates = filterLibraryItems(items, 'page-template', filter);
    const sectionTemplates = filterLibraryItems(items, 'section-template', filter);

    return (
        <div style={{ display: 'grid', gap: '16px', paddingBottom: '16px' }}>
            <LibraryCreateCard
                title="Aktuelle Seite als Vorlage"
                description="Speichert Struktur, Tokens und Inhalte als komplette Seitenvorlage."
                actionLabel="Seitenvorlage speichern"
                onSubmit={onCreatePageTemplate}
            />
            <LibraryCreateCard
                title="Auswahl als Abschnittsvorlage"
                description="Speichert den aktuell markierten Knoten inklusive Unterstruktur als wiederverwendbaren Abschnitt."
                actionLabel="Abschnitt speichern"
                disabled={selectedNodeId === null}
                disabledReason="Waehle im Navigator oder auf der Canvas einen Abschnitt aus."
                onSubmit={onCreateSectionTemplateFromSelection}
            />
            <LibrarySection
                title="Seitenvorlagen"
                emptyMessage="Noch keine Seitenvorlagen vorhanden."
                items={pageTemplates}
                isLoading={isLoading}
                errorMessage={errorMessage}
                renderActions={(item) => (
                    <button type="button" className="pm-btn pm-btn--ghost" onClick={() => onApplyPageTemplate(item.id)}>
                        Anwenden
                    </button>
                )}
            />
            <LibrarySection
                title="Abschnittsvorlagen"
                emptyMessage="Noch keine Abschnittsvorlagen vorhanden."
                items={sectionTemplates}
                isLoading={isLoading}
                errorMessage={errorMessage}
                renderActions={(item) => (
                    <button type="button" className="pm-btn pm-btn--ghost" onClick={() => onInsertSectionTemplate(item.id)}>
                        Einfuegen
                    </button>
                )}
            />
        </div>
    );
}

function GlobalsPanel({
    items,
    filter,
    selectedNodeId,
    isLoading,
    errorMessage,
    onCreateGlobalComponentFromSelection,
    onInsertGlobalComponent,
}: {
    items: ReusableLibraryItem[];
    filter: string;
    selectedNodeId: string | null;
    isLoading: boolean;
    errorMessage: string | null;
    onCreateGlobalComponentFromSelection: (title: string, description?: string, scope?: ReusableLibraryScope) => Promise<boolean>;
    onInsertGlobalComponent: (itemId: string, syncMode: 'detached' | 'linked') => void;
}): JSX.Element {
    const globalComponents = filterLibraryItems(items, 'global-component', filter);

    return (
        <div style={{ display: 'grid', gap: '16px', paddingBottom: '16px' }}>
            <LibraryCreateCard
                title="Auswahl als globale Komponente"
                description="Speichert den markierten Knoten fuer spaetere lokale Kopien oder verlinkte Instanzen."
                actionLabel="Komponente speichern"
                disabled={selectedNodeId === null}
                disabledReason="Waehle einen Knoten aus, um eine globale Komponente anzulegen."
                onSubmit={onCreateGlobalComponentFromSelection}
            />
            <LibrarySection
                title="Globale Komponenten"
                emptyMessage="Noch keine globalen Komponenten vorhanden."
                items={globalComponents}
                isLoading={isLoading}
                errorMessage={errorMessage}
                renderActions={(item) => (
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <button type="button" className="pm-btn pm-btn--ghost" onClick={() => onInsertGlobalComponent(item.id, 'detached')}>
                            Als Kopie
                        </button>
                        <button type="button" className="pm-btn pm-btn--primary" onClick={() => onInsertGlobalComponent(item.id, 'linked')}>
                            Verknuepfen
                        </button>
                    </div>
                )}
            />
        </div>
    );
}

function LibraryCreateCard({
    title,
    description,
    actionLabel,
    disabled = false,
    disabledReason,
    onSubmit,
}: {
    title: string;
    description: string;
    actionLabel: string;
    disabled?: boolean;
    disabledReason?: string;
    onSubmit: (title: string, description?: string, scope?: ReusableLibraryScope) => Promise<boolean>;
}): JSX.Element {
    const [draftTitle, setDraftTitle] = useState('');
    const [draftDescription, setDraftDescription] = useState('');
    const [scope, setScope] = useState<ReusableLibraryScope>('personal');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (): Promise<void> => {
        const normalizedTitle = draftTitle.trim();

        if (normalizedTitle === '' || disabled || isSubmitting) {
            return;
        }

        setIsSubmitting(true);
        const wasSuccessful = await onSubmit(normalizedTitle, draftDescription.trim(), scope);
        setIsSubmitting(false);

        if (wasSuccessful) {
            setDraftTitle('');
            setDraftDescription('');
            setScope('personal');
        }
    };

    return (
        <section style={{ padding: '12px', border: '1px solid var(--pm-color-border)', borderRadius: 'var(--pm-radius-lg)', background: 'var(--pm-color-surface-elevated)' }}>
            <h3 className="pm-sidebar__section-title" style={{ marginTop: 0, marginBottom: '8px' }}>{title}</h3>
            <p style={{ margin: '0 0 12px', color: 'var(--pm-color-text-muted)', fontSize: 'var(--pm-font-size-sm)', lineHeight: 'var(--pm-line-height-relaxed)' }}>
                {description}
            </p>
            <div style={{ display: 'grid', gap: '8px' }}>
                <input
                    type="text"
                    className="pm-search__input"
                    placeholder="Name der Vorlage"
                    value={draftTitle}
                    onChange={(event) => setDraftTitle(event.target.value)}
                    disabled={disabled || isSubmitting}
                />
                <textarea
                    className="pm-search__input"
                    rows={3}
                    placeholder="Kurzbeschreibung fuer dein Team"
                    value={draftDescription}
                    onChange={(event) => setDraftDescription(event.target.value)}
                    disabled={disabled || isSubmitting}
                    style={{ resize: 'vertical', minHeight: '88px' }}
                />
                <select
                    className="pm-search__input"
                    value={scope}
                    onChange={(event) => setScope(event.target.value as ReusableLibraryScope)}
                    disabled={disabled || isSubmitting}
                >
                    {(Object.keys(LIBRARY_SCOPE_LABELS) as ReusableLibraryScope[]).map((scopeOption) => (
                        <option key={scopeOption} value={scopeOption}>{LIBRARY_SCOPE_LABELS[scopeOption]}</option>
                    ))}
                </select>
                <button type="button" className="pm-btn pm-btn--primary" onClick={() => void handleSubmit()} disabled={disabled || isSubmitting || draftTitle.trim() === ''}>
                    {isSubmitting ? 'Speichert …' : actionLabel}
                </button>
                {disabled && disabledReason && (
                    <p style={{ margin: 0, color: 'var(--pm-color-text-muted)', fontSize: 'var(--pm-font-size-xs)' }}>{disabledReason}</p>
                )}
            </div>
        </section>
    );
}

function LibrarySection({
    title,
    emptyMessage,
    items,
    isLoading,
    errorMessage,
    renderActions,
}: {
    title: string;
    emptyMessage: string;
    items: ReusableLibraryItem[];
    isLoading: boolean;
    errorMessage: string | null;
    renderActions: (item: ReusableLibraryItem) => JSX.Element;
}): JSX.Element {
    return (
        <section>
            <h3 className="pm-sidebar__section-title">{title}</h3>
            {errorMessage && (
                <p style={{ margin: '0 0 8px', color: 'var(--pm-color-danger)', fontSize: 'var(--pm-font-size-sm)' }}>{errorMessage}</p>
            )}
            {isLoading ? (
                <PlaceholderPanel title={title} body="Bibliothek wird geladen …" />
            ) : items.length === 0 ? (
                <PlaceholderPanel title={title} body={emptyMessage} />
            ) : (
                <div style={{ display: 'grid', gap: '10px' }}>
                    {items.map((item) => (
                        <article
                            key={item.id}
                            style={{
                                display: 'grid',
                                gap: '8px',
                                padding: '12px',
                                border: '1px solid var(--pm-color-border)',
                                borderRadius: 'var(--pm-radius-lg)',
                                background: 'var(--pm-color-surface-elevated)',
                            }}
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', alignItems: 'start' }}>
                                <div>
                                    <strong style={{ color: 'var(--pm-color-text-strong)' }}>{item.title}</strong>
                                    {item.description !== '' && (
                                        <p style={{ margin: '6px 0 0', color: 'var(--pm-color-text-muted)', fontSize: 'var(--pm-font-size-sm)' }}>
                                            {item.description}
                                        </p>
                                    )}
                                </div>
                                <span className="pm-statusbar__chip">{LIBRARY_SCOPE_LABELS[item.scope]}</span>
                            </div>
                            {renderActions(item)}
                        </article>
                    ))}
                </div>
            )}
        </section>
    );
}

function PlaceholderPanel({ title, body }: { title: string; body: string }): JSX.Element {
    return (
        <div className="pm-empty-state pm-empty-state--compact">
            <span className="pm-empty-state__icon" aria-hidden="true"><IconTemplate size={20} /></span>
            <h4 className="pm-empty-state__title">{title}</h4>
            <p className="pm-empty-state__text">{body}</p>
        </div>
    );
}

function filterLibraryItems(items: ReusableLibraryItem[], kind: ReusableLibraryItem['kind'], filter: string): ReusableLibraryItem[] {
    const normalizedFilter = filter.trim().toLowerCase();

    return items.filter((item) => {
        if (item.kind !== kind) {
            return false;
        }

        if (normalizedFilter === '') {
            return true;
        }

        return `${item.title} ${item.description} ${item.scope}`.toLowerCase().includes(normalizedFilter);
    });
}

function startWidgetDrag(event: DragEvent<HTMLButtonElement>, widgetType: string): void {
    event.dataTransfer.effectAllowed = 'copy';
    event.dataTransfer.setData(DND_MIME_TYPE, serializeDragPayload({
        kind: 'new-widget',
        widgetType,
    }));
    event.dataTransfer.setData('text/plain', widgetType);
}

function startNodeDrag(event: DragEvent<HTMLDivElement>, node: BuilderNode): void {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData(DND_MIME_TYPE, serializeDragPayload({
        kind: 'existing-node',
        nodeId: node.id,
        nodeType: node.type,
    }));
    event.dataTransfer.setData('text/plain', node.type);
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

function buildDropKey(parentId: string | null, index: number): string {
    return `slot:${parentId ?? 'root'}:${index}`;
}

function buildNestDropKey(nodeId: string): string {
    return `nest:${nodeId}`;
}