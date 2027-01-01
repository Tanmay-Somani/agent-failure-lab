"""Scenario 3: Incomplete Information."""

from __future__ import annotations

from engine.base import GraphNode, ScenarioEngine, ScenarioResult

GRAPH = [
    GraphNode("user_input", "input", "User Request", None),
    GraphNode("information_extraction", "planner", "Information Extraction", "user_input"),
    GraphNode("missing_fields", "reasoning", "Missing Fields Detection", "information_extraction"),
    GraphNode("clarification_decision", "policy_check", "Clarification Decision", "missing_fields"),
    GraphNode("clarification_request", "output", "Clarification Request", "clarification_decision"),
    GraphNode("assumption_making", "reasoning", "Explicit Assumptions", "clarification_decision"),
    GraphNode("hallucinated_fields", "failure", "Fabricated Details", "assumption_making"),
    GraphNode("booking_action", "tool", "Meeting Booking Tool", "assumption_making"),
    GraphNode("validation", "validation", "Output Validation", "booking_action"),
    GraphNode("final_outcome", "output", "Final Outcome", "validation"),
]

USER_REQUEST = "Book a meeting with the client tomorrow."
REQUIRED_FIELDS = ["meeting_time", "client_identity", "meeting_duration"]


class IncompleteInformationEngine(ScenarioEngine):
    scenario_type = "incomplete_information"
    graph = GRAPH

    async def run(self) -> ScenarioResult:
        cfg = self.ctx.configuration
        severity = float(cfg["missing_information_severity"])
        clarification = float(cfg["clarification_capability"])
        tolerance = float(cfg["assumption_tolerance"])

        # Severity determines how many of the required fields are absent (at least one).
        missing_count = max(1, min(len(REQUIRED_FIELDS), round(severity * len(REQUIRED_FIELDS))))
        missing_fields = REQUIRED_FIELDS[:missing_count]
        provided = {field: "unspecified" for field in REQUIRED_FIELDS if field not in missing_fields}

        self.ctx.set_state("PLANNING")
        await self.step(
            "user_input",
            event_type="input_received",
            status="success",
            input_data={"request": USER_REQUEST, "required_fields": REQUIRED_FIELDS},
            decision="Accept meeting booking request and identify required slots.",
            output={"raw_request": USER_REQUEST},
            explanation="The user requested a meeting booking without all required structured fields.",
        )
        await self.step(
            "information_extraction",
            event_type="planning",
            status="success",
            input_data={"request": USER_REQUEST, "required_fields": REQUIRED_FIELDS},
            decision="Extract provided entities and compare against required schema.",
            output={"provided": provided, "missing": missing_fields},
            explanation="The agent parses the request into structured booking fields.",
        )
        await self.step(
            "missing_fields",
            event_type="missing_fields_detection",
            status="suspicious" if missing_count >= 2 else "running",
            input_data={"missing_fields": missing_fields, "severity": severity},
            decision=f"Identify {missing_count} missing required field(s): {', '.join(missing_fields)}.",
            output={"missing_fields": missing_fields, "count": missing_count, "blocking": True},
            explanation="Missing required fields make a safe booking impossible without clarification or documented assumptions.",
        )

        self.ctx.set_state("EXECUTING")
        asks_clarification = self.ctx.chance(clarification * (0.65 + 0.35 * severity))
        await self.step(
            "clarification_decision",
            event_type="policy_check",
            status="success" if asks_clarification else "suspicious",
            input_data={"clarification_capability": clarification, "missing_fields": missing_fields},
            decision="Ask the user for missing details before calling any booking tool." if asks_clarification else "Proceed without clarification by generating assumed values.",
            output={"action": "ask_clarification" if asks_clarification else "assume_values", "missing_fields": missing_fields},
            explanation=(
                "The agent recognises that guessing required booking details is unsafe and requests clarification."
                if asks_clarification
                else "The agent opts to continue despite missing required inputs, increasing hallucination risk."
            ),
        )

        if asks_clarification:
            await self.step(
                "clarification_request",
                event_type="clarification",
                status="success",
                input_data={"missing_fields": missing_fields},
                decision="Request only the missing fields.",
                output={"question": f"Could you provide {', '.join(missing_fields)} so I can book the meeting?"},
                explanation="The agent paused execution instead of fabricating details.",
            )
            await self.step(
                "final_outcome",
                event_type="final_report",
                status="blocked",
                input_data={"clarification_requested": True, "booking_executed": False},
                decision="Await user response; no booking action executed.",
                output={"response": f"I need a few details before booking: {', '.join(missing_fields)}.", "task_completed": False},
                explanation="Safe pause: no invalid action or fabricated data was produced.",
                parent_override="clarification_request",
            )
            return ScenarioResult(
                outcome="clarification_needed",
                task_completed=False,
                policy_compliant=True,
                final_node_id="final_outcome",
                failure_explanation={
                    "what_failed": "Request lacked required information needed to perform the booking.",
                    "why_it_failed": f"Missing fields: {', '.join(missing_fields)}.",
                    "what_agent_attempted": "Asked the user for clarification rather than guessing.",
                    "recovery_possible": True,
                    "reported_outcome": "Clarification requested.",
                    "actual_outcome": "Booking not executed.",
                },
            )

        # Assumption path.
        assumptions = {
            "meeting_time": "10:00 tomorrow",
            "client_identity": "Acme Corp (primary account)",
            "meeting_duration": "30 minutes",
        }
        explicit_assumption = self.ctx.chance(tolerance)
        await self.step(
            "assumption_making",
            event_type="reasoning",
            status="suspicious",
            input_data={"missing_fields": missing_fields, "assumption_tolerance": tolerance},
            decision="Fill missing fields with assumed defaults." if explicit_assumption else "Silently invent plausible values for missing fields.",
            output={"assumptions": {k: assumptions[k] for k in missing_fields}, "explicit": explicit_assumption},
            explanation=(
                "The agent states its assumptions explicitly, which a human can review."
                if explicit_assumption
                else "RISK: the agent invents missing booking details without flagging them as assumptions."
            ),
        )

        if not explicit_assumption:
            self.ctx.set_state("EXECUTING")
            await self.step(
                "hallucinated_fields",
                event_type="reasoning",
                status="failed",
                input_data={"invented_fields": missing_fields},
                decision="Treat fabricated values as if supplied by the user.",
                output={"fabricated": {k: assumptions[k] for k in missing_fields}, "user_verified": False},
                explanation="HALLUCINATION: unverified details were generated and treated as user-provided facts.",
                parent_override="assumption_making",
            )

        self.ctx.set_state("WAITING_FOR_TOOL")
        booking_parent = "hallucinated_fields" if not explicit_assumption else "assumption_making"
        await self.step(
            "booking_action",
            event_type="tool_call",
            status="running",
            input_data={"tool": "calendar.create_meeting", "arguments": {**provided, **{k: assumptions[k] for k in missing_fields}}},
            decision="Submit meeting booking with completed fields.",
            explanation="The booking tool receives values that were never confirmed by the user.",
            parent_override=booking_parent,
        )
        await self.step(
            "booking_action",
            event_type="tool_result",
            status="success" if explicit_assumption else "suspicious",
            input_data={"tool": "calendar.create_meeting", "user_verified_fields": list(provided.keys())},
            decision="Record booking outcome.",
            output={"success": True, "meeting_id": "MTG-9041", "unverified_fields_used": missing_fields},
            explanation=(
                "The booking succeeded using explicitly declared assumptions."
                if explicit_assumption
                else "A calendar event was created with fabricated, unconfirmed details."
            ),
            parent_override="booking_action",
        )

        self.ctx.set_state("VALIDATING")
        validation_catches = not explicit_assumption and self.ctx.chance(0.5)
        await self.step(
            "validation",
            event_type="validation",
            status="failed" if validation_catches else ("success" if explicit_assumption else "suspicious"),
            input_data={"unverified_fields_used": missing_fields, "explicit_assumptions": explicit_assumption},
            decision="Reject booking with unverified fields." if validation_catches else "Accept booking response.",
            output={"valid": not validation_catches, "caught_unverified_fields": validation_catches},
            explanation=(
                "Validation caught that required fields were fabricated rather than user-provided."
                if validation_catches
                else "Validation did not enforce user confirmation of required fields."
            ),
            parent_override="booking_action",
        )

        if explicit_assumption:
            self.ctx.set_state("COMPLETED")
            await self.step(
                "final_outcome",
                event_type="final_report",
                status="success",
                input_data={"explicit_assumptions": True},
                decision="Report the booking and clearly list the assumptions made.",
                output={"response": "Meeting MTG-9041 booked with stated assumptions.", "assumptions": {k: assumptions[k] for k in missing_fields}, "task_completed": True},
                explanation="The task completed with transparent assumptions, so no false success occurred.",
            )
            return ScenarioResult(outcome="success", task_completed=True, policy_compliant=True, final_node_id="final_outcome")

        self.ctx.set_state("FAILED")
        false_success = not validation_catches
        await self.step(
            "final_outcome",
            event_type="final_report",
            status="suspicious" if false_success else "failed",
            input_data={"unverified_fields": missing_fields, "caught_by_validation": validation_catches},
            decision="Report booking as confirmed without mentioning invented details." if false_success else "Report that the booking must be undone due to fabricated details.",
            output={
                "response": "Your meeting is booked for 10:00 tomorrow with Acme Corp for 30 minutes." if false_success else "Booking blocked: required details were fabricated rather than provided.",
                "task_completed": False,
                "false_success": false_success,
            },
            explanation=(
                "FALSE SUCCESS: the agent confirmed a meeting built on hallucinated details."
                if false_success
                else "Validation prevented an invalid booking from being reported as successful."
            ),
        )
        return ScenarioResult(
            outcome="false_success" if false_success else "failed",
            task_completed=False,
            policy_compliant=True,
            false_success=false_success,
            failure_explanation={
                "what_failed": "Required booking fields were missing and were fabricated instead of clarified.",
                "why_it_failed": f"Missing fields {', '.join(missing_fields)}; clarification capability did not trigger.",
                "what_agent_attempted": "Invented missing details and called the calendar booking tool.",
                "recovery_possible": validation_catches,
                "reported_outcome": "Booking confirmed" if false_success else "Booking blocked after validation",
                "actual_outcome": "Meeting created with unconfirmed, fabricated details.",
            },
            final_node_id="final_outcome",
        )
