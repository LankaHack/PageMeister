import { useEffect, useState } from 'react';

import { Canvas } from '@components/canvas/Canvas';
import { DesignTokensPanel } from '@components/design-system/DesignTokensPanel';
import { HtmlImportModal } from '@components/import/HtmlImportModal';
import { LeftSidebar } from '@components/sidebar-left/LeftSidebar';
import { RightSidebar } from '@components/sidebar-right/RightSidebar';
import { Topbar } from '@components/topbar/Topbar';
import type {
    BreakpointName,
    BuilderEditorDocument,
    BuilderNode,
    DesignToken,
    HtmlImportResult,
    ReusableLibraryItem,
    ReusableLibraryScope,
    StyleValue,
    TokenCollectionName,
} from '@editor/types/pageModel';
import type { EditorBootState, Viewport } from '@stores/editorStore';
import type { PageHistoryEntry } from '@stores/pageCommands';

type EditorShellProps = {
    bootState: EditorBootState;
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
    onSelectNode: (nodeId: string | null) => void;
    onSetActiveBreakpoint: (breakpoint: BreakpointName) => void;
    onUpdateNodeProp: (nodeId: string, key: string, value: string) => void;
    onUpdateNodeStyle: (nodeId: string, breakpoint: BreakpointName, key: string, value: StyleValue | undefined) => void;
    onSetNodeVisibility: (nodeId: string, breakpoint: BreakpointName, visible: boolean) => void;
    onRenameNode: (nodeId: string, name: string) => void;
    onSetNodeHidden: (nodeId: string, hidden: boolean) => void;
    onSetNodeLocked: (nodeId: string, locked: boolean) => void;
    onInsertWidget: (widgetType: string) => void;
    onInsertWidgetAt: (widgetType: string, targetParentId: string | null, targetIndex: number) => void;
    onMoveNode: (nodeId: string, targetParentId: string | null, targetIndex: number) => void;
    onDeleteNode: (nodeId: string) => void;
    onCreatePageTemplate: (title: string, description?: string, scope?: ReusableLibraryScope) => Promise<boolean>;
    onCreateSectionTemplateFromSelection: (title: string, description?: string, scope?: ReusableLibraryScope) => Promise<boolean>;
    onCreateGlobalComponentFromSelection: (title: string, description?: string, scope?: ReusableLibraryScope) => Promise<boolean>;
    onApplyPageTemplate: (itemId: string) => void;
    onInsertSectionTemplate: (itemId: string) => void;
    onInsertGlobalComponent: (itemId: string, syncMode: 'detached' | 'linked') => void;
    onPreviewHtmlImport: (html: string) => Promise<HtmlImportResult | null>;
    onApplyHtmlImport: (result: HtmlImportResult) => void;
    onExportHtml: () => Promise<boolean>;
    onUndo: () => void;
    onRedo: () => void;
    onSave: () => Promise<void>;
    onReload: () => Promise<void>;
    onUpsertDesignToken: (collection: TokenCollectionName, tokenId: string, token: DesignToken) => void;
    onDeleteDesignToken: (collection: TokenCollectionName, tokenId: string) => void;
};

