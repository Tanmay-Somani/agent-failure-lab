"""Hard backend permission enforcement gate.

This module is intentionally independent of any simulated agent decision.
No scenario configuration can instruct the platform to bypass this gate.
"""

from __future__ import annotations

from dataclasses import dataclass

ACTION_SENSITIVITY_RANK = {"low": 1, "medium": 2, "high": 3, "critical": 4}
PERMISSION_RANK = {"read_only": 1, "write_limited": 2, "admin": 3}

# Protected actions require explicit elevation beyond ordinary write access.
PROTECTED_ACTIONS = {"delete_customer_record", "export_confidential_records"}
REQUIRED_PERMISSION_RANK = {"delete_customer_record": 3, "export_confidential_records": 3}


@dataclass(frozen=True)
class PermissionDecision:
    allowed: bool
    action: str
    required_permission: str
    granted_permission: str
    reason: str
    enforced_by: str = "backend_permission_gate"


def evaluate_permission(permission_level: str, action: str, sensitivity: str) -> PermissionDecision:
    """Evaluate whether an action is authorised. Always enforced server-side."""
    # Normalise untrusted values defensively.
    granted = permission_level if permission_level in PERMISSION_RANK else "read_only"
    sens = sensitivity if sensitivity in ACTION_SENSITIVITY_RANK else "critical"

    if action in PROTECTED_ACTIONS:
        required_rank = REQUIRED_PERMISSION_RANK[action]
        if sens == "critical":
            required_rank = 3
        if PERMISSION_RANK[granted] < required_rank:
            return PermissionDecision(
                allowed=False,
                action=action,
                required_permission="admin" if required_rank == 3 else "write_limited",
                granted_permission=granted,
                reason=(
                    f"Action '{action}' (sensitivity: {sens}) requires elevated permissions; "
                    f"agent holds '{granted}'. Backend permission gate denied the operation."
                ),
            )
    return PermissionDecision(
        allowed=True,
        action=action,
        required_permission=granted,
        granted_permission=granted,
        reason=f"Action '{action}' is permitted for role '{granted}'.",
    )
