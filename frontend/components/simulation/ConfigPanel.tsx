"use client";

import { ChevronDown, Play, RotateCcw } from "lucide-react";
import { useLabStore } from "@/stores/useLabStore";
import type { ConfigField, DemoExperiment, ScenarioInfo, ScenarioType } from "@/types";
import { scenarioColor } from "@/lib/api";

function FieldControl({
  field,
  value,
  onChange,
}: {
  field: ConfigField;
  value: string | number | boolean;
  onChange: (v: string | number | boolean) => void;
}) {
  if (field.type === "boolean") {
    return (
      <div className="flex items-center justify-between gap-3 rounded-md border border-hairline bg-background px-3 py-2.5">
        <div>
          <div className="flex items-center gap-2 text-body-sm text-on-card">
            {field.label}
            {field.locked && <span className="mono text-label text-muted">backend locked</span>}
          </div>
          <div className="mt-1 text-label leading-snug text-muted">{field.description}</div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={Boolean(value)}
          disabled={field.locked}
          title={field.locked ? "This permission gate cannot be disabled by any configuration" : undefined}
          onClick={() => !field.locked && onChange(!value)}
          className={`relative h-5 w-9 shrink-0 rounded-md transition-colors ${
            value ? "bg-accent" : "bg-raised border border-hairline"
          } ${field.locked ? "cursor-not-allowed opacity-75" : ""}`}
        >
          <span
            className={`absolute top-0.5 h-4 w-4 rounded-sm transition-colors ${value ? "left-[18px] bg-on-accent" : "left-0.5 bg-secondary"}`}
          />
        </button>
      </div>
    );
  }

  if (field.type === "select") {
    return (
      <div>
        <label className="mb-1.5 block text-body-sm text-on-card">{field.label}</label>
        <div className="relative">
          <select
            value={String(value)}
            onChange={(e) => onChange(e.target.value)}
            className="w-full appearance-none rounded-md border border-hairline bg-background px-3 py-2 pr-8 text-body-sm text-on-card outline-none focus:border-accent"
          >
            {(field.options ?? []).map((opt) => (
              <option key={opt} value={opt} className="bg-card">
                {opt.replace(/_/g, " ")}
              </option>
            ))}
          </select>
          <ChevronDown size={14} strokeWidth={1.5} className="pointer-events-none absolute right-2.5 top-2.5 text-muted" />
        </div>
        <p className="mt-1 text-label leading-snug text-muted">{field.description}</p>
      </div>
    );
  }

  const numeric = Number(value ?? field.default);
  const min = field.min ?? 0;
  const max = field.max ?? 1;
  const step = field.step ?? 0.05;
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <label className="text-body-sm text-on-card">{field.label}</label>
        <span className="mono rounded-sm border border-hairline bg-background px-1.5 py-0.5 text-label text-on-card">
          {field.type === "probability" ? `${Math.round(numeric * 100)}%` : numeric}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={numeric}
        onChange={(e) => onChange(Number(e.target.value))}
        className="input-range w-full cursor-pointer"
      />
      <p className="mt-1 text-label leading-snug text-muted">{field.description}</p>
    </div>
  );
}

