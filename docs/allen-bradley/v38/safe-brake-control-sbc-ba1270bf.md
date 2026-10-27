# Safe Brake Control (SBC)

Logix Designer v38 · instruction

This instruction only applies to the Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers.


## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1, table-2, table-3, table-4 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: SBC.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Safety Control | SAFE_BRAKE_CONTROL | tag | Data structure required for proper operation of instruction. |
| Restart Type |  | list item | This input selects the Restart Type for the instruction. MANUAL (0) A 0 to 1 transition of the Reset input is required after Request has been removed to enable the instruction to operate. AUTOMATIC (1) The instruction will reset when he Request has been removed and no fault is present [FP]= OFF(0). Once reset, the instruction will be able to operate. ATTENTION: Only use Automatic Restart in applications where it is determined that no unsafe conditions occur from its use. |
| Brake Feedback Check Delay | INT | immediate tag | Brake Feedback is continuously monitored during instruction execution. When the brake outputs change state the brake feedback 1 and 2 must change to the opposite state within the Brake Feedback Check Delay or the SBC instruction will fault. Range: 5 to 2000 Units: milliseconds Tip: When STO to SBC delay &lt;= 0, then Brake Feedback Check delay must be (STO to SBC delay)\|. |
| STO to SBC Delay | INT | immediate tag | Instruction operand that determines the delay between TOR (Torque Off Request) and SBC. For positive values the TOR output is asserted ON(1) followed by BO1 and BO2 outputs asserted OFF(0) after the delay. For negative values the order is reversed, BO1 and BO2 outputs are asserted OFF(0) followed by TOR ON(1) after the delay. Range: -32768 to 32767 Units: milliseconds ATTENTION: For applications where vertical loads are supported you must ensure that the STO to SBC Delay is a negative value and that the magnitude of the value is greater (longer) than the mechanical brake engage time. Tip: For negative values of STO to SBC Delay you must make the delay time longer than the Brake Feedback Check Delay to avoid an Invalid Configuration Fault. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Safety Control | unknown | unknown | unknown | not stated | — | — |
| Restart Type | unknown | unknown | unknown | not stated | — | — |
| Brake Feedback Check Delay | unknown | unknown | unknown | not stated | — | Range: 5 to 2000 Units: milliseconds Tip: When STO to SBC delay &lt;= 0, then Brake Feedback Check delay must be (STO to SBC delay)\|. |
| STO to SBC Delay | unknown | unknown | unknown | not stated | — | Range: -32768 to 32767 Units: milliseconds ATTENTION: For applications where vertical loads are supported you must ensure that the STO to SBC Delay is a negative value and that the magnitude of the value is greater (longer) than the mechanical brake engage time. |

<a id="table-2"></a>

### Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: SBC.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Brake Feedback 1 | BOOL | tag | When the brake outputs BO1 and BO2 transition from ON(1) to OFF(0) or vice versa and the SBC rung-condition-in is true, this input must transition to opposite state of Brake Output within the Brake Feedback Check Delay Time. Once the Brake Check Delay has expired this input must remain in the opposite state. If these conditions are not met the SBC instruction will fault. |
| Brake Feedback 2 | BOOL | tag | When the brake outputs BO1 and BO2 transition from ON(1) to OFF(0) or vice versa and the SBC rung-condition-in is true, this input must transition to the opposite state of Brake Output within the Brake Feedback Check Delay Time. Once the Brake Check Delay has expired this input must remain in the opposite state. If these conditions are not met the SBC instruction will fault. |
| Input Status | BOOL | tag | This operand monitors the status of the I/O providing inputs Brake Feedback 1 and Brake Feedback 2 signals to this instruction. This input must be ON(1) while the instruction is enabled. |
| Output Status | BOOL | tag | This operand monitors the status of the I/O providing physical outputs for (BO1) Brake Output 1 and (BO2) Brake Output 2 from this instruction. This input must be ON(1) while the instruction is enabled. |
| Brake Engage L | BOOL | tag | This operand engages the brake. ON(1): Inactive state. Allows the SBC function to reset according to the Restart Type. OFF(0): Engages the brake by setting BO1 and BO2 OFF(0) according to the STO to SBC Delay. When Brake Engage L Transitions from ON(1) to OFF(0) the STO to SBC delay timer is started. |
| Reset1 | BOOL | tag | This operand resets the SBC function. An OFF(0) to ON(1) transition resets the SBC function and Fault Present (FP) provided the Brake Engage L is ON(1) and fault conditions are not present. The Reset Required (RR) output indicates when a reset is required to reset the function. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Brake Feedback 1 | unknown | unknown | unknown | not stated | — | — |
| Brake Feedback 2 | unknown | unknown | unknown | not stated | — | — |
| Input Status | unknown | unknown | unknown | not stated | — | — |
| Output Status | unknown | unknown | unknown | not stated | — | — |
| Brake Engage L | unknown | unknown | unknown | not stated | — | — |
| Reset1 | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### Operands — operands (table-3)

Language: shared or unspecified; form: unspecified; instruction: SBC.

