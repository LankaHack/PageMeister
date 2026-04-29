import { useMemo, useState, type CSSProperties } from 'react';

import { IconChevronDown } from '@components/icons/Icons';
import {
    TOKEN_COLLECTIONS,
    getButtonTokenValue,
    getTypographyTokenValue,
    listTokensInCollection,
    tokenValueToCss,
    type ButtonTokenValue,
    type TokenCollectionDefinition,
    type TypographyTokenValue,
} from '@editor/design-system/designTokens';
import type {
    DesignToken,
    DesignTokenRegistry,
    JsonValue,
    TokenCollectionName,
} from '@editor/types/pageModel';

type DesignTokensPanelProps = {
    open: boolean;
    registry: DesignTokenRegistry;
    onClose: () => void;
    onUpsertToken: (collection: TokenCollectionName, tokenId: string, token: DesignToken) => void;
    onDeleteToken: (collection: TokenCollectionName, tokenId: string) => void;
};

type DraftTokenState = {
    isNew: boolean;
    collection: TokenCollectionName;
    tokenId: string;
    label: string;
    value: JsonValue;
};

export function DesignTokensPanel({
    open,
    registry,
    onClose,
    onUpsertToken,
    onDeleteToken,
}: DesignTokensPanelProps): JSX.Element | null {
    const [activeCollection, setActiveCollection] = useState<TokenCollectionName>('colors');
    const [draft, setDraft] = useState<DraftTokenState | null>(null);

    const activeDefinition = useMemo(
        () => TOKEN_COLLECTIONS.find((collection) => collection.id === activeCollection) ?? TOKEN_COLLECTIONS[0],
        [activeCollection]
    );

    const tokens = useMemo(() => listTokensInCollection(registry, activeCollection), [registry, activeCollection]);

    if (! open) {
        return null;
    }

    const beginCreate = (): void => {
        setDraft({
            isNew: true,
            collection: activeCollection,
            tokenId: suggestTokenId(activeCollection, registry),
            label: 'Neuer Token',
            value: defaultValueForCollection(activeDefinition),
        });
    };

    const beginEdit = (token: DesignToken): void => {
        setDraft({
            isNew: false,
            collection: activeCollection,
            tokenId: token.id,
            label: token.label,
            value: token.value,
        });
    };

    const cancelDraft = (): void => setDraft(null);

    const persistDraft = (): void => {
        if (! draft) {
            return;
        }

        const now = new Date().toISOString();
        const existing = registry[draft.collection]?.[draft.tokenId];
        const nextToken: DesignToken = {
            id: draft.tokenId,
            label: draft.label.trim() || draft.tokenId,
            value: draft.value,
            meta: {
                createdAt: existing?.meta.createdAt ?? now,
                updatedAt: now,
                scope: existing?.meta.scope ?? 'global',
                description: existing?.meta.description,
            },
        };

        onUpsertToken(draft.collection, draft.tokenId, nextToken);
        setDraft(null);
    };

    return (
        <div className="pm-tokens-modal" role="dialog" aria-modal="true" aria-label="Design-System verwalten">
            <div className="pm-tokens-modal__backdrop" onClick={onClose} />
            <div className="pm-tokens-modal__panel">
                <header className="pm-tokens-modal__head">
                    <div>
                        <span className="pm-tokens-modal__eyebrow">Design-System</span>
                        <h2 className="pm-tokens-modal__title">Globale Tokens</h2>
                        <p className="pm-tokens-modal__subtitle">
                            Verwalte Farben, Typografie, Abstaende, Schatten, Radius und Buttons als zentrales Designfundament.
                        </p>
                    </div>
                    <button type="button" className="pm-btn pm-btn--ghost" onClick={onClose}>Schliessen</button>
                </header>

                <div className="pm-tokens-modal__body">
                    <nav className="pm-tokens-modal__nav" aria-label="Token-Sammlungen">
                        {TOKEN_COLLECTIONS.map((collection) => {
                            const count = Object.keys(registry[collection.id] ?? {}).length;

                            return (
                                <button
                                    key={collection.id}
                                    type="button"
                                    className={`pm-tokens-modal__nav-item${activeCollection === collection.id ? ' is-active' : ''}`}
                                    onClick={() => {
                                        setActiveCollection(collection.id);
                                        setDraft(null);
                                    }}
                                >
                                    <span className="pm-tokens-modal__nav-label">{collection.label}</span>
                                    <span className="pm-tokens-modal__nav-count">{count}</span>
                                </button>
                            );
                        })}
                    </nav>

                    <section className="pm-tokens-modal__content">
                        <header className="pm-tokens-modal__section-head">
                            <div>
                                <h3>{activeDefinition.label}</h3>
                                <p>{activeDefinition.description}</p>
                            </div>
                            <button type="button" className="pm-btn pm-btn--accent" onClick={beginCreate}>
                                Neuer Token
                            </button>
                        </header>

                        {tokens.length === 0 && ! draft && (
                            <div className="pm-tokens-modal__empty">
                                Noch keine Tokens in dieser Sammlung. Lege den ersten an.
                            </div>
                        )}

                        <div className="pm-tokens-modal__list">
                            {tokens.map((token) => (
                                <TokenCard
                                    key={token.id}
                                    token={token}
                                    definition={activeDefinition}
                                    onEdit={() => beginEdit(token)}
                                    onDelete={() => onDeleteToken(activeCollection, token.id)}
                                />
                            ))}
                        </div>

                        {draft && (
                            <TokenEditor
                                draft={draft}
                                definition={activeDefinition}
                                onChange={setDraft}
                                onCancel={cancelDraft}
                                onSave={persistDraft}
                            />
                        )}
                    </section>
                </div>
            </div>
        </div>
    );
}

