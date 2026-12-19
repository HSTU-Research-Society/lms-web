"use client";

import { useState } from "react";
import { MarkdownKatex } from "./MarkdownKatex";
import { trackEvent } from "@/lib/ga";
import type { CodeLabConfig } from "@/types/lms";

interface PyodideInstance {
  runPythonAsync: (code: string) => Promise<unknown>;
  loadPackagesFromImports: (code: string) => Promise<void>;
  globals: {
    get: (key: string) => unknown;
    set: (key: string, value: unknown) => void;
  };
}

interface WebRInstance {
  init: () => Promise<void>;
  Shelter: new () => Promise<{
    captureR: (
      code: string,
      options?: {
        withAutoprint?: boolean;
        captureStreams?: boolean;
        captureConditions?: boolean;
        captureGraphics?: { width: number; height: number };
      }
    ) => Promise<{
      output: Array<{ type: string; data: string }>;
      images?: ImageBitmap[];
    }>;
    purge: () => Promise<void>;
  }>;
}

declare global {
  interface Window {
    loadPyodide?: (config?: { indexURL?: string }) => Promise<PyodideInstance>;
  }
}

let pyodidePromise: Promise<PyodideInstance> | null = null;
let webrPromise: Promise<WebRInstance> | null = null;

async function getPyodide(): Promise<PyodideInstance> {
  if (pyodidePromise) return pyodidePromise;

  pyodidePromise = new Promise<PyodideInstance>((resolve, reject) => {
    const cdnBase = "https://cdn.jsdelivr.net/pyodide/v0.26.4/full/";

    const init = () => {
      if (!window.loadPyodide) {
        reject(new Error("Pyodide loader not found"));
        return;
      }
      window
        .loadPyodide({ indexURL: cdnBase })
        .then(resolve)
        .catch(reject);
    };

    if (window.loadPyodide) {
      init();
      return;
    }

    const existing = document.querySelector<HTMLScriptElement>('script[data-pyodide-loader="true"]');
    if (existing) {
      existing.addEventListener("load", init, { once: true });
      existing.addEventListener("error", () => reject(new Error("Failed to load Pyodide")), {
        once: true
      });
      return;
    }

    const script = document.createElement("script");
    script.src = `${cdnBase}pyodide.js`;
    script.async = true;
    script.dataset.pyodideLoader = "true";
    script.onload = init;
    script.onerror = () => reject(new Error("Failed to load Pyodide from CDN"));
    document.head.appendChild(script);
  }).catch((err) => {
    pyodidePromise = null;
    throw err;
  });

  return pyodidePromise;
}

async function getWebR(): Promise<WebRInstance> {
  if (webrPromise) return webrPromise;

  webrPromise = (async () => {
    const dynamicImport = new Function("u", "return import(u)") as (
      u: string
    ) => Promise<{ WebR: new () => WebRInstance }>;
    const mod = await dynamicImport("https://webr.r-wasm.org/latest/webr.mjs");
    const webR = new mod.WebR();
    await webR.init();
    return webR;
  })().catch((err) => {
    webrPromise = null;
    throw err;
  });

  return webrPromise;
}

function imageBitmapToDataUrl(bitmap: ImageBitmap): string {
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.drawImage(bitmap, 0, 0);
  }
  return canvas.toDataURL("image/png");
}

interface CodeLabBlockProps {
  courseId: number;
  lessonId: number;
  lab: CodeLabConfig;
  alreadyCompleted: boolean;
  onLabPassed: () => void;
}

