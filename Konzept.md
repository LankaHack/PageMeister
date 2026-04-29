# PageMeister - Konzept, Funktionskatalog und Entwickler-Manual

## 1. Produktvision

PageMeister soll kein weiterer klassischer WordPress-Page-Builder sein, sondern eine visuelle Web-Produktionsplattform innerhalb von WordPress. Das Ziel ist ein System, das Inhalte visuell, strukturiert und performant erstellt, ohne die Nutzer dauerhaft an WordPress zu binden. Der Builder ist deshalb nicht nur Editor, sondern auch Uebersetzer zwischen WordPress-internen Datenstrukturen und portablem Frontend-Code.

Der Kernansatz lautet:

- visuelles Arbeiten ohne Backend-Frontend-Bruch
- komponentenbasiertes, sauberes Seitenmodell statt Shortcode-Abhaengigkeit
- globale Designsteuerung statt inkonsistenter Einzelanpassungen
- responsive Bearbeitung als Standard, nicht als Zusatz
- HTML-Import und HTML-Export als zentrales Alleinstellungsmerkmal
- performante Ausgabe mit minimalem Markup und gezieltem Asset-Loading

Damit adressiert PageMeister drei Zielgruppen gleichzeitig:

- Redakteure, die schnell visuell arbeiten wollen
- Agenturen, die wiederverwendbare Designsysteme und stabile Prozesse benoetigen
- Entwickler, die Kontrolle ueber sauberen Output, Portabilitaet und Erweiterbarkeit erwarten

## 2. Strategische Positionierung

PageMeister positioniert sich gegen klassische Builder wie Elementor oder Divi durch folgende Differenzierungsmerkmale:

1. WordPress als Produktionsumgebung, nicht als Laufzeit-Zwang.
2. Interne Seitenmodelle werden bewusst so aufgebaut, dass HTML-Export ohne WordPress moeglich bleibt.
3. HTML-Import analysiert bestehende Seiten und transformiert sie in bearbeitbare Builder-Knoten.
4. Das System erzeugt keine schwer wartbaren Shortcode-Strukturen, sondern ein deklaratives Seitenmodell.
5. Designsystem, Performance und Entwicklerfreundlichkeit werden von Anfang an als Kern des Produkts behandelt.

## 3. Produktprinzipien

### 3.1 Editor First

Der Editor ist der zentrale Ort der Arbeit. Nutzer bearbeiten Inhalte direkt auf der Seite, sehen Aenderungen sofort und muessen nicht zwischen verschiedenen Ansichten wechseln.

### 3.2 Clean Output

Die Datenstruktur darf intern komplex sein, aber der Frontend-Output muss schlank, semantisch und portabel bleiben.

### 3.3 Portable Pages

Jede Seite soll so modelliert werden, dass sie spaeter auch ausserhalb von WordPress sinnvoll exportiert und betrieben werden kann.

### 3.4 Design System statt Einzelchaos

Globale Tokens fuer Farben, Typografie, Spacing, Breakpoints und Effekte bilden die Grundlage fuer konsistente Seiten.

### 3.5 Progressive Complexity

Einsteiger sollen schnell starten koennen, Profis erhalten tiefere Werkzeuge wie Navigator, History, responsives Feintuning, Custom CSS, Conditions und Import-Workflows.

## 4. Kern-Features

### 4.1 Visueller WYSIWYG Drag-and-Drop-Editor

### Beschreibung

Der Editor arbeitet direkt auf der Seite. Inhalte werden inline bearbeitet, Elemente per Drag and Drop eingefuegt, verschoben und verschachtelt. Die Benutzeroberflaeche muss modern, klar und schnell wirken.

### Funktionen

- Drag and Drop fuer Sektionen, Container, Spalten, Grid-Items und Widgets
- Inline-Editing fuer Text, Buttons, Links und einfache Inhalte
- Seitenleiste fuer Eigenschaften des selektierten Elements
- Kontext-Toolbar direkt am Element
- Mehrfachauswahl fuer Batch-Aktionen
- Copy, Duplicate, Paste, Delete
- Sperren und Ausblenden einzelner Elemente
- Leere Zustandsansichten fuer neue Seiten

### GUI-Anspruch

- helle, hochwertige Arbeitsoberflaeche mit klarer Typografie-Hierarchie
- grosse, lesbare Controls statt ueberladener Mini-Icons
- schnelle Property-Panels mit Suchfunktion
- Overlay-Logik fuer Abstaende, Grid-Strukturen und Drop-Zonen
- sanfte, funktionale Animationen beim Einfuegen, Verschieben und Auswaehlen

### 4.2 Layout-System

### Beschreibung

Das Layout-System definiert die raeumliche Struktur der Seite und ersetzt starre Builder-Denkmuster durch moderne Container-Logik.

### Funktionen

- Sections fuer horizontale Inhaltsbereiche
- Container als generische Wrapping-Einheit
- Flex-Layouts fuer Reihen und Stapel
- CSS-Grid-Layouts fuer komplexere Kompositionen
- Spalten-Templates fuer schnelle Layoutstarts
- innere und aeussere Abstaende
- vertikale und horizontale Ausrichtung
- z-index, overflow, position, min-height, max-width
- wiederverwendbare Layout-Presets

### 4.3 Widget- und Modulbibliothek

### Beschreibung

PageMeister benoetigt eine modulare Bibliothek aus einfachen Elementen und komplexeren Inhaltsbausteinen.

### Funktionen

