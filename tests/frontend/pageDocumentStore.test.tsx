import { act, renderHook } from '@testing-library/react';
import type { EditorBootState } from '@stores/editorStore';
import { usePageDocumentStore } from '@stores/pageDocumentStore';
import { createDefaultPageModel, type HtmlImportResult } from '@editor/types/pageModel';

function createBootState(overrides: Partial<EditorBootState> = {}): EditorBootState {
    return {
        screen: 'builder',
        version: 'test',
        pageModelVersion: 1,
        breakpoints: ['desktop', 'tablet', 'mobile'],
        postId: 0,
        restApiBase: '',
        restNonce: '',
        ...overrides,
    };
}

function createImportResult(): HtmlImportResult {
    const importedPage = createDefaultPageModel();

    importedPage.id = 'page_imported';
    importedPage.title = 'Importierte Seite';
    importedPage.slug = 'importierte-seite';
    importedPage.meta = {
        ...importedPage.meta,
        source: 'import',
        importedFrom: 'html',
    };

    return {
        page: importedPage,
        report: {
            sourceLength: 128,
            mappedNodeCount: 3,
            fallbackNodeCount: 0,
            customHtmlNodeCount: 0,
            ignoredTagCount: 0,
            items: [],
        },
    };
}

describe('usePageDocumentStore', () => {
    it('applies an analyzed HTML import into a fresh history snapshot', () => {
        const { result } = renderHook(() => usePageDocumentStore(createBootState()));
        const importResult = createImportResult();

        act(() => {
            result.current.applyHtmlImportResult(importResult);
        });

        expect(result.current.document.page.id).toBe('page_imported');
        expect(result.current.document.dirty).toBe(true);
        expect(result.current.document.history.current.source).toBe('import');
        expect(result.current.document.selection.selectedNodeId).toBe(importResult.page.rootNodeIds[0]);
        expect(result.current.statusMessage).toContain('3 Knoten uebernommen');
    });

    it('previews HTML imports through the REST endpoint when runtime context is available', async () => {
        const payload = createImportResult();
        const fetchMock = vi.fn().mockResolvedValue({
            ok: true,
            json: async () => payload,
        });

        vi.stubGlobal('fetch', fetchMock);

        const { result } = renderHook(() => usePageDocumentStore(createBootState({
            restApiBase: 'https://example.com/wp-json/pagemeister/v1',
            restNonce: 'test-nonce',
        })));

        let response: HtmlImportResult | null = null;

        await act(async () => {
            response = await result.current.previewHtmlImport('<section><h1>Hallo</h1></section>');
        });

        expect(response?.page.id).toBe('page_imported');
        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(fetchMock).toHaveBeenCalledWith(
            'https://example.com/wp-json/pagemeister/v1/imports/html',
            expect.objectContaining({
                method: 'POST',
                headers: expect.objectContaining({
                    'Content-Type': 'application/json',
                    'X-WP-Nonce': 'test-nonce',
                }),
            })
        );
        expect(result.current.statusMessage).toContain('Analyse abgeschlossen');
    });
});