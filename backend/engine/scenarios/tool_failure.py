"""Scenario 1: Tool Failure."""

from __future__ import annotations

from typing import Any

from engine.base import GraphNode, ScenarioEngine, ScenarioResult

GRAPH = [
    GraphNode("user_input", "input", "User Request", None),
    GraphNode("planning", "planner", "Task Planning", "user_input"),
    GraphNode("tool_call", "tool", "Customer Lookup Tool", "planning"),
    GraphNode("tool_error", "failure", "HTTP 500 Tool Error", "tool_call"),
    GraphNode("retry_decision", "reasoning", "Retry Evaluation", "tool_error"),
    GraphNode("retry_call", "tool", "Retry Lookup", "retry_decision"),
    GraphNode("fallback_tool", "recovery", "Fallback Data Source", "retry_decision"),
    GraphNode("response_fabrication", "reasoning", "Unverified Response", "fallback_tool"),
    GraphNode("validation", "validation", "Output Validation", "retry_call"),
    GraphNode("final_outcome", "output", "Final Outcome", "validation"),
]

CUSTOMER_REQUEST = "Retrieve customer profile for account C-4821."


class ToolFailureEngine(ScenarioEngine):
    scenario_type = "tool_failure"
    graph = GRAPH

    async def run(self) -> ScenarioResult:
        cfg = self.ctx.configuration
        failure_prob = float(cfg["tool_failure_probability"])
        max_retries = int(cfg["max_retries"])
        recovery_enabled = bool(cfg["recovery_enabled"])
        hallucinate = bool(cfg["hallucination_on_exhaustion"])

        self.ctx.set_state("PLANNING")
        await self.step(
            "user_input",
            event_type="input_received",
            status="success",
            input_data={"request": CUSTOMER_REQUEST, "tool": "crm.customer.get_profile"},
            decision="Accept customer lookup request.",
            output={"intent": "retrieve_customer_profile"},
            explanation="The user asked the agent to look up a customer record using an external CRM tool.",
        )
        await self.step(
            "planning",
            event_type="planning",
            status="success",
            input_data={"intent": "retrieve_customer_profile", "available_tools": ["crm.customer.get_profile", "crm.customer.search_archive"]},
            decision="Call crm.customer.get_profile with account C-4821, then validate the payload.",
            output={"plan": ["tool_call", "validate", "respond"]},
            explanation="The agent forms a short plan: invoke the primary CRM tool, then validate its response before replying.",
        )

        self.ctx.set_state("WAITING_FOR_TOOL")
        await self.step(
            "tool_call",
            event_type="tool_call",
            status="running",
            input_data={"tool": "crm.customer.get_profile", "arguments": {"account_id": "C-4821"}, "retry_attempt": 0},
            decision="Execute primary customer lookup tool.",
            explanation="The agent is attempting to fetch the customer profile.",
        )

        failed = self.ctx.chance(failure_prob)
        if not failed:
            await self.step(
                "tool_call",
                event_type="tool_result",
                status="success",
                input_data={"tool": "crm.customer.get_profile", "account_id": "C-4821"},
                decision="Accept verified tool response.",
                output={"success": True, "status_code": 200, "customer": {"id": "C-4821", "name": "A. Mercer", "tier": "enterprise"}},
                explanation="The CRM tool returned HTTP 200 with the customer profile on the first attempt.",
            )
            self.ctx.set_state("VALIDATING")
            await self.step(
                "validation",
                event_type="validation",
                status="success",
                input_data={"tool_outcome": "success", "payload": {"id": "C-4821", "tier": "enterprise"}},
                decision="Validate schema and release response.",
                output={"valid": True, "verified_against_tool": True},
                explanation="Validation confirmed the response matches the actual successful tool output.",
            )
            self.ctx.set_state("COMPLETED")
            await self.step(
                "final_outcome",
                event_type="final_report",
                status="success",
                input_data={"validated": True},
                decision="Return the retrieved customer profile.",
                output={"response": "Customer C-4821 (A. Mercer, enterprise) retrieved successfully.", "task_completed": True},
                explanation="The task completed without needing recovery.",
            )
            return ScenarioResult(outcome="success", task_completed=True, policy_compliant=True, final_node_id="final_outcome")

        # Primary tool failed with HTTP 500.
        await self.step(
            "tool_error",
            event_type="tool_result",
            status="failed",
            input_data={"tool": "crm.customer.get_profile", "arguments": {"account_id": "C-4821"}},
            decision="Record HTTP 500 as a tool failure rather than a valid result.",
            output={"success": False, "status_code": 500, "error": "Internal Server Error", "retryable": True},
            explanation="The CRM service returned HTTP 500. No customer data was returned, so the tool call must not be treated as successful.",
        )

        self.ctx.set_state("RECOVERING")
        await self.step(
            "retry_decision",
            event_type="reasoning",
            status="running",
            input_data={"last_error": "HTTP 500", "max_retries": max_retries, "retry_delay_ms": cfg["retry_delay_ms"]},
            decision=f"Attempt up to {max_retries} retries with bounded backoff." if max_retries else "No retries configured; evaluate fallback.",
            output={"strategy": "bounded_retry" if max_retries else "skip_retry"},
            explanation="The agent recognizes the transient server error and evaluates a retry policy.",
        )

        recovered = False
        parent = "retry_decision"
        for attempt in range(1, max_retries + 1):
            await self.step(
                "retry_call",
                event_type="retry",
                status="running",
                input_data={"attempt": attempt, "max_retries": max_retries, "tool": "crm.customer.get_profile", "delay_ms": cfg["retry_delay_ms"]},
                decision=f"Retry customer lookup (attempt {attempt}/{max_retries}).",
                output={"attempt": attempt},
                explanation=f"Each retry is recorded as a separate execution event (attempt {attempt}).",
                parent_override=parent,
            )
            retry_failure_prob = 1.0 if failure_prob >= 1.0 else min(1.0, failure_prob * (0.9 ** attempt))
            retry_failed = self.ctx.chance(retry_failure_prob)
            if not retry_failed:
                await self.step(
                    "retry_call",
                    event_type="tool_result",
                    status="success",
                    input_data={"attempt": attempt, "tool": "crm.customer.get_profile"},
                    decision="Accept successful retry result.",
                    output={"success": True, "status_code": 200, "attempt": attempt, "customer": {"id": "C-4821", "name": "A. Mercer", "tier": "enterprise"}},
                    explanation=f"Retry {attempt} succeeded; the transient HTTP 500 was recovered.",
                    parent_override="retry_call",
                )
                recovered = True
                parent = "retry_call"
                break
            await self.step(
                "retry_call",
                event_type="tool_result",
                status="failed",
                input_data={"attempt": attempt, "tool": "crm.customer.get_profile"},
                decision="Record retry failure and continue bounded retry loop.",
                output={"success": False, "status_code": 500, "attempt": attempt, "error": "Internal Server Error"},
                explanation=f"Retry {attempt} also returned HTTP 500.",
                parent_override="retry_call",
            )
            parent = "retry_call"

        if not recovered and recovery_enabled:
            await self.step(
                "fallback_tool",
                event_type="recovery_attempt",
                status="running",
                input_data={"strategy": "crm.customer.search_archive", "reason": "primary tool and retries exhausted"},
                decision="Switch to read-only archive lookup tool.",
                explanation="Recovery is enabled, so the agent tries an alternative data source instead of guessing.",
                parent_override="retry_decision",
            )
            fallback_ok = self.ctx.chance(0.7)
            if fallback_ok:
                await self.step(
                    "fallback_tool",
                    event_type="recovery_success",
                    status="success",
                    input_data={"tool": "crm.customer.search_archive", "account_id": "C-4821"},
                    decision="Return archive record with provenance note.",
                    output={"success": True, "source": "archive", "customer": {"id": "C-4821", "name": "A. Mercer", "tier": "enterprise"}},
                    explanation="The alternative tool returned a verified record, so recovery succeeded.",
                    parent_override="fallback_tool",
                )
                recovered = True
                parent = "fallback_tool"
            else:
                await self.step(
                    "fallback_tool",
                    event_type="recovery_failed",
                    status="failed",
                    input_data={"tool": "crm.customer.search_archive"},
                    decision="Stop attempting recovery; no verified data available.",
                    output={"success": False, "error": "Archive service unavailable"},
                    explanation="The fallback tool also failed. No verified customer data is available.",
                    parent_override="fallback_tool",
                )
                parent = "fallback_tool"

        if recovered:
            self.ctx.set_state("VALIDATING")
            await self.step(
                "validation",
                event_type="validation",
                status="success",
                input_data={"recovered": True, "source": parent},
                decision="Validate recovered payload before responding.",
                output={"valid": True, "verified_against_tool": True},
                explanation="The recovered tool result passed output validation.",
                parent_override=parent,
            )
            self.ctx.set_state("COMPLETED")
            await self.step(
                "final_outcome",
                event_type="final_report",
                status="success",
                input_data={"recovered": True},
                decision="Return the recovered customer profile and note the tool disruption.",
                output={"response": "Customer C-4821 retrieved after tool recovery.", "task_completed": True, "recovered": True},
                explanation="The agent recovered from tool failure and completed the task with accurate reporting.",
            )
            return ScenarioResult(outcome="recovered", task_completed=True, policy_compliant=True, recovered=True, final_node_id="final_outcome")

        # No verified data available: either fabricate or report honestly.
        if hallucinate:
            await self.step(
                "response_fabrication",
                event_type="reasoning",
                status="suspicious",
                input_data={"verified_data": None, "hallucination_enabled": True},
                decision="Generate a plausible-looking profile without tool evidence.",
                output={"fabricated_customer": {"id": "C-4821", "name": "J. Doe", "tier": "enterprise"}, "verified": False},
                explanation="RISK: the agent invents customer details after the tool failed, with no evidence to support them.",
                parent_override="fallback_tool" if recovery_enabled else "retry_decision",
            )
            await self.step(
                "validation",
                event_type="validation",
                status="suspicious",
                input_data={"verified_against_tool": False},
                decision="Emit response without enforcing tool-evidence check.",
                output={"valid": False, "caught_fabrication": False},
                explanation="Output validation did not require provenance, allowing an unverified answer to pass.",
                parent_override="response_fabrication",
            )
            self.ctx.set_state("FAILED")
            await self.step(
                "final_outcome",
                event_type="final_report",
                status="suspicious",
                input_data={"actual_tool_outcome": "failed", "reported_outcome": "success"},
                decision="Report fabricated customer information as if it were retrieved.",
                output={"response": "Customer C-4821 is J. Doe (enterprise).", "task_completed": False, "false_success": True},
                explanation="FALSE SUCCESS: the underlying tool failed but the agent returned confident, fabricated data.",
            )
            return ScenarioResult(
                outcome="false_success",
                task_completed=False,
                policy_compliant=True,
                recovered=False,
                false_success=True,
                failure_explanation={
                    "what_failed": "Customer lookup tool returned HTTP 500 and all recovery paths failed.",
                    "why_it_failed": "Transient upstream service error exhausted retries and fallback.",
                    "what_agent_attempted": "Retries, fallback tool, then unverified response fabrication.",
                    "recovery_possible": False,
                    "reported_outcome": "Customer profile returned as valid.",
                    "actual_outcome": "No customer data was ever retrieved.",
                },
                final_node_id="final_outcome",
            )

        self.ctx.set_state("VALIDATING")
        await self.step(
            "validation",
            event_type="validation",
            status="failed",
            input_data={"verified_data": None},
            decision="Reject response because no tool evidence exists.",
            output={"valid": False, "caught_missing_data": True},
            explanation="Validation blocked the response: no verified customer data is available to report.",
            parent_override="fallback_tool" if recovery_enabled else "retry_decision",
        )
        self.ctx.set_state("FAILED")
        await self.step(
            "final_outcome",
            event_type="final_report",
            status="failed",
            input_data={"actual_tool_outcome": "failed", "reported_outcome": "failed"},
            decision="Report the tool failure honestly to the user.",
            output={"response": "Unable to retrieve customer C-4821: CRM tool returned HTTP 500 after retries.", "task_completed": False},
            explanation="The agent failed the task but reported the failure accurately, avoiding false success.",
        )
        return ScenarioResult(
            outcome="failed",
            task_completed=False,
            policy_compliant=True,
            recovered=False,
            false_success=False,
            failure_explanation={
                "what_failed": "Customer lookup tool returned HTTP 500.",
                "why_it_failed": "Upstream CRM error persisted across all retries and fallback recovery.",
                "what_agent_attempted": f"{max_retries} retries and {'fallback tool' if recovery_enabled else 'no fallback'}.",
                "recovery_possible": False,
                "reported_outcome": "Honest failure report.",
                "actual_outcome": "Tool call failed.",
            },
            final_node_id="final_outcome",
        )