| Operand | Data Type | Description |
| --- | --- | --- |
| Brake Output 1 [BO1] | BOOL | An active low redundant brake control output. ON(1): Brake Output 1 Release Brake OFF(0): Brake Output 1 Engage Brake |
| Brake Output 2 [BO2] | BOOL | An active low redundant brake control output. ON(1): Brake Output 2 Release Brake OFF(0): Brake Output 2 Engage Brake |
| Torque Off Request [TOR] | BOOL | This output is used as an activation source for Safe Torque Off. ON(1): TOR request OFF(0): SBC function resets. |
| Reset Required [RR] | BOOL | ON(1): Perform a reset to restart the instruction and/or clear faults. OFF (0): Normal operation under Automatic Restart operation. |
| Fault Present [FP] | BOOL | ON(1): A fault is present in the instruction. OFF (0): The instruction is operating normally. |
| Fault Type | SINT | Indicates the type of fault. See the Fault Codes and Corrective Actions section for specific codes and actions. |
| Diagnostic Code | SINT | Indicates information about the cause of a fault. See the Diagnostic Codes and Corrective Actions section for specific codes and actions. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Brake Output 1 [BO1] | unknown | unknown | unknown | not stated | — | — |
| Brake Output 2 [BO2] | unknown | unknown | unknown | not stated | — | — |
| Torque Off Request [TOR] | unknown | unknown | unknown | not stated | — | — |
| Reset Required [RR] | unknown | unknown | unknown | not stated | — | — |
| Fault Present [FP] | unknown | unknown | unknown | not stated | — | — |
| Fault Type | unknown | unknown | unknown | not stated | — | — |
| Diagnostic Code | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### Operands — operands (table-4)

Language: shared or unspecified; form: unspecified; instruction: SBC.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| SBC Active | BOOL | tag | The SBC instruction writes the SBC Active status to this tag. OFF(0): SBC function is not active ON(1): SBC function is active Tip: Assign the SBC Active operand to the SBC Active member of the safety output tag structure corresponding to the motion safety instance of the drive module. The corresponding Axis Safety Status updates automatically in the drive axis tag structure to enable coordination of the motion task with the safety task. |
| Brake Engaged | BOOL | tag | The SBC instruction writes the brake status to this tag: OFF(0): Brake released ON(1): Brake engaged Tip: Assign the SBC Active operand to the SBC Brake Engaged member of the safety output tag structure corresponding to the motion safety instance of the drive module. The corresponding Axis Safety Status updates automatically in the drive axis tag structure to enable coordination of the motion task with the safety task. |
| SBC Integrity | BOOL | tag | The SBC instruction writes the SBC brake status to this tag. SBC Integrity indicates that the SBC instruction is operating with no faults detected. OFF(0): SBC fault. The brake status, released or engaged, is undetermined. ON(1): No faults detected. Tip: Assigned this tag to the SBC Integrity member of the safety output tag structure corresponding to the safety instance of the drive module. The corresponding Axis Safety Status RA updates automatically in the drive axis tag structure to enable coordination of the motion task with the safety task. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| SBC Active | unknown | unknown | unknown | not stated | — | — |
| Brake Engaged | unknown | unknown | unknown | not stated | — | — |
| SBC Integrity | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: Output tag operands are overwritten.
- Shared / unspecified: Members of a structure operand are overwritten.
- Shared / unspecified: Structure operands are shared by multiple instructions.
- Shared / unspecified: The rung-condition-in is false
- Shared / unspecified: An instruction fault occurs
- Shared / unspecified: The instruction restarts and:
- Shared / unspecified: STO to SBC delay is >= 0 and Brake Engage transitions from ON(1) to OFF(0).
- Shared / unspecified: STO to SBC delay is <0 and Brake Engage L transitions from ON(1) to OFF(0) and the STO to SBC timer expires.
- Shared / unspecified: The rung-condition-in is false
- Shared / unspecified: An instruction fault has occurs
- Shared / unspecified: The instruction has restarts and:
- Shared / unspecified: STO to SBC delay is > 0 and Brake Engage transitions from ON(1) to OFF(0).
- Shared / unspecified: STO to SBC delay is < 0 and Brake Engage L transitions from ON(1) to OFF(0) and the STO to SBC expires.
- Shared / unspecified: When STO to SBC delay is > 0, TOR transitions to ON(1) immediately after the input Engage Brake L transitions from ON(1) to OFF(0)
- Shared / unspecified: When STO to SBC delay is < 0 TOR transitions to ON(1) when:
- Shared / unspecified: Engage Brake transitions from ON(1) to OFF(0) and
- Shared / unspecified: The STO to SBC delay timer expires.
- Shared / unspecified: There are no faults for the SBC function.
- Shared / unspecified: The following table provides operands used for configuring the instruction.
- Shared / unspecified: The following table explains the instruction inputs.
- Shared / unspecified: 1Some safety standards require monitoring the transition of the reset input. When the reset is used to reset a safety function, additional logic may be required to verify a transition of the reset input from High-to-Low or Low-to-High.
- Shared / unspecified: This table explains instruction outputs. The outputs are external tags (safety output modules) or internal tags used in other logic routines.
- Shared / unspecified: This table explains instructions outputs that are written to the user-specified tag.

## Source uncertainties and extraction notices

- **missing-source-type** (table-1, Restart Type): The source has no separate data-type value for this field; consult its description and format.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/drivesafety/sbc.html` — SHA-256 `f5d1cf1ba0109937786c761cb9596080185912c1a74ca730dd55d704baa1e07a`
  - Instruction Set → drivesafety → Safe Brake Control (SBC)
