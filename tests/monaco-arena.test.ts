import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { buildContentSecurityPolicy } from "@/lib/security/headers";

const ROOT = process.cwd();
const MONACO_VS_DIR = path.join(ROOT, "public", "monaco", "vs");

function walkJsFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = path.join(dir, entry);
    const st = statSync(fullPath);
    if (st.isDirectory()) {
      results.push(...walkJsFiles(fullPath));
    } else if (entry.endsWith(".js")) {
      results.push(fullPath);
    }
  }
  return results;
}

describe("Self-hosted Monaco Arena Regression Suite", () => {
  it("uses monaco-editor 0.58.0 with dompurify override cleanly", () => {
    const pkg = JSON.parse(
      readFileSync(path.join(ROOT, "package.json"), "utf8")
    ) as {
      dependencies: Record<string, string>;
      overrides?: Record<string, string>;
    };

    expect(pkg.dependencies["monaco-editor"]).toBe("0.58.0");
    expect(pkg.overrides?.dompurify).toBe("^3.5.1");
  });

  it("includes all required self-hosted /public/monaco/vs entrypoints and stylesheets", () => {
    const requiredFiles = [
      "loader.js",
      path.join("editor", "editor.main.js"),
      path.join("editor", "editor.main.css"),
      path.join("language", "css", "monaco.contribution.js"),
      path.join("language", "html", "monaco.contribution.js"),
      path.join("language", "json", "monaco.contribution.js"),
      path.join("language", "typescript", "monaco.contribution.js"),
    ];

    for (const rel of requiredFiles) {
      expect(existsSync(path.join(MONACO_VS_DIR, rel)), `Missing ${rel}`).toBe(
        true
      );
    }
  });

  it("has zero unwrapped global Object.defineProperty var leaks across AMD chunks (0.53.0 regression)", () => {
    const files = walkJsFiles(MONACO_VS_DIR);
    expect(files.length).toBeGreaterThan(20);

    const offending: string[] = [];
    for (const file of files) {
      const content = readFileSync(file, "utf8");
      // The 0.53.0 regression started files with `var m=Object.defineProperty;...define(...)`
      if (/^var\s+[a-zA-Z_$][\w$]*=Object\.defineProperty/.test(content)) {
        offending.push(path.relative(MONACO_VS_DIR, file));
      }
    }

    expect(offending).toEqual([]);
  });

  it("loads AMD contribution modules cleanly in shared global scope without defineProperty collisions", () => {
    const modules = [
      path.join(MONACO_VS_DIR, "language", "css", "monaco.contribution.js"),
      path.join(MONACO_VS_DIR, "language", "html", "monaco.contribution.js"),
      path.join(MONACO_VS_DIR, "language", "json", "monaco.contribution.js"),
      path.join(
        MONACO_VS_DIR,
        "language",
        "typescript",
        "monaco.contribution.js"
      ),
    ];

    const registered: Array<{ id: unknown; factory: unknown }> = [];
    const context = vm.createContext({
      globalThis: {},
      self: {},
      window: {},
      define: (...args: unknown[]) => {
        const factory = args[args.length - 1];
        registered.push({ id: args[0], factory });
      },
      Object,
    });

    for (const modPath of modules) {
      const source = readFileSync(modPath, "utf8");
      expect(() => vm.runInContext(source, context)).not.toThrow();
    }

    expect(registered).toHaveLength(modules.length);
    // Verify require/define global helpers were not polluted by `var m=Object.defineProperty`
    expect((context as Record<string, unknown>).m).toBeUndefined();
    expect((context as Record<string, unknown>).h).toBeUndefined();
  });

  it("loads self-hosted loader.js + contribution scripts cleanly in Safari JavaScriptCore if available", () => {
    const jscPath =
      "/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc";
    if (!existsSync(jscPath)) {
      return;
    }

    const harness = `
      var window = this;
      var self = this;
      var navigator = { userAgent: "Mozilla/5.0 Safari/605.1.15" };
      var requestedScripts = [];
      var document = {
        getElementsByTagName: function() { return [{ appendChild: function() {} }]; },
        querySelector: function() { return null; },
        createElement: function() {
          return {
            setAttribute: function() {},
            addEventListener: function() {},
            removeEventListener: function() {},
            style: {},
          };
        },
        head: { appendChild: function() {} }
      };
      load(${JSON.stringify(path.join(MONACO_VS_DIR, "loader.js"))});
      if (typeof define !== "function") {
        throw new Error("AMD define missing after loader.js");
      }
      load(${JSON.stringify(path.join(MONACO_VS_DIR, "language", "css", "monaco.contribution.js"))});
      load(${JSON.stringify(path.join(MONACO_VS_DIR, "language", "html", "monaco.contribution.js"))});
      load(${JSON.stringify(path.join(MONACO_VS_DIR, "language", "json", "monaco.contribution.js"))});
      load(${JSON.stringify(path.join(MONACO_VS_DIR, "language", "typescript", "monaco.contribution.js"))});
      load(${JSON.stringify(path.join(MONACO_VS_DIR, "editor", "editor.main.js"))});
      print("JSC_AMD_OK");
    `;

    const stdout = execFileSync(jscPath, ["-e", harness], {
      encoding: "utf8",
    });
    expect(stdout).toContain("JSC_AMD_OK");
  });

  it("enforces self-hosted Monaco config, timeout recovery UI, and CSP compliance without external CDNs", () => {
    const workspaceSource = readFileSync(
      path.join(ROOT, "src", "components", "arena", "CodingArenaWorkspace.tsx"),
      "utf8"
    );
    const syncScript = readFileSync(
      path.join(ROOT, "scripts", "sync-monaco.mjs"),
      "utf8"
    );
    const csp = buildContentSecurityPolicy();

    expect(workspaceSource).toContain('paths: { vs: "/monaco/vs" }');
    expect(workspaceSource).not.toContain("cdn.jsdelivr.net");
    expect(workspaceSource).not.toContain("unpkg.com");
    expect(workspaceSource).toContain("MONACO_LOAD_TIMEOUT_MS");
    expect(workspaceSource).toContain("handleRetryMonaco");
    expect(workspaceSource).toContain("Code Editor Failed to Initialize");
    expect(workspaceSource).toContain("Retry Editor");
    expect(workspaceSource).toContain("Use Fallback Editor");
    expect(workspaceSource).toContain("supportsWebWorkers");
    expect(workspaceSource).toContain("Focus Mode");
    expect(workspaceSource).toContain("Reset Layout");

    expect(syncScript).toContain("monaco-editor");
    expect(csp).toContain("script-src 'self' 'unsafe-inline'");
    expect(csp).toContain("worker-src 'self' blob:");
    expect(csp).not.toContain("cdn.jsdelivr.net");
  });
});
