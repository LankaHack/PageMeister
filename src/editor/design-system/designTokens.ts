import {
    type DesignToken,
    type DesignTokenRegistry,
    type JsonValue,
    type StyleValue,
    type Timestamp,
    type TokenCollectionName,
    type TokenReference,
} from '@editor/types/pageModel';

export type TokenCollectionDefinition = {
    id: TokenCollectionName;
    label: string;
    description: string;
    valueKind: 'color' | 'text' | 'shadow' | 'typography' | 'button';
    /**
     * Style keys that this collection should be offered as a default link target for.
     */
    defaultStyleKeys: string[];
};

export const TOKEN_COLLECTIONS: TokenCollectionDefinition[] = [
    {
        id: 'colors',
        label: 'Farben',
        description: 'Globale Farbpalette fuer Texte, Flaechen, Akzente und States.',
        valueKind: 'color',
        defaultStyleKeys: ['color', 'background', 'borderColor'],
    },
    {
        id: 'typography',
        label: 'Typografie',
        description: 'Schriftrollen mit Font, Groesse, Weight und Zeilenhoehe.',
        valueKind: 'typography',
        defaultStyleKeys: ['typography'],
    },
    {
        id: 'spacing',
        label: 'Abstaende',
        description: 'Spacing-Skala fuer Padding, Margin und Gaps.',
        valueKind: 'text',
        defaultStyleKeys: ['padding', 'margin', 'gap'],
    },
    {
        id: 'radius',
        label: 'Radius',
        description: 'Eckenradius fuer Buttons, Karten und Container.',
        valueKind: 'text',
        defaultStyleKeys: ['borderRadius'],
    },
    {
        id: 'shadow',
        label: 'Schatten',
        description: 'Schattenstufen fuer Elevation und Fokus.',
        valueKind: 'shadow',
        defaultStyleKeys: ['boxShadow'],
    },
    {
        id: 'border',
        label: 'Rahmen',
        description: 'Rahmenstaerken und -stile.',
        valueKind: 'text',
        defaultStyleKeys: ['border'],
    },
    {
        id: 'motion',
        label: 'Motion',
        description: 'Easing- und Dauer-Tokens fuer Mikrointeraktionen.',
        valueKind: 'text',
        defaultStyleKeys: ['transition'],
    },
    {
        id: 'buttons',
        label: 'Buttons',
        description: 'Komplette Button-Styles als globale Variantensaetze.',
        valueKind: 'button',
        defaultStyleKeys: ['buttonVariant'],
    },
];

export type TypographyTokenValue = {
    fontFamily: string;
    fontSize: string;
    fontWeight: string;
    lineHeight: string;
    letterSpacing?: string;
    textTransform?: string;
};

export type ButtonTokenValue = {
    background: string;
    color: string;
    paddingX: string;
    paddingY: string;
    borderRadius: string;
    fontWeight: string;
    fontSize: string;
    hoverBackground?: string;
    hoverColor?: string;
    border?: string;
    boxShadow?: string;
};