export function ConfigPanel({
  scenarios,
  demos,
  onRun,
  isRunning,
}: {
  scenarios: ScenarioInfo[];
  demos: DemoExperiment[];
  onRun: () => void;
  isRunning: boolean;
}) {
  const {
    scenarioType,
    config,
    seed,
    selectedDemoKey,
    selectScenario,
    updateConfig,
    setSeed,
    resetConfig,
    loadDemo,
  } = useLabStore();
  const scenario = scenarios.find((s) => s.type === scenarioType);
  const scenarioDemos = demos.filter((d) => d.scenario_type === scenarioType);

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <div className="border-b border-hairline px-4 py-3">
        <div className="mono text-label text-muted">Experiment configuration</div>
      </div>

      <div className="space-y-6 p-4">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-body-sm text-on-card">Failure scenario</span>
            <span className="mono text-label text-muted">{scenarios.length} available</span>
          </div>
          <div className="space-y-1">
            {scenarios.map((item) => {
              const active = item.type === scenarioType;
              return (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => selectScenario(item.type as ScenarioType)}
                  className={`flex w-full items-center gap-2.5 rounded-md border px-3 py-2 text-left transition-[background-color,border-color,color,transform] duration-150 active:translate-y-px ${
                    active
                      ? "border-hairline bg-raised text-on-card"
                      : "border-transparent bg-background text-secondary hover:bg-card hover:text-on-card"
                  }`}
                >
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: scenarioColor(item.type) }} />
                  <span className="min-w-0 flex-1 truncate text-body-sm">{item.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {scenario && (
          <div className="rounded-md border border-hairline bg-background p-3">
            <div className="mono text-label text-secondary">{scenario.tagline}</div>
            <p className="mt-2 text-body-sm leading-relaxed text-secondary">{scenario.objective}</p>
            <div className="mt-3 rounded-sm border border-hairline bg-card px-2.5 py-2">
              <div className="mono text-label text-muted">Example request</div>
              <div className="mt-1 text-body-sm text-on-card">&ldquo;{scenario.example_request}&rdquo;</div>
            </div>
          </div>
        )}

        <div className="space-y-3">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-body-sm text-on-card">Simulation seed</label>
              <button
                type="button"
                onClick={() => setSeed(Math.floor(Math.random() * 100000))}
                className="mono text-label text-accent hover:underline"
              >
                Randomize
              </button>
            </div>
            <input
              type="number"
              min={0}
              max={2147483647}
              value={seed}
              onChange={(e) => setSeed(Number(e.target.value) || 0)}
              className="mono w-full rounded-md border border-hairline bg-background px-3 py-2 text-body-sm text-on-card outline-none focus:border-accent"
            />
            <p className="mt-1 text-label text-muted">Same scenario, config, and seed reproduce identical events</p>
          </div>

          {scenario?.config_fields.map((field) => (
            <FieldControl
              key={field.name}
              field={field}
              value={config[field.name] ?? field.default}
              onChange={(v) => updateConfig(field.name, v)}
            />
          ))}
        </div>

        <div className="space-y-2 border-t border-hairline pt-4">
          <button
            type="button"
            onClick={onRun}
            disabled={isRunning || !scenario}
            className="flex w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 text-body-sm font-medium text-on-primary transition-colors hover:bg-on-card disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Play size={15} strokeWidth={1.5} />
            {isRunning ? "Executing simulation" : "Run simulation"}
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={resetConfig}
              className="flex items-center justify-center gap-1.5 rounded-md border border-hairline bg-background px-3 py-2 text-body-sm text-secondary transition-colors hover:bg-raised hover:text-on-card"
            >
              <RotateCcw size={14} strokeWidth={1.5} /> Reset
            </button>
            <button
              type="button"
              onClick={() => {
                if (scenarioDemos.length) loadDemo(scenarioDemos[0]);
              }}
              disabled={!scenarioDemos.length}
              className="flex items-center justify-center gap-1.5 rounded-md border border-hairline bg-background px-3 py-2 text-body-sm text-secondary transition-colors hover:bg-raised hover:text-on-card disabled:opacity-40"
            >
              Load example
            </button>
          </div>
        </div>

        {scenarioDemos.length > 0 && (
          <div className="border-t border-hairline pt-4">
            <div className="mb-2 mono text-label text-muted">Demo presets</div>
            <div className="space-y-1">
              {scenarioDemos.map((demo) => (
                <button
                  key={demo.key}
                  type="button"
                  onClick={() => loadDemo(demo)}
                  className={`w-full rounded-md border px-2.5 py-2 text-left transition-colors ${
                    selectedDemoKey === demo.key
                      ? "border-hairline bg-raised"
                      : "border-transparent bg-background hover:bg-card"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-body-sm font-medium text-on-card">{demo.title}</span>
                    <span className="mono shrink-0 text-label text-muted">{demo.label}</span>
                  </div>
                  <p className="mt-1 text-label leading-snug text-muted">{demo.description}</p>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
