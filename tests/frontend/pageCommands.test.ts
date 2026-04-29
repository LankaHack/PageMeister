import { createDefaultPageModel, createInitialEditorDocument } from '@editor/types/pageModel';
import { executePageCommand, redoPageCommand, undoPageCommand } from '@stores/pageCommands';

describe('pageCommands', () => {
    it('adds and reorders sibling nodes through commands', () => {
        const document = createInitialEditorDocument(createDefaultPageModel());

        const withText = executePageCommand(document, {
            type: 'addNode',
            widgetType: 'text',
            parentId: 'node_root_section',
            index: 0,
        });

        expect(withText).not.toBeNull();

        const textNodeId = withText?.selection.selectedNodeId;

        expect(textNodeId).toBeTruthy();

        const withButton = executePageCommand(withText!, {
            type: 'addNode',
            widgetType: 'button',
            parentId: 'node_root_section',
            index: 1,
        });

        expect(withButton).not.toBeNull();

        const buttonNodeId = withButton?.selection.selectedNodeId;

        expect(buttonNodeId).toBeTruthy();

        const moved = executePageCommand(withButton!, {
            type: 'moveNode',
            nodeId: buttonNodeId!,
            parentId: 'node_root_section',
            index: 0,
        });

        expect(moved).not.toBeNull();
        expect(moved?.page.nodes.node_root_section.childIds).toEqual([buttonNodeId, textNodeId]);
        expect(moved?.selection.selectedNodeId).toBe(buttonNodeId);
    });

    it('supports undo and redo across command snapshots', () => {
        const document = createInitialEditorDocument(createDefaultPageModel());
        const updated = executePageCommand(document, {
            type: 'addNode',
            widgetType: 'heading',
            parentId: 'node_root_section',
            index: 0,
        });

        expect(updated).not.toBeNull();
        expect(updated?.page.nodes.node_root_section.childIds).toHaveLength(1);

        const undone = undoPageCommand(updated!);

        expect(undone).not.toBeNull();
        expect(undone?.page.nodes.node_root_section.childIds).toHaveLength(0);

        const redone = redoPageCommand(undone!);

        expect(redone).not.toBeNull();
        expect(redone?.page.nodes.node_root_section.childIds).toHaveLength(1);
        expect(redone?.history.current.label).toContain('Heading');
    });
});