export function createDefaultDesignTokens(now: Timestamp): DesignTokenRegistry {
    const meta = { createdAt: now, updatedAt: now, scope: 'global' as const };
    const colorMeta = (description: string): DesignToken['meta'] => ({ ...meta, description });

    return {
        colors: {
            canvas: token('canvas', 'Canvas', '#efe9df', colorMeta('Warmer Off-White-Hintergrund')),
            surface: token('surface', 'Oberflaeche', '#ffffff', meta),
            surfaceMuted: token('surfaceMuted', 'Oberflaeche gedaempft', '#f4ede1', meta),
            textStrong: token('textStrong', 'Text stark', '#0d2a30', meta),
            text: token('text', 'Text', '#2c4248', meta),
            textMuted: token('textMuted', 'Text gedaempft', '#5d7176', meta),
            border: token('border', 'Rahmen', '#d8cdb8', meta),
            primary: token('primary', 'Primary Petrol', '#0f4c5c', colorMeta('Hauptaktion und Markenfarbe')),
            primarySoft: token('primarySoft', 'Primary weich', '#1a6c80', meta),
            accent: token('accent', 'Accent Orange', '#d96914', colorMeta('CTA, Highlights, Import/Export')),
            success: token('success', 'Erfolg', '#2f7d63', meta),
            danger: token('danger', 'Fehler', '#b14a3a', meta),
        },
        typography: {
            displayXl: typographyToken('displayXl', 'Display XL', {
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: '3.5rem',
                fontWeight: '700',
                lineHeight: '1.05',
                letterSpacing: '-0.02em',
            }, meta),
            heading1: typographyToken('heading1', 'Heading 1', {
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: '2.25rem',
                fontWeight: '700',
                lineHeight: '1.15',
                letterSpacing: '-0.015em',
            }, meta),
            heading2: typographyToken('heading2', 'Heading 2', {
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: '1.625rem',
                fontWeight: '600',
                lineHeight: '1.25',
            }, meta),
            heading3: typographyToken('heading3', 'Heading 3', {
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: '1.25rem',
                fontWeight: '600',
                lineHeight: '1.35',
            }, meta),
            body: typographyToken('body', 'Body', {
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: '1rem',
                fontWeight: '400',
                lineHeight: '1.6',
            }, meta),
            small: typographyToken('small', 'Small', {
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: '0.875rem',
                fontWeight: '400',
                lineHeight: '1.5',
            }, meta),
        },
        spacing: {
            none: token('none', 'Keine', '0', meta),
            xs: token('xs', 'XS', '4px', meta),
            sm: token('sm', 'S', '8px', meta),
            md: token('md', 'M', '16px', meta),
            lg: token('lg', 'L', '24px', meta),
            xl: token('xl', 'XL', '40px', meta),
            xxl: token('xxl', '2XL', '64px', meta),
        },
        radius: {
            none: token('none', 'Keine', '0', meta),
            sm: token('sm', 'S', '4px', meta),
            md: token('md', 'M', '10px', meta),
            lg: token('lg', 'L', '18px', meta),
            pill: token('pill', 'Pille', '999px', meta),
        },
        shadow: {
            none: token('none', 'Keine', 'none', meta),
            soft: token('soft', 'Weich', '0 1px 2px rgba(13,42,48,0.06), 0 4px 12px rgba(13,42,48,0.06)', meta),
            elevated: token('elevated', 'Erhoben', '0 6px 18px rgba(13,42,48,0.10), 0 18px 36px rgba(13,42,48,0.10)', meta),
            focus: token('focus', 'Fokus', '0 0 0 3px rgba(15,76,92,0.25)', meta),
        },
        border: {
            none: token('none', 'Keine', '0', meta),
            hairline: token('hairline', 'Hairline', '1px solid', meta),
            strong: token('strong', 'Stark', '2px solid', meta),
        },
        motion: {
            fast: token('fast', 'Schnell', '120ms cubic-bezier(0.4, 0, 0.2, 1)', meta),
            standard: token('standard', 'Standard', '200ms cubic-bezier(0.4, 0, 0.2, 1)', meta),
            slow: token('slow', 'Langsam', '320ms cubic-bezier(0.4, 0, 0.2, 1)', meta),
        },
        buttons: {
            primary: buttonToken('primary', 'Primary', {
                background: '#0f4c5c',
                color: '#ffffff',
                paddingX: '20px',
                paddingY: '12px',
                borderRadius: '10px',
                fontWeight: '600',
                fontSize: '0.95rem',
                hoverBackground: '#1a6c80',
                hoverColor: '#ffffff',
            }, meta),
            accent: buttonToken('accent', 'Accent', {
                background: '#d96914',
                color: '#ffffff',
                paddingX: '20px',
                paddingY: '12px',
                borderRadius: '10px',
                fontWeight: '600',
                fontSize: '0.95rem',
                hoverBackground: '#b8550c',
            }, meta),
            ghost: buttonToken('ghost', 'Ghost', {
                background: 'transparent',
                color: '#0f4c5c',
                paddingX: '18px',
                paddingY: '11px',
                borderRadius: '10px',
                fontWeight: '600',
                fontSize: '0.95rem',
                border: '1px solid #d8cdb8',
                hoverBackground: 'rgba(15,76,92,0.06)',
            }, meta),
        },
    };
}

function token<T extends JsonValue>(id: string, label: string, value: T, meta: DesignToken['meta']): DesignToken<T> {
    return { id, label, value, meta };
}

function typographyToken(id: string, label: string, value: TypographyTokenValue, meta: DesignToken['meta']): DesignToken {
    return { id, label, value: value as unknown as JsonValue, meta };
}

function buttonToken(id: string, label: string, value: ButtonTokenValue, meta: DesignToken['meta']): DesignToken {
    return { id, label, value: value as unknown as JsonValue, meta };
}

export function isTokenReference(value: unknown): value is TokenReference {
    return (
        typeof value === 'object'
        && value !== null
        && ! Array.isArray(value)
        && (value as TokenReference).kind === 'token'
        && typeof (value as TokenReference).collection === 'string'
        && typeof (value as TokenReference).tokenId === 'string'
    );
}

export function getToken(registry: DesignTokenRegistry, ref: TokenReference): DesignToken | undefined {
    return registry[ref.collection]?.[ref.tokenId];
}

export function resolveTokenToCss(
    registry: DesignTokenRegistry | undefined,
    ref: TokenReference,
    fallback = ''
): string {
    if (registry) {
        const target = getToken(registry, ref);

        if (target) {
            return tokenValueToCss(target.value);
        }
    }

    if (typeof ref.fallback === 'string' || typeof ref.fallback === 'number' || typeof ref.fallback === 'boolean') {
        return String(ref.fallback);
    }

    return fallback;
}

export function tokenValueToCss(value: JsonValue): string {
    if (typeof value === 'string') {
        return value;
    }

    if (typeof value === 'number' || typeof value === 'boolean') {
        return String(value);
    }

    if (value && typeof value === 'object' && ! Array.isArray(value)) {
        const obj = value as Record<string, JsonValue>;

        if (typeof obj.fontSize === 'string') {
            const family = typeof obj.fontFamily === 'string' ? obj.fontFamily : 'inherit';
            const weight = typeof obj.fontWeight === 'string' ? obj.fontWeight : '400';
            const lineHeight = typeof obj.lineHeight === 'string' ? obj.lineHeight : '1.4';

            return `${weight} ${obj.fontSize}/${lineHeight} ${family}`;
        }

        if (typeof obj.background === 'string' && typeof obj.color === 'string') {
            return obj.background;
        }
    }

    return '';
}

