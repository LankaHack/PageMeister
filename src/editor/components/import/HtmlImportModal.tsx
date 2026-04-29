import { useEffect, useMemo, useState } from 'react';

import type { BuilderNode, HtmlImportReportItem, HtmlImportResult } from '@editor/types/pageModel';
import { getWidgetDefinition } from '@editor/widgets/widgetRegistry';

type HtmlImportModalProps = {
    open: boolean;
    isBusy: boolean;
    errorMessage: string | null;
    onClose: () => void;
    onPreview: (html: string) => Promise<HtmlImportResult | null>;
    onApply: (result: HtmlImportResult) => void;
};

type WizardStep = 'source' | 'review';
type ReviewTab = 'mapped' | 'warnings' | 'fallback';

type CategorizedNodes = {
    mapped: BuilderNode[];
    warnings: BuilderNode[];
    fallback: BuilderNode[];
};

const SAMPLE_HTML = '<section>\n  <h1>Hallo Welt</h1>\n  <p>Ein Beispielabsatz.</p>\n</section>';

export function HtmlImportModal({
    open,
    isBusy,
    errorMessage,
    onClose,
    onPreview,
    onApply,
}: HtmlImportModalProps): JSX.Element | null {
    const [html, setHtml] = useState('');
    const [step, setStep] = useState<WizardStep>('source');
    const [result, setResult] = useState<HtmlImportResult | null>(null);
    const [reviewTab, setReviewTab] = useState<ReviewTab>('mapped');

    useEffect(() => {
        if (! open) {
            setHtml('');
            setResult(null);
            setStep('source');
            setReviewTab('mapped');
        }
    }, [open]);

    const categorized = useMemo<CategorizedNodes>(() => categorizeNodes(result), [result]);
    const warningItems = useMemo<HtmlImportReportItem[]>(
        () => (result?.report.items ?? []).filter((item) => item.level === 'warning'),
        [result]
    );

    if (! open) {
        return null;
    }

    const handleAnalyse = async (): Promise<void> => {
        const next = await onPreview(html);

        if (! next) {
            return;
        }

        setResult(next);
        setStep('review');
        setReviewTab(pickInitialTab(categorizeNodes(next), next.report.items));
    };

    const handleApply = (): void => {
        if (! result) {
            return;
        }

        onApply(result);
    };

    const counts = {
        mapped: categorized.mapped.length,
        warnings: categorized.warnings.length + warningItems.length,
        fallback: categorized.fallback.length,
    };

    return (
        <div className="pm-import-wizard" role="dialog" aria-modal="true" aria-label="HTML-Import-Assistent">
            <div className="pm-import-wizard__backdrop" onClick={onClose} />
            <div className="pm-import-wizard__panel">
                <header className="pm-import-wizard__head">
                    <div className="pm-import-wizard__head-text">
                        <span className="pm-import-wizard__eyebrow">HTML-Import-Assistent</span>
                        <h2 className="pm-import-wizard__title">
                            {step === 'source' ? 'Quelle einfuegen' : 'Importergebnis pruefen'}
                        </h2>
                        <p className="pm-import-wizard__subtitle">
                            {step === 'source'
                                ? 'Fuege Markup ein. PageMeister analysiert die Struktur, bevor etwas in den Editor uebernommen wird.'
                                : 'Pruefe vor dem finalen Import, was sauber gemappt wurde, wo Warnungen bestehen und welche Bereiche als Custom HTML uebernommen werden.'}
                        </p>
                    </div>
                    <button type="button" className="pm-btn pm-btn--ghost" onClick={onClose}>Schliessen</button>
                </header>

                <ol className="pm-import-wizard__steps" aria-label="Schritte">
                    <WizardStepIndicator index={1} label="Quelle" active={step === 'source'} done={step === 'review'} />
                    <WizardStepIndicator index={2} label="Analyse & Review" active={step === 'review'} done={false} />
                    <WizardStepIndicator index={3} label="Anwenden" active={false} done={false} />
                </ol>

                {step === 'source' && (
                    <SourceStep
                        html={html}
                        isBusy={isBusy}
                        errorMessage={errorMessage}
                        onChange={setHtml}
                        onCancel={onClose}
                        onAnalyse={handleAnalyse}
                        onLoadSample={() => setHtml(SAMPLE_HTML)}
                    />
                )}

                {step === 'review' && result && (
                    <ReviewStep
                        result={result}
                        categorized={categorized}
                        warningItems={warningItems}
                        counts={counts}
                        activeTab={reviewTab}
                        isBusy={isBusy}
                        onChangeTab={setReviewTab}
                        onBack={() => setStep('source')}
                        onApply={handleApply}
                        onCancel={onClose}
                    />
                )}
            </div>
        </div>
    );
}