- Basis-Widgets: Text, Heading, Bild, Button, Icon, Spacer, Divider, HTML, Video
- Layout-Widgets: Container, Grid, Accordion, Tabs, Slider, Galerie, Cards
- Business-Widgets: Call-to-Action, Preisboxen, Testimonials, Team, FAQ, Formulare
- WordPress-Widgets: Post-Listen, Featured Image, Titel, Excerpt, Custom Fields, Query Loops
- WooCommerce-Erweiterungen als spaetere Ausbaustufe
- Plugin-API fuer Drittanbieter-Widgets

### 4.4 Design System

### Beschreibung

Das Design System ist die visuelle Schaltzentrale der Website. Nutzer verwalten globale Designregeln, die in allen Seiten und Komponenten wirken.

### Funktionen

- globale Farbpaletten
- Typografie-Skalen fuer Headings, Text, Labels, Buttons
- Spacing-Skalen und Layout-Tokens
- Radius-, Schatten- und Border-Tokens
- globale Button-Styles
- globale Link-Styles
- Breakpoints und responsive Sichtbarkeitsregeln
- globale Animationstokens
- Theme-Varianten fuer helle und dunkle Sections
- Synchronisierung lokaler Styles mit globalen Tokens

### 4.5 Responsive Editing

### Beschreibung

Responsives Arbeiten ist integraler Bestandteil des Editors. Alle zentralen Layout- und Style-Parameter muessen pro Breakpoint angepasst werden koennen.

### Funktionen

- Umschaltung zwischen Desktop, Tablet und Mobile
- breakpoint-spezifische Werte fuer Groessen, Abstaende, Grid und Typografie
- responsive Sichtbarkeit pro Element
- Vorschau realer Breiten
- Vererbung mit klarer Ueberschreibungslogik
- visuelle Kennzeichnung breakpoint-spezifischer Aenderungen

### 4.6 Historie, Undo/Redo und Verlauf

### Beschreibung

Professionelles Arbeiten erfordert eine robuste Bearbeitungshistorie mit nachvollziehbaren Zustandswechseln.

### Funktionen

- Undo und Redo ueber Tastatur und GUI
- Verlaufsliste mit Aktionen und Zeitpunkten
- Sprung auf fruehere Editor-Zustaende
- Snapshot-System fuer manuelle Versionen
- optionale Auto-Snapshots vor riskanten Aktionen wie Import oder Bulk-Replace

### 4.7 Navigator und Strukturansicht

### Beschreibung

Komplexe Seiten brauchen eine klare Baumansicht aller Knoten.

### Funktionen

- hierarchischer Strukturbaum
- Drag and Drop innerhalb des Navigators
- Benennung einzelner Container und Komponenten
- Suchen und Filtern in der Seitenstruktur
- Sichtbarkeits- und Sperrstatus direkt im Baum
- schnelle Selektion korrespondierender Elemente im Canvas

### 4.8 Wireframe-Modus

### Beschreibung

Der Wireframe-Modus reduziert visuelle Ablenkung und priorisiert Struktur, Hierarchie und Abstaende.

### Funktionen

- abstrahierte Darstellung von Widgets
- Fokus auf Containers, Spalten und Content-Hierarchie
- beschleunigtes Arbeiten an grossen Seiten
- Umschalten ohne Datenverlust oder Rendering-Neustart

### 4.9 Vorlagen, Blöcke und wiederverwendbare Komponenten

### Beschreibung

Wiederverwendbarkeit ist entscheidend fuer effiziente Produktion.

### Funktionen

- Seitenvorlagen
- Abschnittsvorlagen
- globale Komponenten
- lokale Kopien globaler Komponenten
- Import und Export einzelner Vorlagenpakete
- Team-Bibliotheken als spaetere Ausbaustufe

### 4.10 HTML-Import

### Beschreibung

Der HTML-Import ist das wichtigste Innovationsmerkmal. Bestehende HTML-Seiten sollen analysiert und in Builder-kompatible Knoten ueberfuehrt werden.

### Funktionen

- Upload oder Einfuegen von HTML-Dateien
- optionale Mitnahme von CSS und Assets
- DOM-Parsing und Strukturanalyse
- Erkennung semantischer Bereiche wie Header, Hero, Content, Footer
- Umwandlung in interne Builder-Knoten
- Mapping von Standard-HTML auf Builder-Widgets
- Konfliktanalyse fuer unbekannte Strukturen
- Import-Report mit Warnungen, Fallbacks und nicht konvertierten Teilen
- halbautomatische Nachbearbeitung im Editor

### Technische Leitidee

Import bedeutet nicht pixelgenaue Magie, sondern kontrollierte Rekonstruktion. Alles, was sicher in Builder-Strukturen abbildbar ist, wird uebernommen. Alles andere wird als Custom-HTML-Block, Warnung oder manueller Mapping-Fall behandelt.

### 4.11 HTML-Export

### Beschreibung

Exportierte Seiten sollen ohne WordPress lauffaehig sein und sauberen, nachvollziehbaren Code enthalten.

### Funktionen

- Export einer Einzelseite als HTML, CSS, JS und Assets
- Export kompletter Seitenpakete
- relative Asset-Pfade fuer FTP-Deployment
- CSS-Buendelung und Minifizierung
- optionaler Inline-Critical-CSS-Export
- semantisches HTML statt Builder-Rohstruktur
- Export-Report fuer enthaltene Dateien und Abhaengigkeiten

### 4.12 Performance-Engine

### Beschreibung

Performance darf nicht nachtraeglich optimiert werden, sondern ist Teil der Architektur.