export function CodeLabBlock({
  courseId,
  lessonId,
  lab,
  alreadyCompleted,
  onLabPassed
}: CodeLabBlockProps) {
  const [code, setCode] = useState(lab.starterCode || "");
  const [running, setRunning] = useState(false);
  const [statusText, setStatusText] = useState<string | null>(null);
  const [stdout, setStdout] = useState("");
  const [stderr, setStderr] = useState("");
  const [plots, setPlots] = useState<string[]>([]);
  const [passed, setPassed] = useState(alreadyCompleted);
  const [testResult, setTestResult] = useState<{ ok: boolean; msg: string } | null>(null);

  async function executeCode(runTests: boolean) {
    setRunning(true);
    setStdout("");
    setStderr("");
    setPlots([]);
    setTestResult(null);

    try {
      if (lab.language === "python") {
        setStatusText("Loading Python (Pyodide WASM)...");
        const py = await getPyodide();
        setStatusText("Running Python...");

        const combined = runTests && lab.hiddenTests.trim()
          ? `${code}\n\n# --- Hidden Tests ---\n${lab.hiddenTests}`
          : code;

        try {
          await py.loadPackagesFromImports(combined);
        } catch {
          // Ignore package autoload failures for non-pyodide imports
        }

        const runnerWrapper = `
import sys, io, base64, traceback
_buf_out = io.StringIO()
_buf_err = io.StringIO()
_plots = []
_old_out, _old_err = sys.stdout, sys.stderr
sys.stdout, sys.stderr = _buf_out, _buf_err

try:
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    def _capture_show(*args, **kwargs):
        for fig_num in plt.get_fignums():
            fig = plt.figure(fig_num)
            bio = io.BytesIO()
            fig.savefig(bio, format="png", bbox_inches="tight", dpi=110)
            _plots.append("data:image/png;base64," + base64.b64encode(bio.getvalue()).decode("ascii"))
        plt.close("all")
    plt.show = _capture_show
except Exception:
    pass

_ns = {}
_student_ok = True
_tests_ok = False
_test_error = ""

try:
    exec(_student_code, _ns)
except Exception:
    _student_ok = False
    traceback.print_exc(file=_buf_err)

if _student_ok and _run_tests and _hidden_tests.strip():
    try:
        exec(_hidden_tests, _ns)
        _tests_ok = True
    except Exception as _e:
        _tests_ok = False
        _test_error = f"{type(_e).__name__}: {_e}" if str(_e) else type(_e).__name__
elif _student_ok and _run_tests and not _hidden_tests.strip():
    _tests_ok = True

sys.stdout, sys.stderr = _old_out, _old_err
(_buf_out.getvalue(), _buf_err.getvalue(), _plots, _student_ok, _tests_ok, _test_error)
`;
        py.globals.set("_student_code", code);
        py.globals.set("_hidden_tests", lab.hiddenTests || "");
        py.globals.set("_run_tests", runTests);

        const resProxy = (await py.runPythonAsync(runnerWrapper)) as {
          toJs?: () => unknown[];
          destroy?: () => void;
        };
        const tuple = resProxy.toJs ? resProxy.toJs() : (resProxy as unknown as unknown[]);
        resProxy.destroy?.();

        const [outStr, errStr, plotList, studentOk, testsOk, testErr] = tuple as [
          string,
          string,
          string[],
          boolean,
          boolean,
          string
        ];

        setStdout(outStr || "");
        setStderr(errStr || "");
        setPlots(Array.isArray(plotList) ? plotList : []);

        if (runTests) {
          if (studentOk && testsOk) {
            setPassed(true);
            setTestResult({ ok: true, msg: "All hidden tests passed! Lab marked complete." });
            trackEvent("code_lab_passed", {
              course_id: courseId,
              lesson_id: lessonId,
              language: "python"
            });
            onLabPassed();
          } else if (!studentOk) {
            setTestResult({
              ok: false,
              msg: "Your code raised an error before hidden tests could run."
            });
          } else {
            setTestResult({
              ok: false,
              msg: testErr || "One or more hidden assertions failed."
            });
          }
        }
      } else {
        // R via WebR WASM
        setStatusText("Loading R (WebR WASM)...");
        const webR = await getWebR();
        setStatusText("Running R...");

        const shelter = await new webR.Shelter();
        try {
          const studentRes = await shelter.captureR(code, {
            withAutoprint: true,
            captureStreams: true,
            captureConditions: false,
            captureGraphics: { width: 640, height: 420 }
          });

          const outLines: string[] = [];
          const errLines: string[] = [];
          for (const item of studentRes.output) {
            if (item.type === "stderr") errLines.push(item.data);
            else outLines.push(item.data);
          }

          setStdout(outLines.join("\n"));
          setStderr(errLines.join("\n"));
          if (studentRes.images && studentRes.images.length > 0) {
            setPlots(studentRes.images.map(imageBitmapToDataUrl));
          }

          if (runTests) {
            if (!lab.hiddenTests.trim()) {
              setPassed(true);
              setTestResult({ ok: true, msg: "Code ran cleanly! Lab marked complete." });
              trackEvent("code_lab_passed", {
                course_id: courseId,
                lesson_id: lessonId,
                language: "r"
              });
              onLabPassed();
            } else {
              try {
                await shelter.captureR(lab.hiddenTests, {
                  withAutoprint: false,
                  captureStreams: true,
                  captureConditions: false
                });
                setPassed(true);
                setTestResult({ ok: true, msg: "All hidden R tests passed! Lab marked complete." });
                trackEvent("code_lab_passed", {
                  course_id: courseId,
                  lesson_id: lessonId,
                  language: "r"
                });
                onLabPassed();
              } catch (testErr) {
                setTestResult({
                  ok: false,
                  msg:
                    testErr instanceof Error
                      ? testErr.message
                      : "One or more hidden R assertions failed."
                });
              }
            }
          }
        } finally {
          await shelter.purge();
        }
      }
    } catch (err) {
      setStderr(err instanceof Error ? err.message : "Execution failed");
      if (runTests) {
        setTestResult({ ok: false, msg: "Could not complete test run." });
      }
    } finally {
      setRunning(false);
      setStatusText(null);
    }
  }

  const langLabel = lab.language === "r" ? "R (WebR WASM)" : "Python (Pyodide WASM)";

  return (
    <section className="space-y-4 rounded-xl border border-slate-200 bg-canvas p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-cobalt">
            In-Browser Code Lab · {langLabel}
          </p>
          <h2 className="mt-1 text-base font-semibold text-ink">
            {lab.title || "Interactive Research Lab"}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          {passed && (
            <span className="rounded-full bg-emerald-50 px-3 py-1 font-mono text-xs font-semibold text-emerald-700">
              ✓ Passed
            </span>
          )}
          <button
            type="button"
            onClick={() => setCode(lab.starterCode || "")}
            className="rounded-md border border-slate-200 bg-white px-3 py-1 font-mono text-xs text-muted hover:text-ink"
          >
            Reset Code
          </button>
        </div>
      </div>

      {lab.instructions && (
        <div className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-700">
          <MarkdownKatex content={lab.instructions} />
        </div>
      )}

      <div className="overflow-hidden rounded-lg border border-slate-300 bg-void">
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2 text-[11px] text-slate-400">
          <span className="font-mono">
            {lab.language === "r" ? "script.R" : "main.py"} · runs 100% locally in your browser
          </span>
          {statusText && <span className="font-mono text-warp-gold">{statusText}</span>}
        </div>
        <textarea
          rows={11}
          spellCheck={false}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          className="w-full resize-y bg-void p-4 font-mono text-xs leading-relaxed text-slate-100 focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          disabled={running}
          onClick={() => void executeCode(false)}
          className="rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-ink transition hover:bg-slate-surface disabled:opacity-50"
        >
          {running ? "Running..." : "▶ Run Code"}
        </button>
        <button
          type="button"
          disabled={running}
          onClick={() => void executeCode(true)}
          className="rounded-md bg-cobalt px-4 py-2 text-xs font-semibold text-white transition hover:bg-cobalt-hover disabled:opacity-50"
        >
          {running ? "Checking..." : "Run & Check Tests"}
        </button>
      </div>

      {testResult && (
        <div
          className={`rounded-lg border px-4 py-3 text-xs font-medium ${
            testResult.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-amber-300 bg-amber-50 text-amber-900"
          }`}
        >
          {testResult.ok ? "✓ " : "✕ "}
          {testResult.msg}
        </div>
      )}

      {(stdout || stderr || plots.length > 0) && (
        <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
          <p className="font-mono text-[10px] uppercase tracking-wider text-muted">Output</p>
          {stdout && (
            <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded bg-slate-surface p-3 font-mono text-xs text-ink">
              {stdout}
            </pre>
          )}
          {stderr && (
            <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded border border-red-200 bg-red-50 p-3 font-mono text-xs text-red-700">
              {stderr}
            </pre>
          )}
          {plots.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {plots.map((src, idx) => (
                <img
                  key={idx}
                  src={src}
                  alt={`Lab plot ${idx + 1}`}
                  className="w-full rounded-md border border-slate-200 bg-white"
                />
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