function WizardStepIndicator({
    index,
    label,
    active,
    done,
}: {
    index: number;
    label: string;
    active: boolean;
    done: boolean;
}): JSX.Element {
    const state = active ? 'is-active' : done ? 'is-done' : 'is-pending';

    return (
        <li className={`pm-import-wizard__step ${state}`}>
            <span className="pm-import-wizard__step-marker" aria-hidden="true">{done ? '\u2713' : index}</span>
            <span className="pm-import-wizard__step-label">{label}</span>
        </li>
    );
}

function SourceStep({
    html,
    isBusy,
    errorMessage,
    onChange,
    onCancel,
    onAnalyse,
    onLoadSample,
}: {
    html: string;
    isBusy: boolean;
    errorMessage: string | null;
    onChange: (value: string) => void;
    onCancel: () => void;
    onAnalyse: () => Promise<void>;
    onLoadSample: () => void;
}): JSX.Element {
    return (
        <div className="pm-import-wizard__body pm-import-wizard__body--single">
            <section className="pm-import-wizard__source">
                <div className="pm-import-wizard__source-head">
                    <label className="pm-import-wizard__label" htmlFor="pm-import-html-input">HTML-Markup</label>
                    <button type="button" className="pm-btn pm-btn--ghost pm-btn--sm" onClick={onLoadSample}>
                        Beispiel laden
                    </button>
                </div>
                <textarea
                    id="pm-import-html-input"
                    className="pm-import-wizard__textarea"
                    value={html}
                    onChange={(event) => onChange(event.target.value)}
                    placeholder="<section>&#10;  <h1>Hallo</h1>&#10;  <p>Beispieltext &#8230;</p>&#10;</section>"
                    spellCheck={false}
                />
                <p className="pm-import-wizard__hint">
                    Du erhaeltst zuerst eine Vorschau mit Mapping-Report. Erst nach deiner Bestaetigung wird das aktuelle Seitenmodell ersetzt.
                </p>
                {errorMessage && <div className="pm-import-wizard__error" role="alert">{errorMessage}</div>}
            </section>

            <footer className="pm-import-wizard__footer">
                <span className="pm-import-wizard__footer-meta">{html.length.toLocaleString('de-DE')} Zeichen</span>
                <div className="pm-import-wizard__footer-actions">
                    <button type="button" className="pm-btn pm-btn--ghost" onClick={onCancel}>Abbrechen</button>
                    <button
                        type="button"
                        className="pm-btn pm-btn--accent"
                        onClick={() => {
                            void onAnalyse();
                        }}
                        disabled={isBusy || html.trim() === ''}
                    >
                        {isBusy ? 'Analysiere\u2026' : 'HTML analysieren'}
                    </button>
                </div>
            </footer>
        </div>
    );
}