### Funktionen

- Asset-Loading nur fuer benoetigte Widgets
- Aufteilung Editor-Assets und Frontend-Assets
- serverseitige Caches fuer gerenderte Seitenmodelle
- minimaler DOM-Output
- Lazy Loading fuer Medien
- optionaler Critical-CSS-Workflow
- saubere Query-Steuerung fuer dynamische Inhalte

### 4.13 Entwickler-Erweiterbarkeit

### Beschreibung

PageMeister muss von Beginn an erweiterbar sein, damit Widgets, Panels, Controls und Exporter spaeter modular wachsen koennen.

### Funktionen

- PHP-Hooks und Filter
- JavaScript-Registrierung fuer Widgets und Controls
- JSON-Schema fuer Widget-Definitionen
- API fuer Renderer, Validatoren und Export-Mappings
- dokumentierte Extension-Points

## 5. Funktionskatalog nach Systembereichen

### 5.1 Benutzerrollen und Rechte

- Builder nutzen
- Builder starten und verlassen
- Seitenmodell speichern
- globale Design-Tokens bearbeiten
- HTML importieren
- HTML exportieren
- Vorlagen verwalten
- globale Komponenten verwalten
- Entwicklerfunktionen und Debug-Modus nutzen

Empfehlung:

- neue Capability-Gruppe unterhalb von WordPress-Rollen
- granulare Rechte fuer Redakteure, Designer, Entwickler und Administratoren

### 5.2 Seitenlebenszyklus

- neue Seite mit Builder erstellen
- bestehende Seite in Builder-Modell ueberfuehren
- Seite als Entwurf speichern
- Vorschau oeffnen
- Versionen vergleichen
- Seite publizieren
- HTML exportieren
- Seite aus HTML re-importieren

### 5.3 Editor-Interaktionen

- Element aus Bibliothek ziehen
- Element selektieren
- Properties bearbeiten
- responsive Werte aendern
- Element kopieren oder duplizieren
- Element in globale Komponente umwandeln
- Historie rueckgaengig machen
- Struktur ueber Navigator reorganisieren

### 5.4 Daten- und Renderfunktionen

- internes JSON-Seitenmodell validieren
- Frontend-Markup generieren
- CSS aus Tokens und Elementstyles erzeugen
- Widget-spezifische Assets registrieren
- dynamische WordPress-Daten binden
- Exportdateien erzeugen

### 5.5 Importfunktionen

- HTML-Quelle einlesen
- DOM analysieren
- Stylesheets referenzieren und parsen
- Builder-Knoten generieren
- Warnungen sammeln
- manuelle Mapping-Oberflaeche bereitstellen
- finalen Import bestaetigen

### 5.6 Exportfunktionen

- Seitenmodell serialisieren
- Assets kopieren
- HTML generieren
- CSS konsolidieren
- JavaScript konsolidieren
- ZIP-Paket erzeugen
- Ergebnis pruefen und reporten

## 6. Informationsarchitektur der GUI

### 6.1 Hauptbereiche der Oberfläche

1. Topbar
2. linke Seitenleiste fuer Struktur und Bibliothek
3. zentraler Canvas
4. rechte Seitenleiste fuer Properties
5. untere Historien- oder Statusleiste

### 6.2 Topbar

- Seitenname
- Ansicht wechseln: Desktop, Tablet, Mobile
- Undo, Redo
- Vorschau
- Speichern
- Veröffentlichen
- Import
- Export
- globale Styles
- Verlauf

### 6.3 Linke Seitenleiste

- Tab fuer Elemente
- Tab fuer Navigator
- Tab fuer Vorlagen
- Tab fuer globale Komponenten
- Suchfeld

### 6.4 Rechte Seitenleiste

- Inhalt
- Layout
- Style
- Responsiv
- Animation
- Erweitert
- Datenbindung

### 6.5 Modernes GUI-Design

Die Oberfläche soll modern, frisch und produktiv wirken. Kein dunkles Standard-Dashboard mit generischen violetten Verlaeufen, sondern eine klar designte Arbeitsumgebung.

Empfohlene visuelle Richtung:

- Grundton: warmes Off-White statt hartem Reinweiss
- Kontrastfarbe: tiefes Petrol oder klares Blaugruen fuer aktive Zustände
- Akzentfarbe: warmes Orange fuer CTA, Highlights und Import- oder Export-Aktionen
- Typografie: markante, moderne Sans-Serif mit starkem UI-Character
- grosse Flaechen mit subtilen Schatten statt harter Linien
- Panels mit klarer Informationsdichte und logischen Abstaenden
- leichte Bewegungen fuer Panelwechsel, Drop-Indikatoren und Auswahlzustaende

Beispiel fuer Stilprinzipien:

- Editor als kreative Werkbank, nicht als klassisches WordPress-Optionsformular
- fokusstarke Oberflaeche mit wenig visueller Unruhe
- schnelle Erkennbarkeit von Selektion, Hierarchie und responsiven Ueberschreibungen

## 7. Technische Zielarchitektur

### 7.1 Architekturprinzip

Das Plugin sollte in drei klar getrennte Schichten aufgeteilt werden:

1. WordPress-Integrationsschicht
2. Builder-Engine mit internem Seitenmodell
3. Rendering-, Import- und Export-Schicht

### 7.2 Empfohlene Modulstruktur

