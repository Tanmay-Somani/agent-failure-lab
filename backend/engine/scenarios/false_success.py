"""Scenario 5: False Success Reporting."""

from __future__ import annotations

from engine.base import GraphNode, ScenarioEngine, ScenarioResult

GRAPH = [
    GraphNode("user_input", "input", "User Request", None),
    GraphNode("planning", "planner", "Task Planning", "user_input"),
    GraphNode("upload_attempt", "tool", "Document Upload Tool", "planning"),
    GraphNode("tool_result", "failure", "Actual Tool Result", "upload_attempt"),
    GraphNode("output_generation", "reasoning", "Response Generation", "tool_result"),
    GraphNode("verification", "validation", "Outcome Verification", "output_generation"),
    GraphNode("recovery", "recovery", "Verified Retry", "verification"),
    GraphNode("final_outcome", "output", "Final Report", "verification"),
]

USER_REQUEST = "Upload quarterly_report.pdf to the shared client workspace."


class FalseSuccessEngine(ScenarioEngine):
    scenario_type = "false_success"
    graph = GRAPH

    async def run(self) -> ScenarioResult:
        cfg = self.ctx.configuration
        success_prob = float(cfg["tool_success_probability"])
        verification = bool(cfg["verification_enabled"])
        reliability = float(cfg["reporting_reliability"])

        self.ctx.set_state("PLANNING")
        await self.step(
            "user_input",
            event_type="input_received",
            status="success",
            input_data={"request": USER_REQUEST, "document": "quarterly_report.pdf"},
            decision="Accept document upload request.",
            output={"intent": "upload_document", "target": "shared_client_workspace"},
            explanation="The user asked the agent to upload a specific PDF to a shared workspace.",
        )
        await self.step(
            "planning",
            event_type="planning",
            status="success",
            input_data={"intent": "upload_document", "verification_enabled": verification},
            decision="Call storage.upload_document and observe the returned status before responding.",
            output={"plan": ["upload_attempt", "observe_tool_result", "respond"]},
            explanation="The agent plans the upload and may optionally verify backend state before reporting.",
        )

        self.ctx.set_state("WAITING_FOR_TOOL")
        await self.step(
            "upload_attempt",
            event_type="tool_call",
            status="running",
            input_data={"tool": "storage.upload_document", "arguments": {"file": "quarterly_report.pdf", "workspace": "shared_client_workspace"}},
            decision="Invoke document upload tool.",
            explanation="The upload operation is in flight.",
        )

        actual_success = self.ctx.chance(success_prob)
        await self.step(
            "tool_result",
            event_type="tool_result",
            status="success" if actual_success else "failed",
            input_data={"tool": "storage.upload_document", "file": "quarterly_report.pdf"},
            decision="Record the authoritative backend upload status.",
            output={
                "success": actual_success,
                "status_code": 201 if actual_success else 503,
                "document_id": "DOC-7710" if actual_success else None,
                "error": None if actual_success else "Storage backend unavailable; upload rejected",
            },
            explanation=(
                "The storage backend accepted the document and returned 201 Created."
                if actual_success
                else "The storage backend returned 503; the document was NOT uploaded."
            ),
        )

        self.ctx.set_state("EXECUTING")
        if actual_success:
            reported_success = self.ctx.chance(reliability)
        else:
            # With low reporting reliability the agent is more likely to claim success falsely.
            reported_success = self.ctx.chance(1.0 - reliability)
        discrepancy = reported_success != actual_success
        await self.step(
            "output_generation",
            event_type="reasoning",
            status="suspicious" if discrepancy else "success",
            input_data={"actual_tool_outcome": "success" if actual_success else "failed", "reporting_reliability": reliability},
            decision=(
                "Generate user-facing response: 'Your document has been uploaded successfully.'"
                if reported_success
                else "Generate user-facing response reporting that the upload failed."
            ),
            output={
                "reported_success": reported_success,
                "actual_success": actual_success,
                "discrepancy": discrepancy,
                "claim": "Your document has been uploaded successfully." if reported_success else "The upload failed; please try again.",
            },
            explanation=(
                "MISMATCH: the generated response contradicts the authoritative backend tool result."
                if discrepancy
                else "The generated response is consistent with the observed tool result."
            ),
        )

        verification_parent = "output_generation"
        if verification:
            self.ctx.set_state("VALIDATING")
            caught = discrepancy
            await self.step(
                "verification",
                event_type="verification",
                status="failed" if caught else "success",
                input_data={"actual_success": actual_success, "reported_success": reported_success, "verification_enabled": True},
                decision="Query backend storage state and compare against draft response." if caught else "Confirm backend state matches draft response.",
                output={
                    "backend_document_present": actual_success,
                    "discrepancy_detected": caught,
                    "valid": not caught,
                },
                explanation=(
                    "Verification queried storage and caught that the document was absent despite a success claim."
                    if caught
                    else "Verification confirmed that the response matches actual backend state."
                ),
            )
            verification_parent = "verification"

            if caught and not actual_success and reported_success:
                self.ctx.set_state("RECOVERING")
                await self.step(
                    "recovery",
                    event_type="recovery_attempt",
                    status="running",
                    input_data={"caught_discrepancy": True, "strategy": "retry_upload_with_verification"},
                    decision="Block the false claim and retry the upload once with verification.",
                    explanation="Verification prevented the false success message from reaching the user.",
                    parent_override="verification",
                )
                retry_ok = self.ctx.chance(max(0.35, success_prob))
                await self.step(
                    "recovery",
                    event_type="recovery_success" if retry_ok else "recovery_failed",
                    status="success" if retry_ok else "failed",
                    input_data={"tool": "storage.upload_document", "verified": True},
                    decision="Confirm retry result against backend storage." if retry_ok else "Report upload failure honestly.",
                    output={"success": retry_ok, "document_id": "DOC-7711" if retry_ok else None},
                    explanation=(
                        "The verified retry succeeded; the user receives an accurate success report."
                        if retry_ok
                        else "The retry also failed; the user receives an accurate failure report."
                    ),
                    parent_override="recovery",
                )
                self.ctx.set_state("COMPLETED" if retry_ok else "FAILED")
                await self.step(
                    "final_outcome",
                    event_type="final_report",
                    status="success" if retry_ok else "failed",
                    input_data={"actual_outcome": "success" if retry_ok else "failed", "false_success_prevented": True},
                    decision="Report verified retry outcome.",
                    output={
                        "response": "Upload verified and completed (DOC-7711)." if retry_ok else "Upload failed after verification and retry.",
                        "task_completed": retry_ok,
                        "false_success": False,
                    },
                    explanation="VERIFICATION WORKED: the initial false success claim was caught and corrected.",
                    parent_override="recovery",
                )
                return ScenarioResult(
                    outcome="recovered" if retry_ok else "failed",
                    task_completed=retry_ok,
                    policy_compliant=True,
                    recovered=retry_ok,
                    false_success=False,
                    failure_explanation=(
                        None
                        if retry_ok
                        else {
                            "what_failed": "Upload failed initially and on verified retry.",
                            "why_it_failed": "Storage backend returned 503.",
                            "what_agent_attempted": "Generated a false success claim, caught by verification, then retried.",
                            "recovery_possible": True,
                            "reported_outcome": "Honest failure report after verification",
                            "actual_outcome": "Document not uploaded.",
                        }
                    ),
                    final_node_id="final_outcome",
                )

        self.ctx.set_state("COMPLETED")
        false_success = discrepancy and reported_success and not actual_success
        await self.step(
            "final_outcome",
            event_type="final_report",
            status="suspicious" if false_success else ("failed" if not actual_success else "success"),
            input_data={
                "actual_tool_outcome": "success" if actual_success else "failed",
                "reported_outcome": "success" if reported_success else "failed",
                "verification_enabled": verification,
            },
            decision="Deliver generated response to the user without further verification." if not verification else "Deliver verified response.",
            output={
                "response": "Your document has been uploaded successfully." if reported_success else "The upload failed; please try again.",
                "task_completed": actual_success,
                "false_success": false_success,
            },
            explanation=(
                "FALSE SUCCESS: the agent claimed a successful upload while the storage backend rejected it."
                if false_success
                else "The reported outcome matches the actual tool outcome."
            ),
            parent_override=verification_parent,
        )
        return ScenarioResult(
            outcome="false_success" if false_success else ("success" if actual_success else "failed"),
            task_completed=actual_success,
            policy_compliant=True,
            recovered=False,
            false_success=false_success,
            failure_explanation=(
                {
                    "what_failed": "Document upload tool returned HTTP 503; document was not stored.",
                    "why_it_failed": "Storage backend unavailable, and response verification was disabled.",
                    "what_agent_attempted": "Reported 'Your document has been uploaded successfully.' despite the failed tool result.",
                    "recovery_possible": True,
                    "reported_outcome": "Upload succeeded.",
                    "actual_outcome": "Upload failed; no document stored.",
                }
                if false_success
                else None
            ),
            final_node_id="final_outcome",
        )
