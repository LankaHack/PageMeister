import { useMemo, useState, type ReactNode } from 'react';

import { IconBlocks, IconEye, IconEyeOff } from '@components/icons/Icons';
import {
    isTokenReference,
    listTokensInCollection,
    makeTokenReference,
    suggestTokenCollectionForKey,
    TOKEN_COLLECTIONS,
    type TokenCollectionDefinition,
} from '@editor/design-system/designTokens';
import {
    getBreakpointCascade,
    hasResponsiveOverride,
    resolveResponsiveStringValue,
    resolveResponsiveStyleValue,
} from '@editor/responsive/responsiveEngine';
import type { BreakpointName, BuilderNode, BuilderPageModel, StyleValue, TokenCollectionName } from '@editor/types/pageModel';
import {
    getWidgetDefinition,
    type FrontendRenderResult,
    type WidgetControlDefinition,
} from '@editor/widgets/widgetRegistry';

type PropertyTab =
    | 'content'
    | 'layout'
    | 'style'
    | 'responsive'
    | 'animation'
    | 'advanced'
    | 'data';

type RightSidebarProps = {
    selectedNode: BuilderNode | null;
    page: BuilderPageModel;
    viewport: BreakpointName;
    onUpdateNodeProp: (nodeId: string, key: string, value: string) => void;
    onUpdateNodeStyle: (nodeId: string, breakpoint: BreakpointName, key: string, value: StyleValue | undefined) => void;
    onSetNodeVisibility: (nodeId: string, breakpoint: BreakpointName, visible: boolean) => void;
};

const PRIMARY_TABS: Array<{ id: PropertyTab; label: string }> = [
    { id: 'content', label: 'Inhalt' },
    { id: 'layout', label: 'Layout' },
    { id: 'style', label: 'Style' },
];

const SECONDARY_TABS: Array<{ id: PropertyTab; label: string }> = [
    { id: 'responsive', label: 'Responsiv' },
    { id: 'animation', label: 'Animation' },
    { id: 'advanced', label: 'Erweitert' },
    { id: 'data', label: 'Datenbindung' },
];

const ALL_TABS: Array<{ id: PropertyTab; label: string }> = [...PRIMARY_TABS, ...SECONDARY_TABS];

const VIEWPORT_LABEL: Record<BreakpointName, string> = {
    desktop: 'Desktop',
    tablet: 'Tablet',
    mobile: 'Mobil',
};

