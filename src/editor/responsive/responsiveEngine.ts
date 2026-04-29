import {
    BREAKPOINTS,
    type BreakpointName,
    type DesignTokenRegistry,
    type NodeStyleMap,
    type ResponsiveNodeStyles,
    type ResponsiveVisibility,
    type StyleValue,
    type TokenReference,
} from '@editor/types/pageModel';
import { resolveTokenToCss } from '@editor/design-system/designTokens';

export const RESPONSIVE_BREAKPOINT_ORDER: BreakpointName[] = [...BREAKPOINTS];

export type ResponsiveResolvedValue = {
    value: StyleValue | undefined;
    sourceBreakpoint: BreakpointName | null;
    isLocal: boolean;
    isInherited: boolean;
};

export function getBreakpointCascade(breakpoint: BreakpointName): BreakpointName[] {
    const endIndex = RESPONSIVE_BREAKPOINT_ORDER.indexOf(breakpoint);

    if (endIndex < 0) {
        return ['desktop'];
    }

    return RESPONSIVE_BREAKPOINT_ORDER.slice(0, endIndex + 1);
}

export function getBreakpointLookupOrder(breakpoint: BreakpointName): BreakpointName[] {
    return getBreakpointCascade(breakpoint).slice().reverse();
}

export function resolveResponsiveStyleValue(
    styles: ResponsiveNodeStyles,
    breakpoint: BreakpointName,
    key: string
): ResponsiveResolvedValue {
    for (const candidateBreakpoint of getBreakpointLookupOrder(breakpoint)) {
        const candidateMap = styles[candidateBreakpoint];

        if (! candidateMap || ! Object.prototype.hasOwnProperty.call(candidateMap, key)) {
            continue;
        }

        const value = candidateMap[key];

        if (value === undefined) {
            continue;
        }

        return {
            value,
            sourceBreakpoint: candidateBreakpoint,
            isLocal: candidateBreakpoint === breakpoint,
            isInherited: candidateBreakpoint !== breakpoint,
        };
    }

    return {
        value: undefined,
        sourceBreakpoint: null,
        isLocal: false,
        isInherited: false,
    };
}

export function resolveResponsiveStyles(styles: ResponsiveNodeStyles, breakpoint: BreakpointName): NodeStyleMap {
    return getBreakpointCascade(breakpoint).reduce<NodeStyleMap>((resolved, candidateBreakpoint) => ({
        ...resolved,
        ...styles[candidateBreakpoint],
    }), {});
}

export function hasResponsiveOverride(styles: ResponsiveNodeStyles, breakpoint: BreakpointName, key: string): boolean {
    return Object.prototype.hasOwnProperty.call(styles[breakpoint], key) && styles[breakpoint][key] !== undefined;
}

export function resolveResponsiveStringValue(
    styles: ResponsiveNodeStyles,
    breakpoint: BreakpointName,
    key: string,
    fallback = '',
    tokens?: DesignTokenRegistry
): ResponsiveResolvedValue & { stringValue: string } {
    const resolved = resolveResponsiveStyleValue(styles, breakpoint, key);

    return {
        ...resolved,
        stringValue: styleValueToString(resolved.value, fallback, tokens),
    };
}

export function isVisibleAtBreakpoint(visibility: ResponsiveVisibility, breakpoint: BreakpointName): boolean {
    return visibility[breakpoint] !== false;
}

export function styleValueToString(
    value: StyleValue | undefined,
    fallback = '',
    tokens?: DesignTokenRegistry
): string {
    if (typeof value === 'string') {
        return value;
    }

    if (typeof value === 'number' || typeof value === 'boolean') {
        return String(value);
    }

    if (isTokenReference(value)) {
        if (tokens) {
            const css = resolveTokenToCss(tokens, value, '');

            if (css) {
                return css;
            }
        }

        if (typeof value.fallback === 'string' || typeof value.fallback === 'number' || typeof value.fallback === 'boolean') {
            return String(value.fallback);
        }

        return fallback;
    }

    return fallback;
}

function isTokenReference(value: StyleValue | undefined): value is TokenReference {
    return value !== null && typeof value === 'object' && ! Array.isArray(value) && 'kind' in value && value.kind === 'token';
}