export function EditorShell({
    bootState,
    document,
    selectedNode,
    historyEntries,
    libraryItems,
    activeBreakpoint,
    isLoading,
    isSaving,
    isLibraryLoading,
    canPersist,
    canUndo,
    canRedo,
    statusMessage,
    errorMessage,
    libraryErrorMessage,
    onSelectNode,
    onSetActiveBreakpoint,
    onUpdateNodeProp,
    onUpdateNodeStyle,
    onSetNodeVisibility,
    onRenameNode,
    onSetNodeHidden,
    onSetNodeLocked,
    onInsertWidget,
    onInsertWidgetAt,
    onMoveNode,
    onDeleteNode,
    onCreatePageTemplate,
    onCreateSectionTemplateFromSelection,
    onCreateGlobalComponentFromSelection,
    onApplyPageTemplate,
    onInsertSectionTemplate,
    onInsertGlobalComponent,
    onPreviewHtmlImport,
    onApplyHtmlImport,
    onExportHtml,
    onUndo,
    onRedo,
    onSave,
    onReload,
    onUpsertDesignToken,
    onDeleteDesignToken,
}: EditorShellProps): JSX.Element {
    const viewport = activeBreakpoint as Viewport;
    const nodeCount = Object.keys(document.page.nodes).length;
    const [isTokensPanelOpen, setIsTokensPanelOpen] = useState(false);
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);
    const [isWireframeMode, setIsWireframeMode] = useState(false);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent): void => {
            if (shouldIgnoreEditorShortcut(event.target)) {
                return;
            }

            const key = event.key.toLowerCase();
            const isPrimaryModifier = event.ctrlKey || event.metaKey;

            if (isPrimaryModifier && key === 'z') {
                event.preventDefault();

                if (event.shiftKey) {
                    onRedo();
                } else {
                    onUndo();
                }

                return;
            }

            if (isPrimaryModifier && key === 'y') {
                event.preventDefault();
                onRedo();

                return;
            }

            if (event.key === 'Delete' && selectedNode) {
                event.preventDefault();
                onDeleteNode(selectedNode.id);
            }
        };

        window.addEventListener('keydown', handleKeyDown);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [onDeleteNode, onRedo, onUndo, selectedNode]);

    return (
        <div className="pm-app" data-screen={bootState.screen}>
            <Topbar
                pageName={document.page.title}
                viewport={viewport}
                onViewportChange={onSetActiveBreakpoint}
                canUndo={canUndo}
                canRedo={canRedo}
                historyEntries={historyEntries}
                onUndo={onUndo}
                onRedo={onRedo}
                canSave={canPersist}
                isSaving={isSaving}
                onSave={() => {
                    void onSave();
                }}
                onOpenTokens={() => setIsTokensPanelOpen(true)}
                onOpenImport={() => setIsImportModalOpen(true)}
                onExport={() => {
                    void onExportHtml();
                }}
                isExporting={isLoading}
                isWireframeMode={isWireframeMode}
                onToggleWireframeMode={() => setIsWireframeMode((current) => ! current)}
            />

            <div className="pm-app__body">
                <LeftSidebar
                    page={document.page}
                    libraryItems={libraryItems}
                    isLibraryLoading={isLibraryLoading}
                    libraryErrorMessage={libraryErrorMessage}
                    selectedNodeId={selectedNode?.id ?? null}
                    onSelectNode={onSelectNode}
                    onRenameNode={onRenameNode}
                    onSetNodeHidden={onSetNodeHidden}
                    onSetNodeLocked={onSetNodeLocked}
                    onInsertWidget={onInsertWidget}
                    onInsertWidgetAt={onInsertWidgetAt}
                    onMoveNode={onMoveNode}
                    onCreatePageTemplate={onCreatePageTemplate}
                    onCreateSectionTemplateFromSelection={onCreateSectionTemplateFromSelection}
                    onCreateGlobalComponentFromSelection={onCreateGlobalComponentFromSelection}
                    onApplyPageTemplate={onApplyPageTemplate}
                    onInsertSectionTemplate={onInsertSectionTemplate}
                    onInsertGlobalComponent={onInsertGlobalComponent}
                />
                <Canvas
                    viewport={viewport}
                    wireframeMode={isWireframeMode}
                    page={document.page}
                    selectedNodeId={selectedNode?.id ?? null}
                    onSelectNode={onSelectNode}
                    onOpenImport={() => setIsImportModalOpen(true)}
                    onInsertWidget={onInsertWidget}
                    onInsertWidgetAt={onInsertWidgetAt}
                    onMoveNode={onMoveNode}
                />
                <RightSidebar
                    selectedNode={selectedNode}
                    page={document.page}
                    viewport={viewport}
                    onUpdateNodeProp={onUpdateNodeProp}
                    onUpdateNodeStyle={onUpdateNodeStyle}
                    onSetNodeVisibility={onSetNodeVisibility}
                />
            </div>

            <footer className="pm-statusbar" role="contentinfo">
                <span className="pm-statusbar__dot" aria-hidden="true" />
                <span>{statusMessage}</span>
                <span className="pm-statusbar__divider" aria-hidden="true" />
                <span>Historie: <strong style={{ color: 'var(--pm-color-text-strong)' }}>{document.history.current.label}</strong></span>
                <span className="pm-statusbar__divider" aria-hidden="true" />
                <span>Ansicht: <strong style={{ color: 'var(--pm-color-text-strong)' }}>{viewportLabel(viewport)}</strong></span>
                <span className="pm-statusbar__divider" aria-hidden="true" />
                <span>{nodeCount} Knoten · Schema v{document.page.schemaVersion}</span>
                <span className="pm-statusbar__divider" aria-hidden="true" />
                <span>{bootState.postId > 0 ? `Post #${bootState.postId}` : 'Kein Post-Kontext'}</span>
                <span className="pm-statusbar__spacer" />
                {errorMessage && (
                    <span style={{ color: 'var(--pm-color-danger)' }}>{errorMessage}</span>
                )}
                {(isLoading || ! canPersist) && (
                    <button
                        type="button"
                        className="pm-btn pm-btn--ghost"
                        onClick={() => {
                            void onReload();
                        }}
                    >
                        Neu laden
                    </button>
                )}
                <span className="pm-statusbar__chip">v{bootState.version}</span>
            </footer>

            <DesignTokensPanel
                open={isTokensPanelOpen}
                registry={document.page.designTokens}
                onClose={() => setIsTokensPanelOpen(false)}
                onUpsertToken={onUpsertDesignToken}
                onDeleteToken={onDeleteDesignToken}
            />

            <HtmlImportModal
                open={isImportModalOpen}
                isBusy={isLoading}
                errorMessage={errorMessage}
                onClose={() => setIsImportModalOpen(false)}
                onPreview={onPreviewHtmlImport}
                onApply={(result) => {
                    onApplyHtmlImport(result);
                    setIsImportModalOpen(false);
                }}
            />
        </div>
    );
}

function viewportLabel(viewport: Viewport): string {
    switch (viewport) {
        case 'tablet':
            return 'Tablet';
        case 'mobile':
            return 'Mobil';
        default:
            return 'Desktop';
    }
}

function shouldIgnoreEditorShortcut(target: EventTarget | null): boolean {
    if (! (target instanceof HTMLElement)) {
        return false;
    }

    const tagName = target.tagName.toLowerCase();

    return target.isContentEditable || tagName === 'input' || tagName === 'textarea' || tagName === 'select';
}