function ReviewStep({
    result,
    categorized,
    warningItems,
    counts,
    activeTab,
    isBusy,
    onChangeTab,
    onBack,
    onApply,
    onCancel,
}: {
    result: HtmlImportResult;
    categorized: CategorizedNodes;
    warningItems: HtmlImportReportItem[];
    counts: { mapped: number; warnings: number; fallback: number };
    activeTab: ReviewTab;
    isBusy: boolean;
    onChangeTab: (tab: ReviewTab) => void;
    onBack: () => void;
    onApply: () => void;
    onCancel: () => void;
}): JSX.Element {
    const totalNodes = result.report.mappedNodeCount;
    const cleanShare = totalNodes > 0
        ? Math.round((categorized.mapped.length / totalNodes) * 100)
        : 0;

    return (
        <div className="pm-import-wizard__body">
            <aside className="pm-import-wizard__summary">
                <div className="pm-import-wizard__hero">
                    <span className="pm-import-wizard__hero-eyebrow">Zusammenfassung</span>
                    <span className="pm-import-wizard__hero-value">{cleanShare}%</span>
                    <span className="pm-import-wizard__hero-label">sauber gemappt</span>
                    <div className="pm-import-wizard__hero-bar" aria-hidden="true">
                        <span style={{ width: `${cleanShare}%` }} />
                    </div>
                </div>

                <div className="pm-import-wizard__metrics">
                    <Metric tone="success" label="Sauber gemappt" value={counts.mapped} hint="Erkannte Builder-Knoten" />
                    <Metric tone="warning" label="Warnungen" value={counts.warnings} hint="Manuelle Pruefung empfohlen" />
                    <Metric tone="neutral" label="Custom HTML" value={counts.fallback} hint="Fallback-Bloecke uebernommen" />
                    <Metric tone="muted" label="Ignorierte Tags" value={result.report.ignoredTagCount} hint="Z. B. Scripts, Stylesheets" />
                </div>

                <div className="pm-import-wizard__source-meta">
                    <span>{result.report.sourceLength.toLocaleString('de-DE')} Zeichen analysiert</span>
                </div>
            </aside>

            <section className="pm-import-wizard__review">
                <nav className="pm-import-wizard__tabs" role="tablist" aria-label="Importkategorien">
                    <ReviewTabButton
                        tab="mapped"
                        active={activeTab === 'mapped'}
                        label="Sauber gemappt"
                        count={counts.mapped}
                        tone="success"
                        onSelect={onChangeTab}
                    />
                    <ReviewTabButton
                        tab="warnings"
                        active={activeTab === 'warnings'}
                        label="Warnungen"
                        count={counts.warnings}
                        tone="warning"
                        onSelect={onChangeTab}
                    />
                    <ReviewTabButton
                        tab="fallback"
                        active={activeTab === 'fallback'}
                        label="Custom HTML"
                        count={counts.fallback}
                        tone="neutral"
                        onSelect={onChangeTab}
                    />
                </nav>

                <div className="pm-import-wizard__review-body" role="tabpanel">
                    {activeTab === 'mapped' && (
                        <NodeList
                            nodes={categorized.mapped}
                            tone="success"
                            emptyHint="Keine sauberen Mappings erkannt. Pruefe die Warnungen oder Custom-HTML-Bloecke."
                        />
                    )}
                    {activeTab === 'warnings' && (
                        <WarningPanel nodes={categorized.warnings} items={warningItems} />
                    )}
                    {activeTab === 'fallback' && (
                        <NodeList
                            nodes={categorized.fallback}
                            tone="neutral"
                            emptyHint="Keine Bereiche wurden als Custom HTML uebernommen. Alles konnte gemappt werden."
                            renderExtra={(node) => <FallbackPreview node={node} />}
                        />
                    )}
                </div>
            </section>

            <footer className="pm-import-wizard__footer">
                <span className="pm-import-wizard__footer-meta">
                    Wendest du den Import an, ersetzt PageMeister das aktuelle Seitenmodell. Speichere erst danach.
                </span>
                <div className="pm-import-wizard__footer-actions">
                    <button type="button" className="pm-btn pm-btn--ghost" onClick={onCancel}>Abbrechen</button>
                    <button type="button" className="pm-btn pm-btn--ghost" onClick={onBack}>Zurueck zur Quelle</button>
                    <button
                        type="button"
                        className="pm-btn pm-btn--accent"
                        onClick={onApply}
                        disabled={isBusy}
                    >
                        Import anwenden
                    </button>
                </div>
            </footer>
        </div>
    );
}