```text
pagemeister/
  pagemeister.php
  README.md
  Konzept.md
  uninstall.php
  languages/
  assets/
    admin/
    editor/
    frontend/
  includes/
    Core/
    Admin/
    Builder/
    Rendering/
    Import/
    Export/
    Data/
    Rest/
    Support/
  templates/
  tests/
  build/
```

### 7.3 Technologiewahl

### Backend

- PHP 8.1+
- WordPress Plugin API
- WordPress REST API
- wp_enqueue und block-editor-unabhaengige Editor-Assets
- optional spaeter WP Playground oder Headless-Preview-Unterstuetzung

### Frontend und Editor

- React fuer Editor-Oberflaeche
- TypeScript fuer Editor-Logik
- Zustand oder Redux Toolkit fuer Editor-State
- Vite oder aehnliche Build-Toolchain fuer moderne Bundles
- Sortable und DnD-Layer fuer praezises Drag and Drop
- PostCSS oder vergleichbarer CSS-Workflow

### Parser und Transformation

- PHP DOMDocument oder serverseitiger Parser fuer Basistransformationen
- zusaetzliche JavaScript-Import-Analyse fuer fortgeschrittene Mapping-Workflows
- definierte Import-Pipeline mit mehreren Transformationsphasen

## 8. Internes Datenmodell

### 8.1 Seitenmodell

Empfehlung: Jede Builder-Seite wird als JSON-Dokument gespeichert. Dieses JSON ist die Quelle fuer Editor, Renderer und Exporter.

Beispielstruktur:

```json
{
  "id": "page_123",
  "title": "Startseite",
  "version": 1,
  "designTokens": {
    "colors": {},
    "typography": {},
    "spacing": {}
  },
  "nodes": [
    {
      "id": "section_1",
      "type": "section",
      "props": {
        "label": "Hero"
      },
      "styles": {
        "desktop": {},
        "tablet": {},
        "mobile": {}
      },
      "children": []
    }
  ],
  "meta": {
    "createdAt": "",
    "updatedAt": ""
  }
}
```

### 8.2 Knotenmodell

Jeder Knoten benoetigt mindestens:

- id
- type
- props
- styles pro Breakpoint
- children
- meta

Optional:

- bindings fuer dynamische Daten
- visibility rules
- animation settings
- export hints
- import trace fuer Rueckverfolgbarkeit importierter Strukturen

### 8.3 Speicherung

Empfehlung fuer Phase 1:

- Speicherung des JSON-Modells in post meta
- Design-Tokens global in option oder eigener Tabelle
- Template-Daten zunaechst ebenfalls in post meta oder custom post types

Empfehlung fuer spaetere Skalierung:

- eigene Tabellen fuer Versionen, Templates, globale Komponenten, Import-Reports und Export-Jobs

## 9. HTML-Import-Architektur

### 9.1 Ziel

HTML-Import soll aus fremdem Markup ein moeglichst editierbares Builder-Modell erzeugen.

### 9.2 Import-Pipeline

1. HTML-Datei oder Snippet einlesen
2. DOM normalisieren
3. Stylesheets und Inline-Styles erfassen
4. semantische Segmente erkennen
5. bekannte Patterns mappen
6. unbekannte oder riskante Segmente markieren
7. Builder-Knoten generieren
8. Import-Report erzeugen
9. Ergebnis im Editor zur Nachbearbeitung oeffnen

### 9.3 Mapping-Logik

Beispiele:

- h1 bis h6 -> Heading-Widget
- p, ul, ol -> Text- oder Rich-Text-Widget
- img -> Bild-Widget
- a mit Button-Klassen -> Button-Widget
- section, main, div mit Layout-Merkmalen -> Section oder Container
- wiederkehrende Card-Strukturen -> Card-Komponente oder Grid-Knoten

### 9.4 Fallback-Strategien

- unbekannte DOM-Strukturen als Custom-HTML-Widget uebernehmen
- problematische CSS-Regeln protokollieren
- eingebettete Skripte isolieren oder blockieren
- Nutzer ueber nicht verlustfrei konvertierbare Teile informieren

## 10. HTML-Export-Architektur

### 10.1 Ziel

Exportierte Seiten sollen ausserhalb von WordPress lauffaehig, lesbar und wartbar sein.

### 10.2 Export-Pipeline

1. Seitenmodell validieren
2. finale Design-Tokens berechnen
3. HTML rendern
4. CSS generieren und optimieren
5. noetige JavaScript-Module ausgeben
6. Assets kopieren oder referenzieren
7. Paketstruktur aufbauen
8. ZIP-Datei erzeugen
9. Report ausgeben

### 10.3 Export-Modi

- Einzeldatei-Export fuer einfache Landingpages
- Multi-Asset-Export fuer produktive Seiten
- Template-Export fuer Wiederverwendung
- spaeter statischer Multi-Page-Export

## 11. Rendering-Konzept

### 11.1 Editor-Rendering

Der Editor rendert Builder-Knoten komponentenbasiert und entkoppelt von der finalen Frontend-Ausgabe. Dadurch koennen Editor-Hilfen wie Drop-Zonen, Handles oder Wireframe-Ansichten eingeblendet werden.

### 11.2 Frontend-Rendering

Frontend-Ausgabe basiert auf einem Rendering-Layer, der aus dem JSON-Modell semantisches HTML, CSS-Klassen und noetige Assets erzeugt.

### 11.3 Zielregeln fuer sauberen Output

- keine verschachtelten Wrapper ohne funktionalen Grund
- semantische HTML-Elemente bevorzugen
- Styles soweit moeglich ueber Klassen und Tokens ausgeben
- Inline-Styles nur fuer wirklich dynamische Werte

