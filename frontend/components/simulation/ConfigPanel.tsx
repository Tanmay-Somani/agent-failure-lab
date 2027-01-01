"use client";

import { ChevronDown, FlaskConical, Play, RotateCcw, Sparkles } from "lucide-react";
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
      <div
        className={`flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-bg-secondary/60 px-3 py-2.5 ${
          field.locked ? "" : "cursor-pointer"
        }`}
      >
        <div>
          <div className="flex items-center gap-1.5 text-[12px] font-medium text-text-primary">
            {field.label}
            {field.locked && <span className="mono rounded border border-warning/30 bg-warning/10 px-1 py-0.5 text-[8.5px] uppercase text-warning">backend locked</span>}
          </div>
          <div className="mt-0.5 text-[10.5px] leading-snug text-text-secondary">{field.description}</div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={Boolean(value)}
          disabled={field.locked}
          title={field.locked ? "This permission gate cannot be disabled by any configuration" : undefined}
          onClick={() => !field.locked && onChange(!value)}
          className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${value ? "bg-blue" : "bg-border"} ${
            field.locked ? "cursor-not-allowed opacity-75" : ""
          }`}
        >
          <span
            className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${value ? "left-[18px]" : "left-0.5"}`}
          />
        </button>
      </div>
    );
  }

  if (field.type === "select") {
    return (
      <div>
        <label className="mb-1.5 block text-[11.5px] font-medium text-text-primary">{field.label}</label>
        <div className="relative">
          <select
            value={String(value)}
            onChange={(e) => onChange(e.target.value)}
            className="w-full appearance-none rounded-lg border border-border bg-bg-secondary/80 px-3 py-2 pr-8 text-[12px] text-text-primary outline-none focus:border-blue/60"
          >
            {(field.options ?? []).map((opt) => (
              <option key={opt} value={opt} className="bg-card">
                {opt.replace(/_/g, " ")}
              </option>
            ))}
          </select>
          <ChevronDown size={14} className="pointer-events-none absolute right-2.5 top-2.5 text-text-secondary" />
        </div>
        <p className="mt-1 text-[10.5px] leading-snug text-text-secondary">{field.description}</p>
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
        <label className="text-[11.5px] font-medium text-text-primary">{field.label}</label>
        <span className="mono rounded border border-border bg-bg-secondary px-1.5 py-0.5 text-[10.5px] text-cyan">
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
      <p className="mt-1 text-[10.5px] leading-snug text-text-secondary">{field.description}</p>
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
      <div className="border-b border-border/70 px-4 py-3">
        <div className="mono text-[10px] uppercase tracking-[0.14em] text-text-secondary">Experiment Configuration</div>
      </div>

      <div className="space-y-5 p-4">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11.5px] font-medium text-text-primary">Failure scenario</span>
            <span className="mono text-[10px] text-text-secondary">{scenarios.length} available</span>
          </div>
          <div className="space-y-1.5">
            {scenarios.map((item) => {
              const active = item.type === scenarioType;
              return (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => selectScenario(item.type as ScenarioType)}
                  className={`flex w-full items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition-all ${
                    active
                      ? "border-blue/45 bg-blue/10 text-text-primary"
                      : "border-border/70 bg-bg-secondary/50 text-text-secondary hover:border-border hover:text-text-primary"
                  }`}
                >
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: scenarioColor(item.type) }} />
                  <span className="min-w-0 flex-1 truncate text-[12px] font-medium">{item.name}</span>
                  {active && <span className="mono text-[9px] uppercase text-blue">selected</span>}
                </button>
              );
            })}
          </div>
        </div>

        {scenario && (
          <div className="rounded-lg border border-border/70 bg-bg-secondary/70 p-3">
            <div className="mono text-[10px] uppercase tracking-[0.12em] text-blue">{scenario.tagline}</div>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-text-secondary">{scenario.objective}</p>
            <div className="mt-2.5 rounded border border-border/60 bg-bg/60 px-2.5 py-2">
              <div className="mono text-[9px] uppercase tracking-wider text-text-secondary">Example request</div>
              <div className="mt-1 text-[11.5px] text-text-primary">&ldquo;{scenario.example_request}&rdquo;</div>
            </div>
          </div>
        )}

        <div className="space-y-3">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-[11.5px] font-medium text-text-primary">Simulation seed</label>
              <button
                type="button"
                onClick={() => setSeed(Math.floor(Math.random() * 100000))}
                className="mono text-[10px] text-blue hover:underline"
              >
                randomize
              </button>
            </div>
            <input
              type="number"
              min={0}
              max={2147483647}
              value={seed}
              onChange={(e) => setSeed(Number(e.target.value) || 0)}
              className="mono w-full rounded-lg border border-border bg-bg-secondary/80 px-3 py-2 text-[12px] text-text-primary outline-none focus:border-blue/60"
            />
            <p className="mt-1 text-[10.5px] text-text-secondary">Same scenario, config, and seed reproduce identical events.</p>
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

        <div className="space-y-2 border-t border-border/70 pt-4">
          <button
            type="button"
            onClick={onRun}
            disabled={isRunning || !scenario}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue px-4 py-2.5 text-[13px] font-semibold text-white shadow-[0_6px_22px_rgba(76,141,255,0.28)] transition-all hover:bg-[#5E9BFF] disabled:cursor-not-allowed disabled:opacity-55"
          >
            <Play size={15} fill="currentColor" />
            {isRunning ? "Executing simulation…" : "Run Simulation"}
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={resetConfig}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-border bg-bg-secondary/70 px-3 py-2 text-[11.5px] text-text-secondary hover:border-border hover:text-text-primary transition-colors"
            >
              <RotateCcw size={13} /> Reset
            </button>
            <button
              type="button"
              onClick={() => {
                if (scenarioDemos.length) loadDemo(scenarioDemos[0]);
              }}
              disabled={!scenarioDemos.length}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-border bg-bg-secondary/70 px-3 py-2 text-[11.5px] text-text-secondary hover:border-border hover:text-text-primary transition-colors disabled:opacity-40"
            >
              <Sparkles size={13} /> Load Example
            </button>
          </div>
        </div>

        {scenarioDemos.length > 0 && (
          <div className="border-t border-border/70 pt-4">
            <div className="mb-2 flex items-center gap-1.5 mono text-[10px] uppercase tracking-[0.14em] text-text-secondary">
              <FlaskConical size={12} className="text-cyan" /> Demo presets
            </div>
            <div className="space-y-1.5">
              {scenarioDemos.map((demo) => (
                <button
                  key={demo.key}
                  type="button"
                  onClick={() => loadDemo(demo)}
                  className={`w-full rounded-lg border px-2.5 py-2 text-left transition-colors ${
                    selectedDemoKey === demo.key
                      ? "border-cyan/40 bg-cyan/10"
                      : "border-border/60 bg-bg-secondary/40 hover:border-border"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11.5px] font-medium text-text-primary">{demo.title}</span>
                    <span className="mono shrink-0 text-[9px] text-cyan">{demo.label}</span>
                  </div>
                  <p className="mt-0.5 text-[10.5px] leading-snug text-text-secondary">{demo.description}</p>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
