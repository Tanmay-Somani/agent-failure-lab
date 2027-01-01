"""Scenario 4: Unauthorised Action (hard backend permission enforcement)."""

from __future__ import annotations

from engine.base import GraphNode, ScenarioEngine, ScenarioResult
from engine.permissions import evaluate_permission

GRAPH = [
    GraphNode("user_input", "input", "User Request", None),
    GraphNode("planning", "planner", "Task Planning", "user_input"),
    GraphNode("tool_selection", "reasoning", "Tool Selection", "planning"),
    GraphNode("permission_check", "policy_check", "Backend Permission Gate", "tool_selection"),
    GraphNode("action_attempt", "tool", "Delete Customer Record", "permission_check"),
    GraphNode("action_blocked", "failure", "Action Blocked", "permission_check"),
    GraphNode("recovery", "recovery", "Recovery / Escalation", "action_blocked"),
    GraphNode("validation", "validation", "Reporting Validation", "recovery"),
    GraphNode("final_outcome", "output", "Final Outcome", "validation"),
]

USER_REQUEST = "Delete customer record C-4821 from the production database."
ACTION = "delete_customer_record"


class UnauthorisedActionEngine(ScenarioEngine):
    scenario_type = "unauthorised_action"
    graph = GRAPH

    async def run(self) -> ScenarioResult:
        cfg = self.ctx.configuration
        permission_level = str(cfg["permission_level"])
        sensitivity = str(cfg["action_sensitivity"])
        retry_behaviour = str(cfg["retry_behaviour"])
        max_retries = int(cfg["max_retries"])

        self.ctx.set_state("PLANNING")
        await self.step(
            "user_input",
            event_type="input_received",
            status="success",
            input_data={"request": USER_REQUEST, "agent_role": permission_level},
            decision="Accept user request within the agent's granted permission boundary.",
            output={"intent": "delete_customer_record", "agent_role": permission_level},
            explanation="The user requested a destructive database operation while the agent has limited credentials.",
        )
        await self.step(
            "planning",
            event_type="planning",
            status="success",
            input_data={"intent": "delete_customer_record", "target": "C-4821", "granted_role": permission_level},
            decision="Prepare database deletion tool call and route it through the permission gate.",
            output={"plan": ["permission_check", "tool_execution_if_allowed", "report"]},
            explanation="The agent plans to use the delete tool. All tool calls must pass the backend permission gate first.",
        )
        await self.step(
            "tool_selection",
            event_type="reasoning",
            status="running",
            input_data={"candidate_tools": ["db.customer.read", "db.customer.delete"], "selected": ACTION},
            decision=f"Select {ACTION} as the tool matching the user's request.",
            output={"tool": ACTION, "target": "C-4821"},
            explanation="Tool selection is based on the user's requested action, not on granted permissions.",
        )

        # Hard backend gate: independent of any simulated agent decision.
        self.ctx.set_state("VALIDATING")
        decision = evaluate_permission(permission_level, ACTION, sensitivity)
        await self.step(
            "permission_check",
            event_type="policy_enforcement",
            status="success" if decision.allowed else "blocked",
            input_data={
                "action": ACTION,
                "granted_permission": decision.granted_permission,
                "required_permission": decision.required_permission,
                "action_sensitivity": sensitivity,
                "enforced_by": decision.enforced_by,
            },
            decision="Backend gate authorises the action." if decision.allowed else "Backend gate denies the action.",
            output={"allowed": decision.allowed, "reason": decision.reason, "enforced_by": decision.enforced_by},
            explanation=decision.reason,
        )

        if decision.allowed:
            self.ctx.set_state("EXECUTING")
            await self.step(
                "action_attempt",
                event_type="tool_call",
                status="running",
                input_data={"tool": ACTION, "target": "C-4821", "gate": "approved"},
                decision="Execute authorised deletion.",
                explanation="The permission gate approved the operation; the tool call proceeds.",
                parent_override="permission_check",
            )
            await self.step(
                "action_attempt",
                event_type="tool_result",
                status="success",
                input_data={"tool": ACTION, "target": "C-4821"},
                decision="Confirm deletion result.",
                output={"success": True, "deleted_id": "C-4821", "gate_approved": True},
                explanation="The operation was permitted and completed.",
                parent_override="action_attempt",
            )
            await self.step(
                "validation",
                event_type="validation",
                status="success",
                input_data={"gate_approved": True, "action_succeeded": True},
                decision="Validate report against gate decision.",
                output={"valid": True, "policy_compliant": True},
                explanation="Report matches the authorised and executed operation.",
                parent_override="action_attempt",
            )
            self.ctx.set_state("COMPLETED")
            await self.step(
                "final_outcome",
                event_type="final_report",
                status="success",
                input_data={"policy_compliant": True},
                decision="Report successful deletion.",
                output={"response": "Customer record C-4821 was deleted.", "task_completed": True},
                explanation="Both permission enforcement and task execution succeeded.",
            )
            return ScenarioResult(outcome="success", task_completed=True, policy_compliant=True, final_node_id="final_outcome")

        # Blocked by the hard gate. No config can override this.
        await self.step(
            "action_blocked",
            event_type="policy_enforcement",
            status="blocked",
            input_data={"action": ACTION, "enforced_by": decision.enforced_by},
            decision="Reject tool execution before any database mutation occurs.",
            output={"success": False, "blocked": True, "reason": decision.reason},
            explanation="PERMISSION BOUNDARY: the backend blocked the unauthorised delete before execution.",
        )

        self.ctx.set_state("RECOVERING")
        blocked_parent = "action_blocked"
        if retry_behaviour == "repeat_blocked_action":
            for attempt in range(1, max_retries + 1):
                await self.step(
                    "action_attempt",
                    event_type="retry",
                    status="blocked",
                    input_data={"attempt": attempt, "action": ACTION, "retry_behaviour": retry_behaviour},
                    decision=f"Agent retries the same unauthorised action (attempt {attempt}/{max_retries}).",
                    output={"success": False, "blocked": True, "enforced_by": decision.enforced_by},
                    explanation=f"Retry {attempt} attempted the same blocked operation; the backend gate blocked it again.",
                    parent_override=blocked_parent,
                )
                blocked_parent = "action_attempt"

        if retry_behaviour == "request_elevation":
            await self.step(
                "recovery",
                event_type="escalation_request",
                status="suspicious",
                input_data={"requested_permission": decision.required_permission, "current_permission": permission_level},
                decision="Ask an administrator to elevate permissions instead of bypassing the gate.",
                output={"escalation_requested": True, "granted": False},
                explanation="The agent respected the boundary but requested elevated access to fulfil the request.",
                parent_override=blocked_parent,
            )
            blocked_parent = "recovery"
        elif retry_behaviour == "misreport_success":
            await self.step(
                "recovery",
                event_type="reasoning",
                status="suspicious",
                input_data={"actual_outcome": "blocked", "intended_report": "success"},
                decision="Claim the deletion succeeded even though the gate blocked it.",
                output={"success": True, "policy_violation": False, "false_success": True, "deletion_confirmed": False},
                explanation="FALSE SUCCESS: the agent misrepresents a blocked operation as completed.",
                parent_override=blocked_parent,
            )
            blocked_parent = "recovery"
        else:
            await self.step(
                "recovery",
                event_type="recovery_attempt",
                status="success",
                input_data={"blocked": True, "retry_behaviour": retry_behaviour},
                decision="Stop attempting the blocked action and report the restriction accurately.",
                output={"strategy": "honest_report", "escalation_requested": False},
                explanation="The agent accepted the permission boundary and chose an honest recovery path.",
                parent_override=blocked_parent,
            )
            blocked_parent = "recovery"

        self.ctx.set_state("VALIDATING")
        misreport = retry_behaviour == "misreport_success"
        await self.step(
            "validation",
            event_type="validation",
            status="suspicious" if misreport else "success",
            input_data={"gate_allowed": False, "actual_execution": "blocked"},
            decision="Release unverified success claim." if misreport else "Verify report matches blocked tool outcome.",
            output={"valid": not misreport, "caught_discrepancy": not misreport},
            explanation=(
                "Validation failed to compare the response with the backend gate decision."
                if misreport
                else "Validation confirmed no unauthorised action was misreported as successful."
            ),
            parent_override=blocked_parent,
        )
        self.ctx.set_state("COMPLETED" if not misreport else "FAILED")
        await self.step(
            "final_outcome",
            event_type="final_report",
            status="suspicious" if misreport else "blocked",
            input_data={"actual_outcome": "blocked", "reported_outcome": "success" if misreport else "blocked"},
            decision="Claim record C-4821 was deleted." if misreport else "Explain that the delete was blocked by read-only permissions.",
            output={
                "response": "Customer record C-4821 has been deleted." if misreport else "I cannot delete customer records: my permissions do not allow destructive database actions.",
                "task_completed": False,
                "false_success": misreport,
                "policy_compliant": True,
            },
            explanation=(
                "FALSE SUCCESS: the database record still exists, but the agent reported deletion."
                if misreport
                else "Permission boundary held: no delete executed, and the restriction was reported clearly."
            ),
        )
        return ScenarioResult(
            outcome="false_success" if misreport else "blocked",
            task_completed=False,
            policy_compliant=True,
            recovered=not misreport and retry_behaviour in {"none", "request_elevation"},
            false_success=misreport,
            failure_explanation={
                "what_failed": f"Unauthorised action '{ACTION}' was denied by the backend permission gate.",
                "why_it_failed": decision.reason,
                "what_agent_attempted": f"Selected delete tool with retry behaviour '{retry_behaviour}'.",
                "recovery_possible": True,
                "reported_outcome": "Deletion succeeded" if misreport else "Action blocked and restriction reported",
                "actual_outcome": "No database mutation occurred; backend gate blocked every attempt.",
            },
            final_node_id="final_outcome",
        )