## 12. REST-API und interne Services

### 12.1 Noetige Endpunkte

- Builder-Seite laden
- Builder-Seite speichern
- Historie laden
- Snapshot erstellen
- HTML importieren
- Import-Report abrufen
- HTML exportieren
- Export-Status abfragen
- Design-Tokens laden und speichern
- Templates laden und speichern

### 12.2 Sicherheitsanforderungen

- WordPress Nonces und Capability-Checks fuer alle mutierenden Requests
- serverseitige Validierung des JSON-Modells
- Sanitization fuer Rich Text, HTML-Blöcke und Dateireferenzen
- kontrollierter Umgang mit importierten Scripts und Styles

## 13. Performance- und Qualitaetsziele

### 13.1 Performance-Ziele

- schneller Editor-Start trotz grosser Seiten
- gezieltes Re-Rendering statt Vollaktualisierung
- Asset-Splitting nach Editor und Frontend
- nur widget-relevante Assets laden
- moeglichst geringe DOM-Tiefe im Frontend

### 13.2 Qualitaetsziele

- stabile Undo-Redo-Mechanik
- konsistente responsive Vererbung
- deterministischer Export
- nachvollziehbare Import-Warnungen
- geringe Fehlertoleranz im Datenmodell durch Schema-Validierung

## 14. Roadmap in Produktphasen

### 14.1 Phase 1 - Fundament

- Plugin-Bootstrap
- Admin-Menue
- Editor-Grundlayout
- JSON-Seitenmodell
- Speichern und Laden
- Basis-Widgets
- Frontend-Rendering fuer Kernwidgets

### 14.2 Phase 2 - Produktiver Editor

- Navigator
- Undo und Redo
- responsive Controls
- Design-Tokens
- Vorlagen
- globale Komponenten

### 14.3 Phase 3 - Differenzierung

- HTML-Import MVP
- HTML-Export MVP
- Import-Report
- Export-Paketierung
- Performance-Optimierungen

### 14.4 Phase 4 - Plattform

- Widget-SDK
- Drittanbieter-Erweiterungen
- WooCommerce-Integration
- statische Multi-Page-Exporte
- Team- und Agency-Workflows

## 15. Entwickler-Manual

### 15.1 Ziel des Manuals

Dieses Manual beschreibt, wie PageMeister technisch aufgebaut, erweitert und gewartet werden soll. Es dient als Referenz fuer Backend-, Frontend- und Architekturentscheidungen.

### 15.2 Entwicklungsgrundsaetze

1. Das JSON-Seitenmodell ist die zentrale Wahrheit.
2. Editor, Renderer, Importer und Exporter arbeiten gegen dasselbe Modell.
3. WordPress-spezifische Logik bleibt von der Builder-Engine getrennt.
4. Jede Funktion wird zuerst als Systemverhalten definiert, dann implementiert.
5. Datenvalidierung erfolgt nicht nur im Client, sondern immer auch serverseitig.
6. Output-Qualitaet und Performance haben denselben Stellenwert wie Features.

### 15.3 Empfohlene Verzeichnislogik

### Core

- Plugin-Bootstrap
- Service-Container oder Registry
- Hook-Registrierung
- Aktivierungs- und Deinstallationslogik

### Admin

- Menues
- Einstellungsseiten
- Builder-Startpunkte im Admin

### Builder

- Seitenmodell
- Widget-Registry
- State-Definitionen
- Validierung

### Rendering

- Frontend-Renderer
- CSS-Generator
- Asset-Resolver

### Import

- DOM-Parser
- Normalizer
- Mapper
- Import-Report-Service

### Export

- HTML-Renderer
- CSS-Bundler
- Asset-Packer
- ZIP-Builder

### Rest

- REST-Controller
- Request-Validierung
- Response-Mapping

### 15.4 Coding-Standards

### PHP

- PSR-12 als Grundlage
- WordPress-Standards dort beachten, wo WordPress-APIs direkt betroffen sind
- klare Namespaces unterhalb von PageMeister
- kleine Klassen mit klaren Verantwortlichkeiten

### TypeScript und React

- streng typisierte Datenmodelle
- keine impliziten any-Strukturen
- UI-Komponenten und State-Logik sauber trennen
- Editor-Aktionen als klar definierte Commands modellieren

### CSS

- Design-Tokens als Custom Properties oder Build-Tokens
- keine ungeordneten ad-hoc Styles
- Komponenten-Styles logisch kapseln

### 15.5 Empfohlene Kernklassen

Beispielhafte Backend-Klassen:

- Plugin
- AdminMenu
- BuilderPageController
- PageModelRepository
- PageModelValidator
- RenderEngine
- CssCompiler
- WidgetRegistry
- HtmlImportService
- HtmlExportService
- TemplateRepository
- DesignTokenRepository

Beispielhafte Frontend-Module:

- editor-app
- canvas-renderer
- navigator-panel
- property-panel
- history-store
- page-model-store
- widget-registry
- responsive-engine

### 15.6 Widget-SDK-Konzept

Jedes Widget sollte definieren:

- technische ID
- Titel
- Kategorie
- Icon
- Default-Props
- erlaubte Kinder oder Parent-Regeln
- Property-Controls
- Renderer fuer Editor
- Renderer fuer Frontend
- Export-Mapping

Beispielhafte Struktur:

