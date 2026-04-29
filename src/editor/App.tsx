import { EditorShell } from '@components/shell/EditorShell';
import { readEditorBootState } from '@stores/editorStore';
import { usePageDocumentStore } from '@stores/pageDocumentStore';

export function App(): JSX.Element {
    const bootState = readEditorBootState();
    const pageStore = usePageDocumentStore(bootState);

    return (
        <EditorShell
            bootState={bootState}
            document={pageStore.document}
            selectedNode={pageStore.selectedNode}
            historyEntries={pageStore.historyEntries}
            libraryItems={pageStore.libraryItems}
            activeBreakpoint={pageStore.activeBreakpoint}
            isLoading={pageStore.isLoading}
            isSaving={pageStore.isSaving}
            isLibraryLoading={pageStore.isLibraryLoading}
            canPersist={pageStore.canPersist}
            canUndo={pageStore.canUndo}
            canRedo={pageStore.canRedo}
            statusMessage={pageStore.statusMessage}
            errorMessage={pageStore.errorMessage}
            libraryErrorMessage={pageStore.libraryErrorMessage}
            onSelectNode={pageStore.selectNode}
            onSetActiveBreakpoint={pageStore.setActiveBreakpoint}
            onUpdateNodeProp={pageStore.updateNodeProp}
            onUpdateNodeStyle={pageStore.updateNodeStyle}
            onSetNodeVisibility={pageStore.setNodeVisibility}
            onRenameNode={pageStore.renameNode}
            onSetNodeHidden={pageStore.setNodeHidden}
            onSetNodeLocked={pageStore.setNodeLocked}
            onInsertWidget={pageStore.insertWidget}
            onInsertWidgetAt={pageStore.insertWidgetAt}
            onMoveNode={pageStore.moveNode}
            onDeleteNode={pageStore.deleteNode}
            onCreatePageTemplate={pageStore.createPageTemplate}
            onCreateSectionTemplateFromSelection={pageStore.createSectionTemplateFromSelection}
            onCreateGlobalComponentFromSelection={pageStore.createGlobalComponentFromSelection}
            onApplyPageTemplate={pageStore.applyPageTemplate}
            onInsertSectionTemplate={pageStore.insertSectionTemplate}
            onInsertGlobalComponent={pageStore.insertGlobalComponent}
            onPreviewHtmlImport={pageStore.previewHtmlImport}
            onApplyHtmlImport={pageStore.applyHtmlImportResult}
            onExportHtml={pageStore.exportHtml}
            onUndo={pageStore.undo}
            onRedo={pageStore.redo}
            onSave={pageStore.saveDocument}
            onReload={pageStore.loadDocument}
            onUpsertDesignToken={pageStore.upsertDesignToken}
            onDeleteDesignToken={pageStore.deleteDesignToken}
        />
    );
}