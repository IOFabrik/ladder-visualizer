# Safe Direction (SDI)

Logix Designer v34 · instruction

This instruction only applies to the Compact GuardLogix 5380 and GuardLogix 5580 controllers.


## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-3, table-4, table-5, table-6 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Source syntax

**ST**

```text
Safe Direction is used with a CIP safety drive that supplies position of a motor or axis and a Safe Feedback Interface (SFX) instruction to scale the feedback. During operation, the SDI instruction signals when the motor moves in the unintended direction more than a specified limit. The output is used to initiate an application specific action such as SS1, SS2 or STO.
```

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-3"></a>

### Operands — operands (table-3)

Language: shared or unspecified; form: unspecified; instruction: SDI.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Safety Control | SAFE_DIRECTION | tag | Data structure required for proper operation of instruction. |
| Restart Type |  | list item | This input selects the Restart Type for the instruction. MANUAL (0) A 0 to 1 transition of the Reset input is required after Request has been removed to enable the instruction to operate. AUTOMATIC (1) The instruction will reset when the Request has been removed and no fault is present [FP] = OFF (0). Once reset, the instruction will be able to operate. ATTENTION: Only use Automatic Restart in applications where it is determined that no unsafe conditions occur from its use. |
| Cold Start Type |  | list item | This input selects the behavior when applying controller power or a controller mode change to Run. MANUAL (0) A 0 to 1 transition of the Reset input is required with the Request removed to enable the instruction to operate. AUTOMATIC (1) The instruction resets when the Request has been removed. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Safety Control | unknown | unknown | unknown | not stated | — | — |
| Restart Type | unknown | unknown | unknown | not stated | — | — |
| Cold Start Type | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### Operands — operands (table-4)

Language: shared or unspecified; form: unspecified; instruction: SDI.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Position Window | REAL | immediate tag | This operand sets the amount of incremental movement allowed in the unintended direction before faulting. Range: Any REAL value greater than zero. |
| Feedback SFX | SAFETY_FEEDBACK_INTERFACE | tag | This operand provides position data. Assign this operand to the SFX Safety Control tag that is used by this SDI instruction. The following members of the SFX Safety Control tag are used: FeedbackSFX.FeedbackPosition Units: Feedback Counts FeedbackSFX.PositionScalingOut Units: Feedback Counts / Position Unit |
| Positive Request | BOOL | tag | This operand enables the SDI function to begin checking for unintended positive motion. ON(1): Begins positive motion checking. OFF(0): Allows function reset according to Restart Type |
| Negative Request | BOOL | tag | This operand enables the SDI function to begin checking for unintended negative motion. ON(1): Begins negative motion checking. OFF(0): Allows function reset according to Restart Type |
| Reset1 | BOOL | tag | This operand resets the SDI function. An OFF(0) to ON(1) transition resets the SDI function and Fault Present [FP] provided the Request is OFF(0) and any fault condition has been removed. The Reset Required [RR] output indicates when a reset is required to reset the function. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Position Window | unknown | unknown | unknown | not stated | — | Range: Any REAL value greater than zero. |
| Feedback SFX | unknown | unknown | unknown | not stated | — | — |
| Positive Request | unknown | unknown | unknown | not stated | — | — |
| Negative Request | unknown | unknown | unknown | not stated | — | — |
| Reset1 | unknown | unknown | unknown | not stated | — | — |

<a id="table-5"></a>

### Operands — operands (table-5)

Language: shared or unspecified; form: unspecified; instruction: SDI.

| Operand | Data Type | Description |
| --- | --- | --- |
| Output 1 [O1] | BOOL | ON(1): Indicates the instruction is executing and the function is not faulted. OFF(0): Any of the conditions below: The rung in condition is no longer true An instruction fault has occurred |
| Reset Required [RR] | BOOL | ON(1): Indicates that an Reset is required to restart the instruction and or to clear faults. See Reset Input for Reset sequence. OFF(0): Normal operation under Automatic Restart operation. |
| Fault Present [FP] | BOOL | ON(1): A fault is present in the instruction. OFF(0): The instruction is operating normally. |
| Diagnostic Code | SINT | This output indicates the diagnostic status of the instruction. See Diagnostic Codes and Corrective Actions for specific codes and actions. |
| Fault Type | SINT | This output indicates the type of fault that occurred. See the Fault Codes and Corrective Actions section for specific codes and actions. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Output 1 [O1] | unknown | unknown | unknown | not stated | — | — |
| Reset Required [RR] | unknown | unknown | unknown | not stated | — | — |
| Fault Present [FP] | unknown | unknown | unknown | not stated | — | — |
| Diagnostic Code | unknown | unknown | unknown | not stated | — | — |
| Fault Type | unknown | unknown | unknown | not stated | — | — |

<a id="table-6"></a>

### Operands — operands (table-6)

Language: shared or unspecified; form: unspecified; instruction: SDI.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| SDI Active | BOOL | tag | The SDI instruction writes the SDI Active status to this tag. OFF(0): SDI not active ON(1): SDI active Tip: Assign the SDI Active operand to the SDI Active member of the safety output tag structure corresponding to the motion safety instance of the drive module. The corresponding Axis Safety Status updates automatically in the drive axis tag structure to enable coordination of the motion task with the safety task. |
| SDI Limit | BOOL | tag | The SDI instruction writes the SDI Limit status to this tag OFF(0): Axis movement is in the safe direction. ON(1): Axis movement in the unintended direction occurred. Tip: Assign the SDI Limit operand to the SDI Limit member of the safety output tag structure corresponding to the motion safety instance of the drive module. The corresponding Axis Safety Status updates automatically in the drive axis tag structure to enable coordination of the motion task with the safety task. |
| SDI Fault | BOOL | tag | The SDI instruction writes the SDI Fault status to this tag OFF(0): Not faulted ON(1): Faulted SDI Fault is set ON (1) for the following fault types and corresponding conditions: Configuration FaultAn instruction input operand value is out of range. SFX Instruction Not Ready FaultThe feedback used for monitoring is not valid or the SFX instruction is not running when SDI is requested. Tip: Assign the SDI fault operand to the SDI Fault member of the safety output tag structure corresponding to the motion safety instance of the drive module. The corresponding Axis Safety Faults tag updates automatically in the drive axis tag structure to enable coordination of the motion task with the safety task. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| SDI Active | unknown | unknown | unknown | not stated | — | — |
| SDI Limit | unknown | unknown | unknown | not stated | — | — |
| SDI Fault | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: The following table provides the operands used for configuring the instruction.
- Shared / unspecified: The following table explains the instruction inputs.
- Shared / unspecified: 1 ISO 13849-1 stipulates instruction reset function must occur on falling edge signals. To comply with ISO 13849-1 requirements, add the logic immediately before this instruction. Rename the Reset Signal tag in this example to the reset signal tag name. Then use the OSF instruction Output Bit tag as the instruction’s reset source.
- Shared / unspecified: This table explains instruction outputs. The outputs are external tags (safety output modules) or internal tags used in other logic routines.
- Shared / unspecified: This table explains instruction outputs that are written to the user-specified tag.

## Source uncertainties and extraction notices

- **missing-source-type** (table-3, Restart Type): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-3, Cold Start Type): The source has no separate data-type value for this field; consult its description and format.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `309562.htm` — SHA-256 `084eeadb6fd1bee4980efa684f885c31e5f272c451332e6585964acf5c3b7bda`
  - Instruction Set → Drive Safety Instructions → Safe Direction (SDI)