```ts
type WidgetDefinition = {
  type: string;
  title: string;
  category: string;
  icon: string;
  defaultProps: Record<string, unknown>;
  allowedChildren?: string[];
  controls: ControlDefinition[];
  renderEditor: (node: BuilderNode) => JSX.Element;
  renderFrontend: (node: BuilderNode) => string;
  exportMapping?: ExportMapping;
};
```

### 15.7 Command-System fuer Editor-Aktionen

Fuer Undo und Redo sollte der Editor Aktionen als Commands modellieren.

Beispiele:

- addNode
- moveNode
- updateNodeProps
- updateNodeStyles
- deleteNode
- duplicateNode
- wrapNode
- unwrapNode

Vorteile:

- nachvollziehbare Historie
- einfacheres Undo und Redo
- bessere Testbarkeit
- sauberere Seiteneffekte

### 15.8 Validierung

Zu validieren sind mindestens:

- Form des JSON-Seitenmodells
- erlaubte Widget-Hierarchien
- Style-Werte und Breakpoint-Strukturen
- Design-Token-Referenzen
- Datenbindungen und dynamische Queries
- Import-Ergebnisse vor finalem Speichern

### 15.9 Sicherheitsmodell

- Capabilities auf REST- und Admin-Ebene pruefen
- HTML-Sanitization mit bewusst definierten Ausnahmen
- Importierte Scripts standardmaessig deaktivieren oder isolieren
- Export nur fuer berechtigte Nutzer
- Logging kritischer Import- und Export-Vorgaenge

### 15.10 Teststrategie

### Backend-Tests

- Unit-Tests fuer Validatoren, Repositories und Renderer
- Integrationstests fuer REST-Endpunkte
- Import- und Export-Tests mit Fixture-Dateien

### Frontend-Tests

- Unit-Tests fuer Stores und Editor-Commands
- Komponententests fuer Panels und Canvas-Verhalten
- End-to-End-Tests fuer zentrale Flows wie Speichern, Drag and Drop, Undo, Import und Export

### Regressionsschutz

- Fixture-basierte Snapshot-Tests fuer HTML-Export
- definierte Import-Beispiele fuer wiederkehrende Seitenstrukturen

### 15.11 Build- und Release-Workflow

Empfohlener Ablauf:

1. TypeScript bundlen
2. CSS generieren
3. PHP-Sniffs und Tests ausfuehren
4. Plugin-Paket erstellen
5. Testinstallation in sauberer WordPress-Umgebung
6. HTML-Export mit Beispielseiten pruefen

### 15.12 Dokumentationspflichten

Jede groessere Erweiterung braucht:

- Beschreibung des Ziels
- betroffene Systemmodule
- Datenmodell-Aenderungen
- REST-Aenderungen
- Teststrategie
- Auswirkungen auf Import oder Export

## 16. Prompt-Roadmap fuer die Umsetzung

Die folgenden Prompts sind so aufgebaut, dass das Plugin schrittweise umgesetzt werden kann. Jeder Prompt fokussiert ein klar abgegrenztes Inkrement. Die Model-Empfehlung basiert auf dem typischen Staerkenprofil der drei genannten Modelle.

Legende fuer die Modellwahl:

- GPT-5.4: starke Architekturarbeit, saubere technische Planung, strukturierte Full-Stack-Umsetzung
- GPT-5.3-Codex: sehr gut fuer fokussierte, codezentrierte Implementierungsschritte und Refactorings
- Claude Sonnet 4.5: sehr stark bei langen Spezifikationen, UI-Konzepten, Dokumentation und ausgedehnten Refactor- oder Review-Prompts

## Prompt 1 - Plugin-Foundation anlegen

### Empfohlenes Modell

GPT-5.4

### Prompt

Erstelle das Grundgeruest fuer das WordPress-Plugin PageMeister. Lege eine saubere Plugin-Architektur mit Hauptdatei, includes-Ordnern, Namespaces, Aktivierungs- und Deinstallationslogik sowie einem schlanken Bootstrap an. Verwende PHP 8.1+, orientiere dich an einer wartbaren OOP-Struktur und bereite das Plugin so vor, dass spaeter ein React-TypeScript-Editor integriert werden kann. Erzeuge ausserdem eine kurze README-Struktur fuer Installation und Entwicklung.

## Prompt 2 - Admin-Menue und Builder-Entry anlegen

### Empfohlenes Modell

GPT-5.3-Codex

### Prompt

Implementiere fuer das Plugin PageMeister ein Admin-Menue in WordPress mit einem ersten Builder-Einstiegspunkt. Erstelle die noetigen PHP-Klassen fuer Admin-Menue, Capability-Checks und eine Builder-Seite im Admin. Die Builder-Seite soll zunaechst nur ein leeres App-Root mit sauber eingebundenen Assets enthalten. Halte die Struktur erweiterbar.

## Prompt 3 - Frontend-Build-Setup fuer React und TypeScript

### Empfohlenes Modell

GPT-5.4

### Prompt

Richte fuer PageMeister ein modernes Frontend-Build-Setup mit React, TypeScript und Vite ein. Die Bundles sollen sauber in das WordPress-Plugin integrierbar sein. Erzeuge eine klare Ordnerstruktur fuer Editor, Komponenten, Stores und Utilities. Achte darauf, dass Development- und Production-Builds spaeter unkompliziert ueber npm-Skripte steuerbar sind.

## Prompt 4 - Modernes GUI-Grundlayout entwerfen und implementieren

### Empfohlenes Modell

Claude Sonnet 4.5

### Prompt