function ReviewTabButton({
    tab,
    active,
    label,
    count,
    tone,
    onSelect,
}: {
    tab: ReviewTab;
    active: boolean;
    label: string;
    count: number;
    tone: 'success' | 'warning' | 'neutral';
    onSelect: (tab: ReviewTab) => void;
}): JSX.Element {
    return (
        <button
            type="button"
            role="tab"
            aria-selected={active}
            className={`pm-import-wizard__tab is-tone-${tone}${active ? ' is-active' : ''}`}
            onClick={() => onSelect(tab)}
        >
            <span className="pm-import-wizard__tab-label">{label}</span>
            <span className="pm-import-wizard__tab-count">{count}</span>
        </button>
    );
}

function Metric({
    tone,
    label,
    value,
    hint,
}: {
    tone: 'success' | 'warning' | 'neutral' | 'muted';
    label: string;
    value: number;
    hint: string;
}): JSX.Element {
    return (
        <div className={`pm-import-wizard__metric is-tone-${tone}`}>
            <span className="pm-import-wizard__metric-value">{value}</span>
            <span className="pm-import-wizard__metric-label">{label}</span>
            <span className="pm-import-wizard__metric-hint">{hint}</span>
        </div>
    );
}

function NodeList({
    nodes,
    tone,
    emptyHint,
    renderExtra,
}: {
    nodes: BuilderNode[];
    tone: 'success' | 'warning' | 'neutral';
    emptyHint: string;
    renderExtra?: (node: BuilderNode) => JSX.Element | null;
}): JSX.Element {
    if (nodes.length === 0) {
        return <div className="pm-import-wizard__empty">{emptyHint}</div>;
    }

    return (
        <ul className="pm-import-wizard__list" role="list">
            {nodes.map((node) => (
                <li key={node.id} className={`pm-import-wizard__node is-tone-${tone}`}>
                    <div className="pm-import-wizard__node-head">
                        <span className="pm-import-wizard__node-icon" aria-hidden="true">{nodeIcon(node.type)}</span>
                        <div className="pm-import-wizard__node-text">
                            <strong className="pm-import-wizard__node-title">{nodeTitle(node)}</strong>
                            <span className="pm-import-wizard__node-meta">
                                {widgetTitle(node.type)}
                                {node.importTrace?.domPath && (
                                    <>
                                        <span className="pm-import-wizard__node-meta-divider" aria-hidden="true">/</span>
                                        <code className="pm-import-wizard__dom-path">{node.importTrace.domPath}</code>
                                    </>
                                )}
                            </span>
                        </div>
                    </div>
                    {node.importTrace?.warnings && node.importTrace.warnings.length > 0 && (
                        <ul className="pm-import-wizard__node-warnings" role="list">
                            {node.importTrace.warnings.map((warning, index) => (
                                <li key={index}>{warning}</li>
                            ))}
                        </ul>
                    )}
                    {renderExtra ? renderExtra(node) : null}
                </li>
            ))}
        </ul>
    );
}