export function RightSidebar({
    selectedNode,
    page,
    viewport,
    onUpdateNodeProp,
    onUpdateNodeStyle,
    onSetNodeVisibility,
}: RightSidebarProps): JSX.Element {
    const [activeTab, setActiveTab] = useState<PropertyTab>('content');
    const definition = selectedNode ? getWidgetDefinition(selectedNode.type) : null;

    const frontendDefinition = useMemo<FrontendRenderResult | null>(() => {
        if (! selectedNode || ! definition) {
            return null;
        }

        return definition.renderFrontend({
            node: selectedNode,
            childrenHtml: '<!-- child widgets -->',
        });
    }, [definition, selectedNode]);

    const controls = useMemo(() => {
        if (! definition) {
            return [];
        }

        switch (activeTab) {
            case 'content':
            case 'layout':
            case 'style':
            case 'advanced':
                return definition.controls.filter((control) => control.group === activeTab);
            default:
                return [];
        }
    }, [activeTab, definition]);

    return (
        <aside className="pm-sidebar pm-sidebar--right" aria-label="Eigenschaften">
            <div className="pm-properties__head">
                <div className="pm-properties__head-row">
                    <span className="pm-properties__eyebrow">Auswahl</span>
                    <span className="pm-properties__viewport-pill" title={`Aktiver Breakpoint: ${VIEWPORT_LABEL[viewport]}`}>
                        {VIEWPORT_LABEL[viewport]}
                    </span>
                </div>
                <h2 className="pm-properties__title">
                    {selectedNode ? (selectedNode.meta.customName || selectedNode.label) : 'Keine Auswahl'}
                </h2>
                <p className="pm-properties__subtitle">
                    {selectedNode && definition
                        ? `${definition.title} · ${selectedNode.type}`
                        : 'Waehle ein Element im Canvas oder Navigator aus, um seine Eigenschaften hier zu bearbeiten.'}
                </p>
            </div>

            <div className="pm-properties__tabs" role="tablist" aria-label="Eigenschaften-Bereiche">
                <div className="pm-properties__tabs-primary">
                    {PRIMARY_TABS.map(({ id, label }) => (
                        <button
                            key={id}
                            type="button"
                            role="tab"
                            aria-selected={activeTab === id}
                            className="pm-properties__tab pm-properties__tab--primary"
                            onClick={() => setActiveTab(id)}
                        >
                            {label}
                        </button>
                    ))}
                </div>
                <div className="pm-properties__tabs-secondary" role="tablist" aria-label="Weitere Bereiche">
                    {SECONDARY_TABS.map(({ id, label }) => (
                        <button
                            key={id}
                            type="button"
                            role="tab"
                            aria-selected={activeTab === id}
                            className="pm-properties__tab pm-properties__tab--secondary"
                            onClick={() => setActiveTab(id)}
                        >
                            {label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="pm-properties__body" role="tabpanel" key={selectedNode ? `${selectedNode.id}:${activeTab}` : 'empty'}>
                {! selectedNode || ! definition ? (
                    <div className="pm-empty-state">
                        <span className="pm-empty-state__icon" aria-hidden="true"><IconBlocks size={22} /></span>
                        <h4 className="pm-empty-state__title">Keine Auswahl</h4>
                        <p className="pm-empty-state__text">
                            Waehle ein Element im Canvas oder Navigator, um seine Eigenschaften zu bearbeiten.
                        </p>
                        <span className="pm-empty-state__hint">Tipp · Esc loescht die Auswahl</span>
                    </div>
                ) : (
                    <>
                        {activeTab === 'responsive' ? (
                            <ResponsivePanel
                                node={selectedNode}
                                viewport={viewport}
                                onSetNodeVisibility={onSetNodeVisibility}
                            />
                        ) : controls.length > 0 ? (
                            <PropertyGroup title={ALL_TABS.find((tab) => tab.id === activeTab)?.label ?? 'Eigenschaften'}>
                                {controls.map((control) => (
                                    <PropertyControl
                                        key={control.key}
                                        control={control}
                                        node={selectedNode}
                                        page={page}
                                        viewport={viewport}
                                        onUpdateNodeProp={onUpdateNodeProp}
                                        onUpdateNodeStyle={onUpdateNodeStyle}
                                    />
                                ))}
                            </PropertyGroup>
                        ) : (
                            <PropertyGroup title="Hinweis">
                                <p className="pm-property-hint">
                                    {emptyTabMessage(activeTab)}
                                </p>
                            </PropertyGroup>
                        )}

                        <PropertyGroup title="Element">
                            <PropertyRow label="Widget">
                                <span className="pm-property-value">{definition.title}</span>
                            </PropertyRow>
                            <PropertyRow label="Node-ID">
                                <code className="pm-inline-code">{selectedNode.id}</code>
                            </PropertyRow>
                            <PropertyRow label="Kinder">
                                <span className="pm-property-value">{selectedNode.childIds.length}</span>
                            </PropertyRow>
                        </PropertyGroup>

                        {frontendDefinition && (
                            <PropertyGroup title="Frontend-Render-Definition">
                                <PropertyRow label="Tag">
                                    <code className="pm-inline-code">{frontendDefinition.tagName}</code>
                                </PropertyRow>
                                <PropertyRow label="Attribute">
                                    <code className="pm-inline-code pm-inline-code--wrap">{formatAttributes(frontendDefinition.attributes)}</code>
                                </PropertyRow>
                                <PropertyRow label="HTML">
                                    <code className="pm-inline-code pm-inline-code--wrap">{frontendDefinition.html || '—'}</code>
                                </PropertyRow>
                            </PropertyGroup>
                        )}
                    </>
                )}
            </div>
        </aside>
    );
}

function PropertyControl({
    control,
    node,
    page,
    viewport,
    onUpdateNodeProp,
    onUpdateNodeStyle,
}: {
    control: WidgetControlDefinition;
    node: BuilderNode;
    page: BuilderPageModel;
    viewport: BreakpointName;
    onUpdateNodeProp: (nodeId: string, key: string, value: string) => void;
    onUpdateNodeStyle: (nodeId: string, breakpoint: BreakpointName, key: string, value: StyleValue | undefined) => void;
}): JSX.Element {
    const isStyleControl = control.mode === 'style';
    const propValue = typeof node.props[control.key] === 'string' ? String(node.props[control.key]) : '';
    const responsiveValue = resolveResponsiveStringValue(node.styles, viewport, control.key, propValue, page.designTokens);
    const rawStyleValue = isStyleControl
        ? resolveResponsiveStyleValue(node.styles, viewport, control.key)
        : { value: undefined, sourceBreakpoint: null };
    const linkedTokenRef = isStyleControl && isTokenReference(rawStyleValue.value) ? rawStyleValue.value : null;
    const value = isStyleControl ? responsiveValue.stringValue : propValue;
    const isOverridden = isStyleControl ? hasResponsiveOverride(node.styles, viewport, control.key) : false;
    const inheritanceLabel = isStyleControl ? buildInheritanceLabel(viewport, responsiveValue.sourceBreakpoint) : undefined;
    const tokenCollection = isStyleControl ? inferTokenCollection(control) : null;
    const tokenDefinition = tokenCollection
        ? TOKEN_COLLECTIONS.find((collection) => collection.id === tokenCollection) ?? null
        : null;
    const linkedToken = linkedTokenRef ? page.designTokens[linkedTokenRef.collection]?.[linkedTokenRef.tokenId] ?? null : null;

    const handleChange = (next: string): void => {
        if (isStyleControl) {
            onUpdateNodeStyle(node.id, viewport, control.key, next);

            return;
        }

        onUpdateNodeProp(node.id, control.key, next);
    };

    const handleReset = (): void => {
        if (! isStyleControl) {
            return;
        }

        onUpdateNodeStyle(node.id, viewport, control.key, undefined);
    };

    const handleLinkToken = (collection: TokenCollectionName, tokenId: string): void => {
        if (! isStyleControl) {
            return;
        }

        const fallback = typeof responsiveValue.stringValue === 'string' ? responsiveValue.stringValue : undefined;
        onUpdateNodeStyle(node.id, viewport, control.key, makeTokenReference(collection, tokenId, fallback));
    };

    const handleUnlinkToken = (): void => {
        if (! isStyleControl) {
            return;
        }

        const fallback = linkedTokenRef?.fallback;
        onUpdateNodeStyle(
            node.id,
            viewport,
            control.key,
            typeof fallback === 'string' ? fallback : undefined
        );
    };

    return (
        <PropertyRow
            label={control.label}
            hint={control.description}
            badge={inheritanceLabel}
            actions={(
                <div className="pm-property-row__actions">
                    {isStyleControl && tokenDefinition && (
                        <TokenLinkControl
                            collection={tokenDefinition}
                            registry={page.designTokens}
                            linkedTokenId={linkedTokenRef?.tokenId ?? null}
                            onLink={(tokenId) => handleLinkToken(tokenDefinition.id, tokenId)}
                            onUnlink={handleUnlinkToken}
                        />
                    )}
                    {isStyleControl && isOverridden && (
                        <button type="button" className="pm-property-row__reset" onClick={handleReset}>
                            Reset
                        </button>
                    )}
                </div>
            )}
        >
            {linkedToken ? (
                <span className="pm-token-chip" title={`${tokenDefinition?.label ?? ''}: ${linkedToken.id}`}>
                    <span className="pm-token-chip__dot" aria-hidden="true" />
                    <span className="pm-token-chip__label">{linkedToken.label}</span>
                </span>
            ) : (
                renderControl(control, value, handleChange)
            )}
        </PropertyRow>
    );
}

function TokenLinkControl({
    collection,
    registry,
    linkedTokenId,
    onLink,
    onUnlink,
}: {
    collection: TokenCollectionDefinition;
    registry: BuilderPageModel['designTokens'];
    linkedTokenId: string | null;
    onLink: (tokenId: string) => void;
    onUnlink: () => void;
}): JSX.Element {
    const [isOpen, setIsOpen] = useState(false);
    const tokens = listTokensInCollection(registry, collection.id);

    if (linkedTokenId) {
        return (
            <button type="button" className="pm-property-row__reset" onClick={onUnlink} title="Token-Verknuepfung loesen">
                Loesen
            </button>
        );
    }

    return (
        <span className="pm-token-link">
            <button
                type="button"
                className="pm-property-row__reset"
                onClick={() => setIsOpen((prev) => ! prev)}
                title={`${collection.label} verknuepfen`}
            >
                Verknuepfen
            </button>
            {isOpen && (
                <div className="pm-token-link__menu" role="menu">
                    {tokens.length === 0 ? (
                        <span className="pm-property-hint">Noch keine {collection.label}-Tokens vorhanden.</span>
                    ) : (
                        tokens.map((token) => (
                            <button
                                key={token.id}
                                type="button"
                                className="pm-token-link__item"
                                onClick={() => {
                                    setIsOpen(false);
                                    onLink(token.id);
                                }}
                            >
                                {token.label}
                            </button>
                        ))
                    )}
                </div>
            )}
        </span>
    );
}

function inferTokenCollection(control: WidgetControlDefinition): TokenCollectionName | null {
    if (control.type === 'color') {
        return 'colors';
    }

    return suggestTokenCollectionForKey(control.key);
}

function ResponsivePanel({
    node,
    viewport,
    onSetNodeVisibility,
}: {
    node: BuilderNode;
    viewport: BreakpointName;
    onSetNodeVisibility: (nodeId: string, breakpoint: BreakpointName, visible: boolean) => void;
}): JSX.Element {
    const cascade = getBreakpointCascade(viewport);
    const localOverrides = Object.keys(node.styles[viewport]).filter((key) => node.styles[viewport][key] !== undefined);

    return (
        <>
            <PropertyGroup title="Vererbungslogik">
                <p className="pm-property-hint">
                    Werte werden von links nach rechts vererbt. Der aktive Breakpoint ueberschreibt nur explizit gesetzte Werte.
                </p>
                <div className="pm-responsive-cascade" aria-label="Breakpoint-Kaskade">
                    {cascade.map((breakpoint) => (
                        <span
                            key={breakpoint}
                            className={`pm-responsive-cascade__item${breakpoint === viewport ? ' is-active' : ''}`}
                        >
                            {VIEWPORT_LABEL[breakpoint]}
                        </span>
                    ))}
                </div>
            </PropertyGroup>

            <PropertyGroup title="Sichtbarkeit">
                <PropertyRow label="Aktiv">
                    <div className="pm-segmented" role="radiogroup" aria-label="Sichtbarkeit">
                        <button
                            type="button"
                            role="radio"
                            aria-checked={node.visibility[viewport] !== false}
                            className={`pm-segmented__option${node.visibility[viewport] !== false ? ' is-active' : ''}`}
                            onClick={() => onSetNodeVisibility(node.id, viewport, true)}
                        >
                            <IconEye size={14} /> An
                        </button>
                        <button
                            type="button"
                            role="radio"
                            aria-checked={node.visibility[viewport] === false}
                            className={`pm-segmented__option${node.visibility[viewport] === false ? ' is-active' : ''}`}
                            onClick={() => onSetNodeVisibility(node.id, viewport, false)}
                        >
                            <IconEyeOff size={14} /> Aus
                        </button>
                    </div>
                </PropertyRow>
                <div className="pm-responsive-visibility-list">
                    {(Object.keys(VIEWPORT_LABEL) as BreakpointName[]).map((breakpoint) => (
                        <div key={breakpoint} className="pm-responsive-visibility-list__item">
                            <span>{VIEWPORT_LABEL[breakpoint]}</span>
                            <span className={`pm-responsive-visibility-list__value${node.visibility[breakpoint] ? ' is-visible' : ' is-hidden'}`}>
                                {node.visibility[breakpoint] ? 'Sichtbar' : 'Versteckt'}
                            </span>
                        </div>
                    ))}
                </div>
            </PropertyGroup>

            <PropertyGroup title="Aktive Overrides">
                {localOverrides.length > 0 ? (
                    <div className="pm-responsive-overrides">
                        {localOverrides.map((key) => (
                            <span key={key} className="pm-responsive-overrides__chip">{key}</span>
                        ))}
                    </div>
                ) : (
                    <p className="pm-property-hint">
                        Fuer {VIEWPORT_LABEL[viewport]} sind aktuell keine eigenen Style-Overrides gesetzt.
                    </p>
                )}
            </PropertyGroup>
        </>
    );
}

function renderControl(
    control: WidgetControlDefinition,
    value: string,
    onChange: (next: string) => void
): ReactNode {
    switch (control.type) {
        case 'textarea':
            return (
                <textarea
                    className="pm-textarea"
                    value={value}
                    placeholder={control.placeholder}
                    onChange={(event) => onChange(event.target.value)}
                />
            );

        case 'select':
            return (
                <select
                    className="pm-select"
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                >
                    {(control.options ?? []).map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                </select>
            );

        case 'segmented':
            return (
                <div className="pm-segmented" role="radiogroup" aria-label={control.label}>
                    {(control.options ?? []).map((option) => {
                        const isActive = value === option.value;

                        return (
                            <button
                                key={option.value}
                                type="button"
                                role="radio"
                                aria-checked={isActive}
                                title={option.hint ?? option.label}
                                className={`pm-segmented__option${isActive ? ' is-active' : ''}`}
                                onClick={() => onChange(option.value)}
                            >
                                {option.label}
                            </button>
                        );
                    })}
                </div>
            );

        case 'color':
            return (
                <div className="pm-color-control">
                    <span
                        className="pm-color-control__swatch"
                        style={{ background: value || 'transparent' }}
                        aria-hidden="true"
                    />
                    <input
                        type="text"
                        className="pm-input pm-color-control__input"
                        value={value}
                        placeholder={control.placeholder ?? '#000000'}
                        onChange={(event) => onChange(event.target.value)}
                    />
                </div>
            );

        case 'number':
            return (
                <div className="pm-number-control">
                    <input
                        type="number"
                        className="pm-input pm-number-control__input"
                        value={value}
                        min={control.min}
                        max={control.max}
                        step={control.step ?? 1}
                        placeholder={control.placeholder}
                        onChange={(event) => onChange(event.target.value)}
                    />
                    {control.unit && <span className="pm-number-control__unit">{control.unit}</span>}
                </div>
            );

        case 'url':
            return (
                <input
                    type="url"
                    className="pm-input"
                    value={value}
                    placeholder={control.placeholder}
                    onChange={(event) => onChange(event.target.value)}
                />
            );

        case 'image':
        case 'text':
        default:
            return (
                <input
                    type="text"
                    className="pm-input"
                    value={value}
                    placeholder={control.placeholder}
                    onChange={(event) => onChange(event.target.value)}
                />
            );
    }
}

function buildInheritanceLabel(viewport: BreakpointName, sourceBreakpoint: BreakpointName | null): string | undefined {
    if (! sourceBreakpoint) {
        return undefined;
    }

    if (sourceBreakpoint === viewport) {
        return `${VIEWPORT_LABEL[viewport]} lokal`;
    }

    return `Von ${VIEWPORT_LABEL[sourceBreakpoint]}`;
}

function formatAttributes(attributes: Record<string, string>): string {
    const entries = Object.entries(attributes).filter(([, value]) => value !== '');

    if (entries.length === 0) {
        return '—';
    }

    return entries.map(([key, value]) => `${key}="${value}"`).join(' ');
}

function emptyTabMessage(tab: PropertyTab): string {
    switch (tab) {
        case 'animation':
            return 'Animations-Controls sind vorbereitet, aber fuer die Basis-Widgets noch nicht aktiv.';
        case 'data':
            return 'Datenbindungen sind im Seitenmodell vorhanden, fuer Basis-Widgets aber noch nicht belegt.';
        default:
            return 'Fuer diesen Bereich gibt es beim aktuell gewaehlten Widget noch keine spezifischen Controls.';
    }
}

function PropertyGroup({ title, children }: { title: string; children: ReactNode }): JSX.Element {
    return (
        <section className="pm-property-group">
            <h4 className="pm-property-group__title">{title}</h4>
            {children}
        </section>
    );
}

function PropertyRow({
    label,
    children,
    hint,
    badge,
    actions,
}: {
    label: string;
    children: ReactNode;
    hint?: string;
    badge?: string;
    actions?: ReactNode;
}): JSX.Element {
    return (
        <div className="pm-property-row">
            <div className="pm-property-row__label-wrap">
                <span className="pm-property-row__label">{label}</span>
                {badge && <span className="pm-property-row__badge">{badge}</span>}
            </div>
            <div className="pm-property-row__control">
                {children}
                {actions && <div className="pm-property-row__actions">{actions}</div>}
                {hint && <span className="pm-property-row__hint">{hint}</span>}
            </div>
        </div>
    );
}