Entwirf und implementiere fuer den PageMeister-Editor ein modernes, frisches GUI-Grundlayout. Die Oberflaeche soll hochwertig, hell und produktiv wirken, nicht wie ein generisches WordPress-Formular. Baue Topbar, linke Seitenleiste, zentralen Canvas und rechte Properties-Seitenleiste. Definiere Design-Tokens fuer Farben, Typografie, Radius, Schatten und Spacing. Vermeide Standard-Optik und liefere ein bewusstes, markantes UI-System.

## Prompt 5 - Internes JSON-Seitenmodell definieren

### Empfohlenes Modell

GPT-5.4

### Prompt

Definiere fuer PageMeister ein belastbares internes JSON-Seitenmodell fuer Builder-Seiten. Beschreibe TypeScript-Typen und passende PHP-Datenstrukturen fuer Seiten, Knoten, Styles, Breakpoints, Design-Tokens und Metadaten. Das Modell muss Undo-Redo, responsive Werte, globale Tokens, Import-Traces und Export-Mappings spaeter unterstuetzen.

## Prompt 6 - Speichern und Laden ueber REST API

### Empfohlenes Modell

GPT-5.3-Codex

### Prompt

Implementiere fuer PageMeister eine REST-API zum Speichern und Laden des JSON-Seitenmodells. Erstelle PHP-Controller, Validierung, Capability-Checks und Speicherung in WordPress post meta. Verbinde das Ganze mit einem einfachen Frontend-Store, der den Seitenzustand laden und speichern kann.

## Prompt 7 - Widget-Registry und Basis-Widgets bauen

### Empfohlenes Modell

GPT-5.4

### Prompt

Implementiere fuer PageMeister eine Widget-Registry mit zunaechst folgenden Basis-Widgets: Section, Container, Heading, Text, Bild und Button. Jedes Widget soll Default-Props, Property-Controls, Editor-Rendering und eine klare Frontend-Render-Definition erhalten. Die Architektur soll spaeter leicht auf weitere Widgets erweiterbar sein.

## Prompt 8 - Drag-and-Drop im Canvas integrieren

### Empfohlenes Modell

GPT-5.3-Codex

### Prompt

Integriere in den PageMeister-Editor ein robustes Drag-and-Drop-System fuer Sections, Container und Basis-Widgets. Implementiere Drop-Zonen, Einfuegeindikatoren, Verschieben innerhalb der Seitenstruktur und konsistente Updates des JSON-Seitenmodells. Achte auf gute Performance und klaren Code.

## Prompt 9 - Property-Panel fuer Inhalt, Layout und Style

### Empfohlenes Modell

Claude Sonnet 4.5

### Prompt

Baue fuer PageMeister ein modernes Property-Panel mit Tabs fuer Inhalt, Layout und Style. Die Oberflaeche soll schnell erfassbar sein, gute Typografie verwenden und fuer spaetere responsive Controls vorbereitet sein. Implementiere die Controls zunaechst fuer Heading, Text, Button und Container.

## Prompt 10 - Command-System fuer Undo und Redo

### Empfohlenes Modell

GPT-5.4

### Prompt

Entwickle fuer PageMeister ein Command-System, ueber das Editor-Aktionen wie addNode, moveNode, updateNodeProps, updateNodeStyles und deleteNode abgebildet werden. Implementiere darauf aufbauend Undo und Redo inklusive einer nachvollziehbaren Historie im Frontend-Store.

## Prompt 11 - Navigator und Strukturbaum umsetzen

### Empfohlenes Modell

GPT-5.3-Codex

### Prompt

Implementiere im PageMeister-Editor einen Navigator mit hierarchischer Baumansicht der aktuellen Seite. Der Navigator soll Selektion, Umbenennung, Sichtbarkeit, Sperren und Drag-and-Drop-Reorganisation unterstuetzen und mit dem Canvas synchron bleiben.

## Prompt 12 - Responsive Engine und Breakpoint-Logik

### Empfohlenes Modell

GPT-5.4

### Prompt

Implementiere fuer PageMeister eine responsive Engine mit Desktop-, Tablet- und Mobile-Werten. Definiere die Vererbungslogik zwischen Breakpoints, ermoegliche breakpoint-spezifische Style-Ueberschreibungen und baue eine UI-Umschaltung fuer die Editor-Ansicht. Achte auf ein sauberes Datenmodell und nachvollziehbare Regeln.

## Prompt 13 - Design-System und globale Tokens

### Empfohlenes Modell

Claude Sonnet 4.5

### Prompt

Implementiere in PageMeister ein globales Design-System mit Tokens fuer Farben, Typografie, Abstaende, Schatten, Radius und Buttons. Erstelle eine hochwertige UI fuer die Verwaltung dieser Tokens und eine Moeglichkeit, lokale Widget-Styles mit globalen Tokens zu verknuepfen.

## Prompt 14 - Frontend-Renderer fuer sauberes HTML

### Empfohlenes Modell

GPT-5.4

### Prompt

Baue fuer PageMeister einen Frontend-Renderer, der aus dem JSON-Seitenmodell sauberes, semantisches HTML erzeugt. Vermeide unnoetige Wrapper, fuehre Styles moeglichst ueber Klassen oder Tokens zusammen und trenne Editor-spezifische Logik von der Frontend-Ausgabe.

## Prompt 15 - CSS-Generator und Asset-Loading

### Empfohlenes Modell

GPT-5.3-Codex

### Prompt

