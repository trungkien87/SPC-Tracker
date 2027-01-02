/* Types of the names that the scripts share through window; used only by `npm run types`. */
interface LeastSquares {
  beta: number[];
  /** (X'X)⁻¹ */
  inv: number[][];
  resid: number[];
  fitted: number[];
  sse: number;
}
interface LinearKit {
  solve(columns: number[][], response: number[]): LeastSquares | null;
  moments(values: number[]): { origin: number; center: number; mean: number; squares: number };
}
declare var Linear: LinearKit;
/* not described yet */
declare var AskAI: any;
declare var ChartContext: any;
declare var Core: any;
declare var Dist: any;
declare var Extra: any;
declare var HEATSCALE: any;
declare var I18N: any;
declare var Office: any;
declare var Plotly: any;
declare var ProjectFile: any;
declare var ReadTable: any;
declare var SPCApp: any;
declare var SPCBackground: any;
declare var SPCBasicExample: any;
declare var SPCChartInfo: any;
declare var SPCChartTools: any;
declare var SPCDatasets: any;
declare var SPCEditor: any;
declare var SPCExampleFor: any;
declare var SPCExamples: any;
declare var SPCFilePage: any;
declare var SPCFormat: any;
declare var SPCHelp: any;
declare var SPCHelpSections: any;
declare var SPCIcons: any;
declare var SPCLanguage: any;
declare var SPCLook: any;
declare var SPCMenu: any;
declare var SPCPoints: any;
declare var SPCProject: any;
declare var SPCProjectFile: any;
declare var SPCReport: any;
declare var SPCSave: any;
declare var SPCSearch: any;
declare var SPCSources: any;
declare var SPCTasks: any;
declare var SPCUI: any;
declare var SPCValidation: any;
declare var SPCValidationCases: any;
declare var SPCView: any;
declare var SPCViews: any;
declare var Spc: any;
declare var XLSX: any;
