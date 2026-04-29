import { BREAKPOINTS, type BreakpointName } from '@editor/types/pageModel';

export type Viewport = BreakpointName;

export type EditorBootState = {
    screen: string;
    version: string;
    pageModelVersion: number;
    breakpoints: BreakpointName[];
    postId: number;
    restApiBase: string;
    restNonce: string;
};

const DEFAULT_STATE: EditorBootState = {
    screen: 'builder',
    version: 'dev',
    pageModelVersion: 1,
    breakpoints: [...BREAKPOINTS],
    postId: 0,
    restApiBase: '',
    restNonce: '',
};

export function readEditorBootState(): EditorBootState {
    const runtimeState = window.PageMeister;

    if (!runtimeState) {
        return DEFAULT_STATE;
    }

    return {
        screen: runtimeState.screen ?? DEFAULT_STATE.screen,
        version: runtimeState.version ?? DEFAULT_STATE.version,
        pageModelVersion: runtimeState.pageModelVersion ?? DEFAULT_STATE.pageModelVersion,
        breakpoints: sanitizeBreakpoints(runtimeState.breakpoints),
        postId: sanitizePostId(runtimeState.postId),
        restApiBase: sanitizeRestApiBase(runtimeState.restApiBase),
        restNonce: sanitizeRestNonce(runtimeState.restNonce),
    };
}

function sanitizePostId(postId: number | undefined): number {
    if (typeof postId !== 'number' || ! Number.isInteger(postId) || postId < 1) {
        return DEFAULT_STATE.postId;
    }

    return postId;
}

function sanitizeRestApiBase(restApiBase: string | undefined): string {
    if (typeof restApiBase !== 'string' || restApiBase.trim() === '') {
        return DEFAULT_STATE.restApiBase;
    }

    return restApiBase;
}

function sanitizeRestNonce(restNonce: string | undefined): string {
    if (typeof restNonce !== 'string' || restNonce.trim() === '') {
        return DEFAULT_STATE.restNonce;
    }

    return restNonce;
}

function sanitizeBreakpoints(breakpoints: string[] | undefined): BreakpointName[] {
    if (! Array.isArray(breakpoints)) {
        return DEFAULT_STATE.breakpoints;
    }

    const sanitized = breakpoints.filter(isBreakpointName);

    return sanitized.length > 0 ? sanitized : DEFAULT_STATE.breakpoints;
}

function isBreakpointName(value: string): value is BreakpointName {
    return BREAKPOINTS.includes(value as BreakpointName);
}