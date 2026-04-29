import { useEffect, useRef, useState } from 'react';

import {
    IconDesktop,
    IconExport,
    IconEye,
    IconHistory,
    IconImport,
    IconLayers,
    IconMobile,
    IconPalette,
    IconRedo,
    IconRocket,
    IconSave,
    IconTablet,
    IconUndo,
} from '@components/icons/Icons';
import type { Viewport } from '@stores/editorStore';
import type { PageHistoryEntry } from '@stores/pageCommands';
import { classNames } from '@utils/classNames';

type TopbarProps = {
    pageName: string;
    viewport: Viewport;
    onViewportChange: (viewport: Viewport) => void;
    canUndo: boolean;
    canRedo: boolean;
    historyEntries: PageHistoryEntry[];
    onUndo: () => void;
    onRedo: () => void;
    canSave: boolean;
    isSaving: boolean;
    onSave: () => void;
    onOpenTokens: () => void;
    onOpenImport: () => void;
    onExport: () => void;
    isExporting: boolean;
    isWireframeMode: boolean;
    onToggleWireframeMode: () => void;
};

const VIEWPORT_OPTIONS: Array<{ id: Viewport; label: string; Icon: typeof IconDesktop }> = [
    { id: 'desktop', label: 'Desktop', Icon: IconDesktop },
    { id: 'tablet', label: 'Tablet', Icon: IconTablet },
    { id: 'mobile', label: 'Mobil', Icon: IconMobile },
];