function TokenCard({
    token,
    definition,
    onEdit,
    onDelete,
}: {
    token: DesignToken;
    definition: TokenCollectionDefinition;
    onEdit: () => void;
    onDelete: () => void;
}): JSX.Element {
    return (
        <article className="pm-token-card">
            <div className="pm-token-card__preview">
                <TokenPreview token={token} definition={definition} />
            </div>
            <div className="pm-token-card__meta">
                <strong>{token.label}</strong>
                <code className="pm-inline-code">{token.id}</code>
                <span className="pm-token-card__value">{describeTokenValue(token.value)}</span>
            </div>
            <div className="pm-token-card__actions">
                <button type="button" className="pm-btn pm-btn--ghost" onClick={onEdit}>Bearbeiten</button>
                <button type="button" className="pm-btn pm-btn--ghost" onClick={onDelete}>Loeschen</button>
            </div>
        </article>
    );
}

function TokenPreview({ token, definition }: { token: DesignToken; definition: TokenCollectionDefinition }): JSX.Element {
    if (definition.valueKind === 'color') {
        return <span className="pm-token-swatch" style={{ background: tokenValueToCss(token.value) }} aria-hidden="true" />;
    }

    if (definition.valueKind === 'shadow') {
        return (
            <span
                className="pm-token-swatch pm-token-swatch--surface"
                style={{ boxShadow: tokenValueToCss(token.value) }}
                aria-hidden="true"
            />
        );
    }

    if (definition.valueKind === 'typography') {
        const value = getTypographyTokenValue({ [definition.id]: { [token.id]: token } } as never, {
            kind: 'token',
            collection: definition.id,
            tokenId: token.id,
        }) ?? null;

        const previewStyle: CSSProperties = value
            ? {
                fontFamily: value.fontFamily,
                fontSize: value.fontSize,
                fontWeight: Number(value.fontWeight) || 400,
                lineHeight: value.lineHeight,
                letterSpacing: value.letterSpacing,
            }
            : {};

        return <span className="pm-token-typography-preview" style={previewStyle}>Aa</span>;
    }

    if (definition.valueKind === 'button') {
        const value = getButtonTokenValue({ [definition.id]: { [token.id]: token } } as never, {
            kind: 'token',
            collection: definition.id,
            tokenId: token.id,
        });

        const previewStyle: CSSProperties = value
            ? {
                background: value.background,
                color: value.color,
                borderRadius: value.borderRadius,
                padding: `${value.paddingY} ${value.paddingX}`,
                fontWeight: Number(value.fontWeight) || 600,
                fontSize: value.fontSize,
                border: value.border ?? '0',
                boxShadow: value.boxShadow,
            }
            : {};

        return <span className="pm-token-button-preview" style={previewStyle}>Button</span>;
    }

    return <span className="pm-token-card__value-mono">{describeTokenValue(token.value)}</span>;
}