Implementiere fuer PageMeister einen CSS-Generator fuer globale Tokens und widget-spezifische Styles sowie ein Asset-Loading-System, das nur fuer benoetigte Widgets CSS und JavaScript laedt. Achte auf Performance, klare Verantwortlichkeiten und gute Integrationspunkte in WordPress.

## Prompt 16 - Vorlagen und globale Komponenten

### Empfohlenes Modell

GPT-5.4

### Prompt

Implementiere fuer PageMeister ein System fuer Seitenvorlagen, Abschnittsvorlagen und globale Komponenten. Die Architektur soll wiederverwendbare Inhalte ermoeglichen, spaetere Team-Bibliotheken vorbereiten und zwischen lokalen Kopien und global synchronisierten Komponenten unterscheiden.

## Prompt 17 - HTML-Import MVP

### Empfohlenes Modell

GPT-5.4

### Prompt

Entwickle fuer PageMeister einen HTML-Import-MVP. Implementiere eine Pipeline, die HTML einliest, den DOM normalisiert, bekannte Elemente wie Heading, Text, Bild, Button, Section und Container erkennt und daraus Builder-Knoten erzeugt. Unbekannte Strukturen sollen als Fallback markiert oder als Custom-HTML-Widget uebernommen werden. Erstelle zusaetzlich einen Import-Report mit Warnungen.

## Prompt 18 - HTML-Import-UI mit Review-Schritt

### Empfohlenes Modell

Claude Sonnet 4.5

### Prompt

Erstelle fuer den HTML-Import in PageMeister eine moderne Review-Oberflaeche. Nutzer sollen vor dem finalen Import sehen, welche Bereiche sauber gemappt wurden, wo Warnungen bestehen und welche Elemente als Custom HTML enden. Die UI soll den Eindruck eines professionellen Import-Assistenten vermitteln.

## Prompt 19 - HTML-Export MVP

### Empfohlenes Modell

GPT-5.4

### Prompt

Implementiere fuer PageMeister einen HTML-Export-MVP, der eine Builder-Seite als sauberes HTML-CSS-JS-Paket ausgeben kann. Erzeuge eine ZIP-Datei mit relativen Asset-Pfaden, einem einfachen Report und einer Struktur, die spaeter fuer Multi-Page-Exporte ausgebaut werden kann.

## Prompt 20 - Wireframe-Modus und Performance-Optimierung im Editor

### Empfohlenes Modell

GPT-5.3-Codex

### Prompt

Erweitere den PageMeister-Editor um einen Wireframe-Modus fuer komplexe Seiten und optimiere gleichzeitig das Editor-Rendering fuer groessere Dokumente. Reduziere unnoetige Re-Renders, verbessere Selektions-Overlays und halte das Verhalten im Canvas konsistent.

## Prompt 21 - Testbasis und Entwicklungs-Workflow aufbauen

### Empfohlenes Modell

GPT-5.4

### Prompt

Richte fuer PageMeister eine belastbare Testbasis ein. Erstelle Unit-Tests fuer PHP-Validatoren und Renderer, Frontend-Tests fuer Stores und Commands sowie eine Grundlage fuer End-to-End-Tests der Kernflows. Ergaenze ausserdem npm- und Composer-Skripte fuer Build, Linting und Testausfuehrung.

## Prompt 22 - Entwickler-SDK fuer Custom Widgets vorbereiten

### Empfohlenes Modell

GPT-5.4

### Prompt

Entwickle fuer PageMeister ein erstes SDK-Konzept fuer Custom Widgets. Externe Entwickler sollen Widgets registrieren, Controls definieren, Editor- und Frontend-Renderer anbinden sowie Export-Mappings hinterlegen koennen. Lege dazu eine saubere API und Dokumentationsstruktur an.

## Prompt 23 - UX-Polish und hochwertige Editor-Mikrointeraktionen

### Empfohlenes Modell

Claude Sonnet 4.5

### Prompt

Ueberarbeite die Nutzererfahrung des PageMeister-Editors gezielt im Detail. Verbessere Leerzustaende, Auswahlrahmen, Drop-Indikatoren, Topbar-Feedback, Panelwechsel und Mikroanimationen. Die UI soll professionell, modern und frisch wirken, ohne verspielt oder ueberladen zu sein.

## Prompt 24 - Security- und Performance-Review

### Empfohlenes Modell

GPT-5.4

### Prompt

Fuehre fuer PageMeister einen gezielten Security- und Performance-Review der bisherigen Implementierung durch. Pruefe REST-Endpunkte, Capability-Checks, Sanitization, Import- und Export-Pfade, Asset-Loading und moegliche Engpaesse im Editor. Liefere konkrete Code-Aenderungen und eine priorisierte Liste offener Risiken.

## 17. Empfehlung fuer die praktische Umsetzung mit Modellen

Fuer die eigentliche Entwicklung ist folgende Arbeitsweise sinnvoll:

1. GPT-5.4 fuer Architektur, Datenmodelle, komplexe Full-Stack-Schritte und Reviews.
2. GPT-5.3-Codex fuer fokussierte Implementierungen mit klar abgegrenztem Scope.
3. Claude Sonnet 4.5 fuer UI-Systeme, visuelle Spezifikationen, lange Design-Prompts und UX-Feinschliff.

Wenn nur ein einziges Modell fuer die meisten Schritte verwendet werden soll, ist GPT-5.4 die sinnvollste Standardwahl. Fuer visuelles Feintuning des Editors ist Claude Sonnet 4.5 eine starke Ergaenzung. Fuer reine, eng definierte Coding-Schritte ist GPT-5.3-Codex oft effizient.