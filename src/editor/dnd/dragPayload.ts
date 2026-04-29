export type DragPayload =
    | {
        kind: 'new-widget';
        widgetType: string;
    }
    | {
        kind: 'existing-node';
        nodeId: string;
        nodeType: string;
    };

export const DND_MIME_TYPE = 'application/x-pagemeister-node';

export function serializeDragPayload(payload: DragPayload): string {
    return JSON.stringify(payload);
}

export function parseDragPayload(rawPayload: string): DragPayload | null {
    try {
        const candidate = JSON.parse(rawPayload) as Partial<DragPayload>;

        if (candidate.kind === 'new-widget' && typeof candidate.widgetType === 'string') {
            return {
                kind: 'new-widget',
                widgetType: candidate.widgetType,
            };
        }

        if (
            candidate.kind === 'existing-node'
            && typeof candidate.nodeId === 'string'
            && typeof candidate.nodeType === 'string'
        ) {
            return {
                kind: 'existing-node',
                nodeId: candidate.nodeId,
                nodeType: candidate.nodeType,
            };
        }

        return null;
    } catch {
        return null;
    }
}