function WarningPanel({
    nodes,
    items,
}: {
    nodes: BuilderNode[];
    items: HtmlImportReportItem[];
}): JSX.Element {
    if (nodes.length === 0 && items.length === 0) {
        return (
            <div className="pm-import-wizard__empty">
                Keine Warnungen. Der Import konnte die Struktur sauber uebernehmen.
            </div>
        );
    }

    return (
        <div className="pm-import-wizard__warnings">
            {nodes.length > 0 && (
                <NodeList
                    nodes={nodes}
                    tone="warning"
                    emptyHint=""
                />
            )}

            {items.length > 0 && (
                <section className="pm-import-wizard__report-items" aria-label="Allgemeine Warnungen">
                    <h4 className="pm-import-wizard__section-title">Allgemeine Hinweise</h4>
                    <ul className="pm-import-wizard__list" role="list">
                        {items.map((item, index) => (
                            <li key={`${item.code}-${index}`} className="pm-import-wizard__node is-tone-warning">
                                <div className="pm-import-wizard__node-head">
                                    <span className="pm-import-wizard__node-icon" aria-hidden="true">!</span>
                                    <div className="pm-import-wizard__node-text">
                                        <strong className="pm-import-wizard__node-title">{item.message}</strong>
                                        <span className="pm-import-wizard__node-meta">
                                            <code className="pm-import-wizard__dom-path">{item.code}</code>
                                            {item.domPath && (
                                                <>
                                                    <span className="pm-import-wizard__node-meta-divider" aria-hidden="true">/</span>
                                                    <code className="pm-import-wizard__dom-path">{item.domPath}</code>
                                                </>
                                            )}
                                        </span>
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </div>
    );
}

function FallbackPreview({ node }: { node: BuilderNode }): JSX.Element | null {
    const raw = typeof node.props.html === 'string' ? node.props.html : null;

    if (! raw) {
        return null;
    }

    const trimmed = raw.length > 280 ? `${raw.slice(0, 280)}\u2026` : raw;

    return (
        <pre className="pm-import-wizard__html-preview" aria-label="HTML-Auszug">{trimmed}</pre>
    );
}

function categorizeNodes(result: HtmlImportResult | null): CategorizedNodes {
    if (! result) {
        return { mapped: [], warnings: [], fallback: [] };
    }

    const mapped: BuilderNode[] = [];
    const warnings: BuilderNode[] = [];
    const fallback: BuilderNode[] = [];

    for (const node of Object.values(result.page.nodes)) {
        if (node.type === 'html') {
            fallback.push(node);

            continue;
        }

        const traceWarnings = node.importTrace?.warnings ?? [];

        if (traceWarnings.length > 0) {
            warnings.push(node);

            continue;
        }

        if (node.importTrace?.source === 'html-import') {
            mapped.push(node);
        }
    }

    const sortByDomPath = (left: BuilderNode, right: BuilderNode): number => {
        const leftPath = left.importTrace?.domPath ?? '';
        const rightPath = right.importTrace?.domPath ?? '';

        return leftPath.localeCompare(rightPath);
    };

    mapped.sort(sortByDomPath);
    warnings.sort(sortByDomPath);
    fallback.sort(sortByDomPath);

    return { mapped, warnings, fallback };
}

function pickInitialTab(categorized: CategorizedNodes, items: HtmlImportReportItem[]): ReviewTab {
    const warningItemCount = items.filter((item) => item.level === 'warning').length;

    if (categorized.warnings.length + warningItemCount > 0) {
        return 'warnings';
    }

    if (categorized.fallback.length > 0) {
        return 'fallback';
    }

    return 'mapped';
}

function nodeIcon(type: string): string {
    switch (type) {
        case 'heading':
            return 'H';
        case 'text':
            return 'T';
        case 'image':
            return '\u25A2';
        case 'button':
            return '\u25B6';
        case 'section':
            return '\u00A7';
        case 'container':
            return '\u25A3';
        case 'html':
            return '<>';
        default:
            return '\u2022';
    }
}

function nodeTitle(node: BuilderNode): string {
    if (node.meta.customName && node.meta.customName !== '') {
        return node.meta.customName;
    }

    if (typeof node.props.text === 'string' && node.props.text !== '') {
        const text = node.props.text.trim();

        return text.length > 64 ? `${text.slice(0, 64)}\u2026` : text;
    }

    if (typeof node.props.label === 'string' && node.props.label !== '') {
        return node.props.label;
    }

    return node.label;
}

function widgetTitle(type: string): string {
    return getWidgetDefinition(type)?.title ?? type;
}