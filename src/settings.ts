export type DrawioMode = 'online' | 'offline' | 'custom';
export type NewDiagramLocation = 'root' | 'current' | 'folder';
/** File format for newly created diagrams: plain XML, or a dual-format image
 * (standard SVG/PNG with the diagram XML embedded — renders as an image
 * everywhere, editable here). */
export type NewDiagramFormat = 'drawio' | 'svg' | 'png';
export type PreviewAlignment = 'center' | 'left';
export type PreviewClickAction = 'editor' | 'defaultApp' | 'interactive' | 'none';
export type EditButtonAction = 'editor' | 'defaultApp';

export interface DrawioSettings {
  drawioMode: DrawioMode;
  customDrawioUrl: string;
  serverPortMin: number;
  serverPortMax: number;
  serverIdleTimeout: number; // seconds
  followObsidianTheme: boolean;
  showLibraries: boolean;
  newDiagramLocation: NewDiagramLocation;
  /** Target folder for new diagrams when newDiagramLocation is 'folder'. */
  newDiagramFolder: string;
  newDiagramFormat: NewDiagramFormat;
  /** Raster resolution used when saving and exporting PNG diagrams. */
  pngExportScale: number;
  previewAlignment: PreviewAlignment;
  /** Desktop: open .drawio files as a static preview instead of the editor. */
  readonlyFileView: boolean;
  /** Desktop: what clicking a preview does (embeds and read-only file tabs). */
  previewClickAction: PreviewClickAction;
  /** Desktop interactive viewer: Edit action for file-backed diagrams. */
  editButtonAction: EditButtonAction;
  /** Desktop editor: zoom to fit the window (drawio's View → Fit window)
   * once the diagram has loaded, instead of using drawio's default zoom. */
  fitDiagramOnOpen: boolean;
  /** Last DRAWIO_VERSION whose out-of-date-webapp notice has been shown.
   * Staying on an older webapp is a legitimate choice, so the notice fires
   * once per pinned version instead of on every load. Internal state — it has
   * no settings-tab control. */
  webappVersionNoticeShownFor: string;
}

export const DEFAULT_SETTINGS: DrawioSettings = {
  drawioMode: 'offline',
  customDrawioUrl: '',
  serverPortMin: 3000,
  serverPortMax: 3999,
  serverIdleTimeout: 300,
  followObsidianTheme: true,
  showLibraries: true,
  newDiagramLocation: 'root',
  newDiagramFolder: '',
  newDiagramFormat: 'drawio',
  pngExportScale: 2,
  previewAlignment: 'center',
  readonlyFileView: false,
  previewClickAction: 'editor',
  editButtonAction: 'editor',
  fitDiagramOnOpen: false,
  webappVersionNoticeShownFor: '',
};