function TokenEditor({
    draft,
    definition,
    onChange,
    onCancel,
    onSave,
}: {
    draft: DraftTokenState;
    definition: TokenCollectionDefinition;
    onChange: (next: DraftTokenState) => void;
    onCancel: () => void;
    onSave: () => void;
}): JSX.Element {
    const setValue = (value: JsonValue): void => onChange({ ...draft, value });

    return (
        <div className="pm-token-editor" role="region" aria-label="Token bearbeiten">
            <div className="pm-token-editor__head">
                <strong>{draft.isNew ? 'Neuer Token' : 'Token bearbeiten'}</strong>
                <span className="pm-tokens-modal__eyebrow">{definition.label}</span>
            </div>

            <div className="pm-token-editor__grid">
                <label className="pm-token-editor__field">
                    <span>ID</span>
                    <input
                        type="text"
                        className="pm-input"
                        value={draft.tokenId}
                        readOnly={! draft.isNew}
                        onChange={(event) => onChange({ ...draft, tokenId: sanitizeTokenId(event.target.value) })}
                    />
                </label>
                <label className="pm-token-editor__field">
                    <span>Bezeichnung</span>
                    <input
                        type="text"
                        className="pm-input"
                        value={draft.label}
                        onChange={(event) => onChange({ ...draft, label: event.target.value })}
                    />
                </label>
            </div>

            <ValueEditor definition={definition} value={draft.value} onChange={setValue} />

            <div className="pm-token-editor__actions">
                <button type="button" className="pm-btn pm-btn--ghost" onClick={onCancel}>Abbrechen</button>
                <button type="button" className="pm-btn pm-btn--accent" onClick={onSave}>Speichern</button>
            </div>
        </div>
    );
}

function ValueEditor({
    definition,
    value,
    onChange,
}: {
    definition: TokenCollectionDefinition;
    value: JsonValue;
    onChange: (value: JsonValue) => void;
}): JSX.Element {
    if (definition.valueKind === 'color') {
        const stringValue = typeof value === 'string' ? value : '#000000';

        return (
            <div className="pm-token-editor__value">
                <span className="pm-color-control">
                    <span className="pm-color-control__swatch" style={{ background: stringValue }} aria-hidden="true" />
                    <input
                        type="text"
                        className="pm-input pm-color-control__input"
                        value={stringValue}
                        onChange={(event) => onChange(event.target.value)}
                    />
                </span>
            </div>
        );
    }

    if (definition.valueKind === 'shadow') {
        const stringValue = typeof value === 'string' ? value : '';

        return (
            <label className="pm-token-editor__field">
                <span>CSS box-shadow</span>
                <input type="text" className="pm-input" value={stringValue} onChange={(event) => onChange(event.target.value)} />
            </label>
        );
    }

    if (definition.valueKind === 'text') {
        const stringValue = typeof value === 'string' ? value : '';

        return (
            <label className="pm-token-editor__field">
                <span>Wert</span>
                <input type="text" className="pm-input" value={stringValue} onChange={(event) => onChange(event.target.value)} />
            </label>
        );
    }

    if (definition.valueKind === 'typography') {
        const typo = (typeof value === 'object' && value !== null && ! Array.isArray(value)
            ? value
            : {}) as Record<string, JsonValue>;
        const update = (patch: Partial<TypographyTokenValue>): void => {
            onChange({ ...typo, ...patch } as JsonValue);
        };

        return (
            <div className="pm-token-editor__grid pm-token-editor__grid--two">
                <FieldText label="Font-Family" value={readString(typo.fontFamily)} onChange={(next) => update({ fontFamily: next })} />
                <FieldText label="Font-Size" value={readString(typo.fontSize)} onChange={(next) => update({ fontSize: next })} />
                <FieldText label="Weight" value={readString(typo.fontWeight)} onChange={(next) => update({ fontWeight: next })} />
                <FieldText label="Line-Height" value={readString(typo.lineHeight)} onChange={(next) => update({ lineHeight: next })} />
                <FieldText label="Letter-Spacing" value={readString(typo.letterSpacing)} onChange={(next) => update({ letterSpacing: next })} />
                <FieldText label="Text-Transform" value={readString(typo.textTransform)} onChange={(next) => update({ textTransform: next })} />
            </div>
        );
    }

    if (definition.valueKind === 'button') {
        const button = (typeof value === 'object' && value !== null && ! Array.isArray(value)
            ? value
            : {}) as Record<string, JsonValue>;
        const update = (patch: Partial<ButtonTokenValue>): void => {
            onChange({ ...button, ...patch } as JsonValue);
        };

        return (
            <div className="pm-token-editor__grid pm-token-editor__grid--two">
                <FieldText label="Background" value={readString(button.background)} onChange={(next) => update({ background: next })} />
                <FieldText label="Text-Color" value={readString(button.color)} onChange={(next) => update({ color: next })} />
                <FieldText label="Padding X" value={readString(button.paddingX)} onChange={(next) => update({ paddingX: next })} />
                <FieldText label="Padding Y" value={readString(button.paddingY)} onChange={(next) => update({ paddingY: next })} />
                <FieldText label="Border-Radius" value={readString(button.borderRadius)} onChange={(next) => update({ borderRadius: next })} />
                <FieldText label="Font-Weight" value={readString(button.fontWeight)} onChange={(next) => update({ fontWeight: next })} />
                <FieldText label="Font-Size" value={readString(button.fontSize)} onChange={(next) => update({ fontSize: next })} />
                <FieldText label="Hover Background" value={readString(button.hoverBackground)} onChange={(next) => update({ hoverBackground: next })} />
                <FieldText label="Border" value={readString(button.border)} onChange={(next) => update({ border: next })} />
                <FieldText label="Box-Shadow" value={readString(button.boxShadow)} onChange={(next) => update({ boxShadow: next })} />
            </div>
        );
    }

    return (
        <div className="pm-token-editor__field">
            <span>Wert</span>
            <span className="pm-property-hint">
                <IconChevronDown size={12} /> Editor fuer diesen Tokentyp ist noch nicht verfuegbar.
            </span>
        </div>
    );
}

