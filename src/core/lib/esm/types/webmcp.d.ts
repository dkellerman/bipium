import type { RuntimeApi } from './api.js';
type RegistrationTarget = Pick<WebMCP.ModelContext, 'registerTool'>;
/** Expose the existing window.bpm runtime through native WebMCP. */
export declare function registerBipiumWebMcp(runtime: RuntimeApi, context?: RegistrationTarget): () => void;
export {};
//# sourceMappingURL=webmcp.d.ts.map