export function Topbar({
    pageName,
    viewport,
    onViewportChange,
    canUndo,
    canRedo,
    historyEntries,
    onUndo,
    onRedo,
    canSave,
    isSaving,
    onSave,
    onOpenTokens,
    onOpenImport,
    onExport,
    isExporting,
    isWireframeMode,
    onToggleWireframeMode,
}: TopbarProps): JSX.Element {
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
    const [feedback, setFeedback] = useState<{ id: number; label: string; tone: 'success' | 'error' } | null>(null);
    const previousSaving = useRef<boolean>(isSaving);
    const previousExporting = useRef<boolean>(isExporting);

    useEffect(() => {
        if (previousSaving.current && ! isSaving) {
            setFeedback({ id: Date.now(), label: 'Gespeichert', tone: 'success' });
        }

        previousSaving.current = isSaving;
    }, [isSaving]);

    useEffect(() => {
        if (previousExporting.current && ! isExporting) {
            setFeedback({ id: Date.now(), label: 'Export bereit', tone: 'success' });
        }

        previousExporting.current = isExporting;
    }, [isExporting]);

    useEffect(() => {
        if (! feedback) {
            return;
        }

        const timeoutId = window.setTimeout(() => setFeedback(null), 2000);

        return () => window.clearTimeout(timeoutId);
    }, [feedback]);

    return (
        <header className="pm-topbar" role="banner">
            <div className="pm-topbar__brand">
                <span className="pm-topbar__logo" aria-hidden="true">PM</span>
                <span className="pm-topbar__brand-name">PageMeister</span>
            </div>

            <div className="pm-topbar__page" title={pageName}>
                <span className="pm-topbar__page-eyebrow">Aktive Seite</span>
                <span className="pm-topbar__page-name">{pageName}</span>
            </div>

            <div className="pm-topbar__group" role="group" aria-label="Verlauf">
                <button
                    type="button"
                    className="pm-btn pm-btn--icon"
                    aria-label="Rueckgaengig"
                    title="Rueckgaengig (Ctrl+Z)"
                    onClick={onUndo}
                    disabled={! canUndo}
                >
                    <IconUndo />
                </button>
                <button
                    type="button"
                    className="pm-btn pm-btn--icon"
                    aria-label="Wiederherstellen"
                    title="Wiederherstellen (Ctrl+Shift+Z)"
                    onClick={onRedo}
                    disabled={! canRedo}
                >
                    <IconRedo />
                </button>
                <div className="pm-topbar__history">
                    <button
                        type="button"
                        className="pm-btn pm-btn--icon"
                        aria-label="Verlauf oeffnen"
                        aria-expanded={isHistoryOpen}
                        title="Verlauf"
                        onClick={() => setIsHistoryOpen((current) => ! current)}
                    >
                        <IconHistory />
                    </button>
                    {isHistoryOpen && (
                        <div className="pm-topbar__history-popover" role="dialog" aria-label="Command-Historie">
                            <div className="pm-topbar__history-head">
                                <strong>Historie</strong>
                                <span>{historyEntries.length} Eintraege</span>
                            </div>
                            <ol className="pm-topbar__history-list">
                                {historyEntries.map((entry) => (
                                    <li
                                        key={entry.id}
                                        className={classNames(
                                            'pm-topbar__history-item',
                                            `is-${entry.state}`,
                                            entry.isUndoTarget ? 'is-undo-target' : '',
                                            entry.isRedoTarget ? 'is-redo-target' : ''
                                        )}
                                    >
                                        <span className="pm-topbar__history-item-title">{entry.label}</span>
                                        <span className="pm-topbar__history-item-meta">
                                            {formatHistoryState(entry)} · {formatHistoryTime(entry.createdAt)}
                                        </span>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    )}
                </div>
            </div>

            <div className="pm-topbar__spacer">
                <div className="pm-topbar__viewports" role="group" aria-label="Ansicht waehlen">
                    {VIEWPORT_OPTIONS.map(({ id, label, Icon }) => (
                        <button
                            key={id}
                            type="button"
                            className="pm-topbar__viewport"
                            aria-pressed={viewport === id}
                            aria-label={label}
                            title={label}
                            onClick={() => onViewportChange(id)}
                        >
                            <Icon size={16} />
                        </button>
                    ))}
                </div>
            </div>

            <div className="pm-topbar__group" role="group" aria-label="Globale Aktionen">
                <button
                    type="button"
                    className="pm-btn pm-btn--ghost"
                    title="Wireframe-Modus"
                    aria-pressed={isWireframeMode}
                    onClick={onToggleWireframeMode}
                >
                    <IconLayers /> Wireframe
                </button>
                <button type="button" className="pm-btn pm-btn--ghost" title="Globale Styles" onClick={onOpenTokens}>
                    <IconPalette /> Styles
                </button>
                <button type="button" className="pm-btn pm-btn--ghost" title="Vorschau im neuen Tab">
                    <IconEye /> Vorschau
                </button>
            </div>

            <div className={classNames('pm-topbar__group', 'pm-topbar__group--actions')} role="group" aria-label="Daten">
                <button type="button" className="pm-btn pm-btn--ghost" title="HTML importieren" onClick={onOpenImport}>
                    <IconImport /> Import
                </button>
                <button
                    type="button"
                    className="pm-btn pm-btn--ghost"
                    title="HTML exportieren"
                    onClick={onExport}
                    disabled={isExporting}
                    aria-busy={isExporting}
                >
                    <IconExport /> {isExporting ? 'Exportiere…' : 'Export'}
                </button>
            </div>

            <div className="pm-topbar__group" role="group" aria-label="Veroeffentlichung">
                <span className="pm-topbar__live" role="status" aria-live="polite">
                    {feedback && (
                        <span
                            key={feedback.id}
                            className={classNames(
                                'pm-topbar__feedback',
                                feedback.tone === 'error' ? 'pm-topbar__feedback--error' : ''
                            )}
                        >
                            <span className="pm-topbar__feedback-dot" aria-hidden="true" />
                            {feedback.label}
                        </span>
                    )}
                </span>
                <button
                    type="button"
                    className="pm-btn pm-btn--soft"
                    onClick={onSave}
                    disabled={! canSave || isSaving}
                    aria-busy={isSaving}
                >
                    <IconSave /> {isSaving ? 'Speichere…' : 'Speichern'}
                </button>
                <button type="button" className="pm-btn pm-btn--accent pm-btn--lg">
                    <IconRocket /> Veroeffentlichen
                </button>
            </div>
        </header>
    );
}

function formatHistoryState(entry: PageHistoryEntry): string {
    if (entry.state === 'current') {
        return 'Aktuell';
    }

    if (entry.state === 'future') {
        return entry.isRedoTarget ? 'Redo' : 'Zukunft';
    }

    return entry.isUndoTarget ? 'Undo' : 'Vergangenheit';
}

function formatHistoryTime(value: string): string {
    return new Date(value).toLocaleTimeString('de-DE', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    });
}