function FieldText({
    label,
    value,
    onChange,
}: {
    label: string;
    value: string;
    onChange: (next: string) => void;
}): JSX.Element {
    return (
        <label className="pm-token-editor__field">
            <span>{label}</span>
            <input type="text" className="pm-input" value={value} onChange={(event) => onChange(event.target.value)} />
        </label>
    );
}

function describeTokenValue(value: JsonValue): string {
    if (typeof value === 'string') {
        return value;
    }

    if (typeof value === 'number' || typeof value === 'boolean') {
        return String(value);
    }

    if (value && typeof value === 'object' && ! Array.isArray(value)) {
        return Object.entries(value)
            .filter(([, val]) => typeof val === 'string' || typeof val === 'number')
            .map(([key, val]) => `${key}: ${val}`)
            .slice(0, 3)
            .join(' · ');
    }

    return '';
}

function readString(value: JsonValue | undefined): string {
    return typeof value === 'string' ? value : '';
}

function sanitizeTokenId(value: string): string {
    return value.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'token';
}

function suggestTokenId(collection: TokenCollectionName, registry: DesignTokenRegistry): string {
    const existing = new Set(Object.keys(registry[collection] ?? {}));
    let i = 1;

    while (existing.has(`${collection}-${i}`)) {
        i += 1;
    }

    return `${collection}-${i}`;
}

function defaultValueForCollection(definition: TokenCollectionDefinition): JsonValue {
    switch (definition.valueKind) {
        case 'color':
            return '#0f4c5c';
        case 'shadow':
            return '0 4px 12px rgba(0,0,0,0.08)';
        case 'typography':
            return {
                fontFamily: 'Inter, system-ui, sans-serif',
                fontSize: '1rem',
                fontWeight: '400',
                lineHeight: '1.5',
            } as unknown as JsonValue;
        case 'button':
            return {
                background: '#0f4c5c',
                color: '#ffffff',
                paddingX: '20px',
                paddingY: '12px',
                borderRadius: '10px',
                fontWeight: '600',
                fontSize: '0.95rem',
            } as unknown as JsonValue;
        case 'text':
        default:
            return '16px';
    }
}