export function styleValueToCss(
    value: StyleValue | undefined,
    registry: DesignTokenRegistry | undefined,
    fallback = ''
): string {
    if (value === undefined || value === null) {
        return fallback;
    }

    if (typeof value === 'string') {
        return value;
    }

    if (typeof value === 'number' || typeof value === 'boolean') {
        return String(value);
    }

    if (isTokenReference(value)) {
        return resolveTokenToCss(registry, value, fallback);
    }

    return fallback;
}

export function getTypographyTokenValue(
    registry: DesignTokenRegistry,
    ref: TokenReference
): TypographyTokenValue | null {
    const target = getToken(registry, ref);

    if (! target || typeof target.value !== 'object' || target.value === null || Array.isArray(target.value)) {
        return null;
    }

    const obj = target.value as Record<string, JsonValue>;

    if (typeof obj.fontSize !== 'string') {
        return null;
    }

    return {
        fontFamily: typeof obj.fontFamily === 'string' ? obj.fontFamily : 'inherit',
        fontSize: obj.fontSize,
        fontWeight: typeof obj.fontWeight === 'string' ? obj.fontWeight : '400',
        lineHeight: typeof obj.lineHeight === 'string' ? obj.lineHeight : '1.4',
        letterSpacing: typeof obj.letterSpacing === 'string' ? obj.letterSpacing : undefined,
        textTransform: typeof obj.textTransform === 'string' ? obj.textTransform : undefined,
    };
}

export function getButtonTokenValue(
    registry: DesignTokenRegistry,
    ref: TokenReference
): ButtonTokenValue | null {
    const target = getToken(registry, ref);

    if (! target || typeof target.value !== 'object' || target.value === null || Array.isArray(target.value)) {
        return null;
    }

    const obj = target.value as Record<string, JsonValue>;

    if (typeof obj.background !== 'string' || typeof obj.color !== 'string') {
        return null;
    }

    return {
        background: obj.background,
        color: obj.color,
        paddingX: typeof obj.paddingX === 'string' ? obj.paddingX : '16px',
        paddingY: typeof obj.paddingY === 'string' ? obj.paddingY : '10px',
        borderRadius: typeof obj.borderRadius === 'string' ? obj.borderRadius : '8px',
        fontWeight: typeof obj.fontWeight === 'string' ? obj.fontWeight : '600',
        fontSize: typeof obj.fontSize === 'string' ? obj.fontSize : '0.95rem',
        hoverBackground: typeof obj.hoverBackground === 'string' ? obj.hoverBackground : undefined,
        hoverColor: typeof obj.hoverColor === 'string' ? obj.hoverColor : undefined,
        border: typeof obj.border === 'string' ? obj.border : undefined,
        boxShadow: typeof obj.boxShadow === 'string' ? obj.boxShadow : undefined,
    };
}

export function tokenCssVariableName(collection: TokenCollectionName, tokenId: string): string {
    return `--pm-token-${collection}-${tokenId}`;
}

export function tokensToCssVariables(registry: DesignTokenRegistry): Record<string, string> {
    const variables: Record<string, string> = {};

    (Object.keys(registry) as TokenCollectionName[]).forEach((collection) => {
        const collectionTokens = registry[collection];

        if (! collectionTokens) {
            return;
        }

        Object.values(collectionTokens).forEach((current) => {
            if (! current) {
                return;
            }

            const css = tokenValueToCss(current.value);

            if (css) {
                variables[tokenCssVariableName(collection, current.id)] = css;
            }
        });
    });

    return variables;
}

export function listTokensInCollection(
    registry: DesignTokenRegistry,
    collection: TokenCollectionName
): DesignToken[] {
    const collectionTokens = registry[collection];

    if (! collectionTokens) {
        return [];
    }

    return Object.values(collectionTokens).filter((current): current is DesignToken => Boolean(current));
}

export function makeTokenReference(
    collection: TokenCollectionName,
    tokenId: string,
    fallback?: string
): TokenReference {
    return {
        kind: 'token',
        collection,
        tokenId,
        fallback,
    };
}

export function suggestTokenCollectionForKey(key: string): TokenCollectionName | null {
    const lookup: Record<string, TokenCollectionName> = {
        color: 'colors',
        background: 'colors',
        backgroundColor: 'colors',
        borderColor: 'colors',
        padding: 'spacing',
        margin: 'spacing',
        gap: 'spacing',
        rowGap: 'spacing',
        columnGap: 'spacing',
        borderRadius: 'radius',
        radius: 'radius',
        boxShadow: 'shadow',
        shadow: 'shadow',
        border: 'border',
        transition: 'motion',
        typography: 'typography',
        buttonVariant: 'buttons',
        variant: 'buttons',
    };

    return lookup[key] ?? null;
}
