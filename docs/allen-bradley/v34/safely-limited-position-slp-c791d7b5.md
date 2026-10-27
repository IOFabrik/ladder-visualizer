# Safely-Limited Position (SLP)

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
Safely-Limited Position is used with a CIP safety drive that supplies speed of a motor or axis and a Safe Feedback Interface (SFX) instruction to scale the feedback. During operation, the SLP instruction sets the limit output when the motor position moves outside of the specified limits. During operation of the SLP function the limits may be adjusted. The output is used to initiate an application specific action such as STO, SS1, SS2 or STO.
```

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-3"></a>

### Operands — operands (table-3)

Language: shared or unspecified; form: unspecified; instruction: SLP.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Safety Control | SAFELY_LIMITED_POSITION | tag | Data structure required for proper operation of instruction. |
| Restart Type |  | list item | This input selects the Restart Type for the instruction. MANUAL (0) A 0 to 1 transition of the Reset input is required after Request has been removed to enable the instruction to operate. AUTOMATIC (1) The instruction will reset when the Request has been removed and no fault is present [FP] = OFF(0). Once reset, the instruction will be able to operate. ATTENTION: Only use Automatic Restart in applications where it is determined that no unsafe conditions occur from its use. |
| Cold Start Type |  | list item | Selects the Behavior when applying controller power or a controller mode change to Run. MANUAL (0) A 0 to 1 transition of the Reset input is required with the Request removed to enable the instruction to operate. AUTOMATIC (1) The instruction resets when the Request has been removed. |
| Check Delay | INT | immediate tag | This operand defines the delay time between the SLP function request and the start of position monitoring. Range: 0 to 32767 Units: mSec |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Safety Control | unknown | unknown | unknown | not stated | — | — |
| Restart Type | unknown | unknown | unknown | not stated | — | — |
| Cold Start Type | unknown | unknown | unknown | not stated | — | — |
| Check Delay | unknown | unknown | unknown | not stated | — | Range: 0 to 32767 Units: mSec |

<a id="table-4"></a>

### Operands — operands (table-4)

Language: shared or unspecified; form: unspecified; instruction: SLP.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Positive Travel Limit | REAL | immediate tag | This operand sets the maximum position allowed before the SLP Limit Output is set. &lt;&lt;&lt;A change in this value takes effect immediately when the function is operating.&gt;&gt;&gt; For linear motion (SFX Unwind = 0) Range: REAL For rotary motion application (SFX Unwind 0) Range: Negative Travel Limit to (Unwind/Position Scaling) Units: Position Units |
| Negative Travel Limit | REAL | immediate tag | This operand sets the maximum position allowed before the SLP Limit Output is set. &lt;&lt;&lt;A change in this value takes effect immediately when the function is operating.&gt;&gt;&gt; For linear motion (SFX Unwind = 0) Range: REAL For rotary motion application (SFX Unwind 0) Range: 0 to Positive Travel Limit Units: Position Units |
| Feedback SFX | SAFETY_FEEDBACK_INTERFACE | tag | This operand provides position data. Assign this operand is to the Safety Control tag of the SFX instruction that is used with this SLP instruction. The following members of the SFX Safety Control tag are used: FeedbackSFX.ActualPosition Units: Feedback Counts FeedbackSFX.PositionScalingOut Units: Feedback Counts / Position Unit FeedbackSFX.UnwindOut Units: Counts / Cycle FeedbackSFX.ActualCycles Units: Cycles |
| Request | BOOL | tag | This operand enables the SLP function to operate. ON(1): allows SLP function to begin monitoring. OFF(0): allows function reset according to Restart Type |
| Reset1 | BOOL | tag | This operand resets the SLP function. An OFF(0) to ON(1) transition resets the SLP function and Fault Present (FP) provided the Request is OFF(0) and any fault condition has been removed. The Request Required (RR) output indicates when a reset is required to reset the instruction. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Positive Travel Limit | unknown | unknown | unknown | not stated | — | Range: REAL For rotary motion application (SFX Unwind 0) Range: Negative Travel Limit to (Unwind/Position Scaling) Units: Position Units |
| Negative Travel Limit | unknown | unknown | unknown | not stated | — | Range: REAL For rotary motion application (SFX Unwind 0) Range: 0 to Positive Travel Limit Units: Position Units |
| Feedback SFX | unknown | unknown | unknown | not stated | — | — |
| Request | unknown | unknown | unknown | not stated | — | — |
| Reset1 | unknown | unknown | unknown | not stated | — | — |

<a id="table-5"></a>

### Operands — operands (table-5)

Language: shared or unspecified; form: unspecified; instruction: SLP.

| Operand | Data Type | Description |
| --- | --- | --- |
| Output 1 [O1] | BOOL | ON(1): Indicates the instruction is executing and the function is not faulted. OFF(0): Any of the following conditions below: The rung in condition is no longer true An instruction fault has occurred |
| Reset Required [RR] | BOOL | ON(1): Indicates that a Reset is required to restart the SLP function instruction and or to clear faults. See Reset Input for Reset sequence. OFF(0): Normal operation under Automatic Restart operation. |
| Fault Present [FP] | BOOL | ON(1): A fault is present in the instruction. OFF(0): The instruction is operating normally. |
| Diagnostic Code | SINT | This output indicates the diagnostic status of the instruction. See Diagnostic Codes and Corrective Actions for specific codes and actions. |
| Fault Type | SINT | This output indicates the type of fault that occurred. See the Fault Codes and Corrective Actions section for specific codes and actions. |
| Check Delay Active | BOOL | ON(1): Indicates that Check Delay timer is active. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Output 1 [O1] | unknown | unknown | unknown | not stated | — | — |
| Reset Required [RR] | unknown | unknown | unknown | not stated | — | — |
| Fault Present [FP] | unknown | unknown | unknown | not stated | — | — |
| Diagnostic Code | unknown | unknown | unknown | not stated | — | — |
| Fault Type | unknown | unknown | unknown | not stated | — | — |
| Check Delay Active | unknown | unknown | unknown | not stated | — | — |

<a id="table-6"></a>

### Operands — operands (table-6)

Language: shared or unspecified; form: unspecified; instruction: SLP.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| SLP Active | BOOL | tag | The SLP instruction writes the SLP Active status to this tag. OFF(0): SLP not active ON(1): SLP active Tip: Assign the SLP Active operand to the SLP Active member of the safety output tag structure corresponding to the motion safety instance of the drive module. The corresponding Axis Safety Status updates automatically in the drive axis tag structure to enable coordination of the motion task with the safety task. |
| SLP Limit | BOOL | tag | The SLP instruction writes the SLP Limit status to this tag. OFF(0): Position has not reached the limit ON(1): The position limit was reached or exceeded Tip: Assign the SLP Limit operand to the SLP Limit member of the safety output tag structure corresponding to the motion safety instance of the drive module. The corresponding Axis Safety Status updates automatically in the drive axis tag structure to enable coordination of the motion task with the safety task. |
| SLP Fault | BOOL | tag | The SLP instruction writes the SLP Fault status to this tag. OFF(0): Not faulted ON(1): Faulted SLP Fault bit to be set to ON (1) state for the following fault type and corresponding condition: Configuration FaultAn instruction input operand value is out of range. Axis Not Homed Fault SLP requires that a home position be defined in the SFX instruction. SFX Instruction Not Ready Fault The feedback used for monitoring is not valid or the SFX instruction is not running when SLP is requested. Tip: Assign the SLP Fault operand to the SLP Fault member of the safety output tag structure corresponding to the motion safety instance of the drive module. The corresponding Axis Safety Faults tag updates automatically in the drive axis tag structure to enable coordination of the motion task with the safety task. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| SLP Active | unknown | unknown | unknown | not stated | — | — |
| SLP Limit | unknown | unknown | unknown | not stated | — | — |
| SLP Fault | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: The following table provides operands used for configuring the instruction.
- Shared / unspecified: The following table explains the instruction inputs.
- Shared / unspecified: 1 ISO 13849-1 stipulates instruction reset function must occur on falling edge signals. To comply with ISO 13849-1 requirements, add the logic immediately before this instruction. Rename the ‘Reset Signal’ tag in this example to the reset signal tag name. Then use the OSF instruction Output Bit tag as the instruction’s reset source.
- Shared / unspecified: This table explains instruction outputs. The outputs are external tags (safety output modules) or internal tags used in other logic routines.
- Shared / unspecified: This table explains instruction outputs that are written to the user-specified tag.

## Source uncertainties and extraction notices

- **missing-source-type** (table-3, Restart Type): The source has no separate data-type value for this field; consult its description and format.
- **missing-source-type** (table-3, Cold Start Type): The source has no separate data-type value for this field; consult its description and format.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `309563.htm` — SHA-256 `ce7a7fc59467d962631385bd9cc30d6a39feb9f4180295dcf1737f7777a8a52b`
  - Instruction Set → Drive Safety Instructions → Safely-Limited Position (SLP)
