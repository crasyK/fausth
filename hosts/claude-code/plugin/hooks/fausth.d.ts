// Types of the bundled engine (fausth.js) as register.ts uses it.
export type Json = null | boolean | number | string | Json[] | { [k: string]: Json };
export type Request = { system: string; tools: unknown[]; messages: ({ role: string; text: string } & Record<string, unknown>)[] };
export type HostedAction = { kind: "request"; request: Request } | { kind: "user" } | { kind: "ended"; reason: string };
export type Verdict = { run: true; tool: string; args: Json } | { run: false; text: string };
export type Reaction = { kind: "go" } | { kind: "retry"; request: Request } | { kind: "ended"; reason: string };
export type Ran = { ok: true; result: Json } | { ok: false; error: string };
export declare class HostedRun {
  constructor(harness: unknown, options?: {
    values?: () => Record<string, unknown>;
    onEntry?: (entry: unknown) => void;
    handler?: (id: string, input: Json) => Promise<unknown>;
  });
  readonly entries: Record<string, Json>[];
  readonly done: Promise<{ text(): string }>;
  next(): Promise<HostedAction>;
  submit(text: string): Promise<HostedAction>;
  denial(): string;
  respond(response: Json): Promise<Reaction>;
  verdict(callId: string): Promise<Verdict>;
  ran(callId: string, answer: Ran): void;
  shown(callId: string): Promise<string>;
  /** The run as a conformance fixture's input files (spec §14): they replay to this run's log. */
  fixture(): { harness: string; model?: string; tools?: string; user?: string; host_values?: string; host_text?: string };
  /** The host can't send the pending request: the run ends as an infrastructure failure. */
  fail(message: string): void;
  close(): void;
  abort(): void;
  static contexts(request: Request): string[];
}
export declare function readHarness(text: string): Json;
export declare function harnessErrors(value: unknown): string[];
export declare function readHarnessFile(read: (path: string) => Promise<string>, path: string): Promise<Json>;
export declare function canonical(value: Json): string;
export declare const SPEC: string;
export declare const NOT_RUN: string;
