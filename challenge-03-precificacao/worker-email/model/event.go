package model

import "time"

type HighDiscountPayload struct {
	ProposalID          string  `json:"proposalId"`
	ApprovalID          string  `json:"approvalId"`
	ApproverLevel       string  `json:"approverLevel"`
	ApproverName        string  `json:"approverName"`
	DiscountApplied     float64 `json:"discountApplied"`
	AccumulatedDiscount float64 `json:"accumulatedDiscount"`
	PreviousAccumulated float64 `json:"previousAccumulated"`
	Threshold           float64 `json:"threshold"`
}

type HighDiscountEvent struct {
	Name       string              `json:"name"`
	OccurredAt time.Time           `json:"occurredAt"`
	Payload    HighDiscountPayload `json:"payload"`
	Attempt    int                 `json:"attempt,omitempty"`
}
