# Clutch Brake Single Stroke Mode (CBSSM)

Logix Designer v38 · instruction

The Clutch Brake Single Stroke Mode (CBSSM) instruction is used in single-cycle press applications.

This instruction applies to the Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1, table-2, table-4 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Source syntax

**ST**

```text
This instruction is specified with the intent that the Enable input is sourced only by an Ox output1 of the Eight Position Mode Selector (EPMS) instruction that is not already sourcing the Enable input of another (CBIM), Clutch Brake Single Stroke Mode (CBSSM), or Clutch Brake Continuous Mode (CBCM) instruction.
```

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: CBSSM.

| Operand | Data Type | Format | Description | Description | Description |
| --- | --- | --- | --- | --- | --- |
| CBSSM | CB_SINGLE_STROKE_MODE | tag | Data structure required for proper operation of instruction. | Data structure required for proper operation of instruction. | Data structure required for proper operation of instruction. |
| Ack Type | BOOL | list item | This operand specifies how to acknowledge a Safety Enable OFF (0) to ON (1) transition. This acknowledgment must be made before Output 1 can be energized. | This operand specifies how to acknowledge a Safety Enable OFF (0) to ON (1) transition. This acknowledgment must be made before Output 1 can be energized. | This operand specifies how to acknowledge a Safety Enable OFF (0) to ON (1) transition. This acknowledgment must be made before Output 1 can be energized. |
| Ack Type | BOOL | list item | AUTOMATIC (1) | AUTOMATIC (1) | The acknowledgment is made automatically when the Safety Enable input transitions from OFF (0) to ON (1). |
| Ack Type | BOOL | list item | MANUAL (0) | MANUAL (0) | The acknowledgment is made when Safety Enable Ack transitions from OFF (0) to ON (1) after the Safety Enable input transitions from OFF (0) to ON (1). |
| Takeover Mode | BOOL | list item | This operand determines where the press is stopped when the Safety Enable and/or Start input transitions from ON (1) to OFF (0) while the slide is in the Up zone. Important: When using this instruction with Takeover Mode Enabled, safety devices that are continuously active, such as E-stops, must directly drive the Enable operand of the CBSSM instruction. The application developer is responsible for determining the safety devices that are not continuously active, such as certain light curtains, two-hand run stations, and others, which may be used to drive the Safety Enable operand and can be muted during press upstroke. | This operand determines where the press is stopped when the Safety Enable and/or Start input transitions from ON (1) to OFF (0) while the slide is in the Up zone. Important: When using this instruction with Takeover Mode Enabled, safety devices that are continuously active, such as E-stops, must directly drive the Enable operand of the CBSSM instruction. The application developer is responsible for determining the safety devices that are not continuously active, such as certain light curtains, two-hand run stations, and others, which may be used to drive the Safety Enable operand and can be muted during press upstroke. | This operand determines where the press is stopped when the Safety Enable and/or Start input transitions from ON (1) to OFF (0) while the slide is in the Up zone. Important: When using this instruction with Takeover Mode Enabled, safety devices that are continuously active, such as E-stops, must directly drive the Enable operand of the CBSSM instruction. The application developer is responsible for determining the safety devices that are not continuously active, such as certain light curtains, two-hand run stations, and others, which may be used to drive the Safety Enable operand and can be muted during press upstroke. |
| Takeover Mode | BOOL | list item | ENABLED (1) | The press is stopped when the slide enters the Top zone. | The press is stopped when the slide enters the Top zone. |
| Takeover Mode | BOOL | list item | DISABLED (0) | The press is stopped immediately. | The press is stopped immediately. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| CBSSM | unknown | unknown | unknown | not stated | — | — |
| Ack Type | unknown | unknown | unknown | not stated | — | — |
| Takeover Mode | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: CBSSM.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Enable | BOOL | tag | This input is the signal to activate this instruction; for example, by an Eight Position Mode Selector (EPMS) Ox output, where x = 1 through 8. ON (1): The instruction is selected and operational. OFF (0): The instruction is not operating. All instruction outputs are de-energized. |
| Safety Enable | BOOL | tag | This input represents the status of safety-related permissive devices such as E-stops, light curtains or safety gates. ON (1): Permissive devices are actively guarding the danger zone. Permits the energizing of Output 1. OFF (0): Permissive devices are in a state that doesn't allow Output 1 to be energized. |
| Standard Enable | BOOL | tag | Indicates the state of non safety-related permissive devices. ON (1): Permits the energizing of Output 1. OFF (0): Prevents the energizing of Output 1. This operand is not safety-related. |
| Start | BOOL | tag | Input to start press movement. ON (1): Energize Output 1 if all input conditions have been met. OFF (0): Output 1 is de-energized. |
| Press In Motion | BOOL | tag | Source this input by Output 1 of the Camshaft Monitor (CSM) instruction or by user application logic. Feedback from the press safety valve needs to be included in the building of this signal. ON (1): Indicates that the press is moving. OFF (0): Indicates that the press is stopped. |
| Slide Zone | DINT | tag | This input represents the position of the slide and the position information status. It is sourced by the Crankshaft Position Monitor (CPM) instruction's Slide Zone output or user application logic that provides the following bit-mapped information. Bit 0: Status OFF (0) - The Slide Zone information is invalid. Prevents the energizing of Output 1 on an initial start or immediately stops the press. ON (1) - Slide Zone information is valid. Bits 1 and 2: Slide Zone The following table lists how Bits 0 to 2 are used to represent the valid slide zones. |
| Motion Monitor Fault | BOOL | tag | Stops the press immediately when a press motion problem has been detected. This input is sourced by inverting the Fault Present output coming from the Camshaft Monitor (CSM) instruction or application logic that performs motion diagnostics. ON (1): Indicates that press motion is valid. Permits Output 1 to be energized. OFF (0): Indicates that a press motion problem exists. Prevents Output 1 from being energized or immediately de-energizes Output 1. |
| Safety Enable Ack | BOOL | tag | This input is required when the configured Ack Type is Manual. OFF (0)-&gt;ON (1): Acknowledges that the Safety Enable input has transitioned from OFF (0) to ON (1). |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Enable | unknown | unknown | unknown | not stated | — | — |
| Safety Enable | unknown | unknown | unknown | not stated | — | — |
| Standard Enable | unknown | unknown | unknown | not stated | — | — |
| Start | unknown | unknown | unknown | not stated | — | — |
| Press In Motion | unknown | unknown | unknown | not stated | — | — |
| Slide Zone | unknown | unknown | unknown | not stated | — | — |
| Motion Monitor Fault | unknown | unknown | unknown | not stated | — | — |
| Safety Enable Ack | unknown | unknown | unknown | not stated | — | — |

<a id="table-4"></a>

### Operands — operands (table-4)

Language: shared or unspecified; form: unspecified; instruction: CBSSM.

| Operand | Data Type | Description |
| --- | --- | --- |
| Output 1 (01) | BOOL | Output used to source the Actuate input of the Main Valve Control (MVC) instruction. ON (1): The output is energized. OFF (0): The output is de-energized. See Energizing Output 1 and De-energizing Output 1. |
| Diagnostic Code | DINT | This operand is not safety-related. See Diagnostic Codes. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Output 1 (01) | unknown | unknown | unknown | not stated | — | — |
| Diagnostic Code | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: Output tag operands are overwritten.
- Shared / unspecified: Members of a structure operand are overwritten.
- Shared / unspecified: Structure operands are shared by multiple instructions.
- Shared / unspecified: The following table provides the operands used to configure the instruction.
- Shared / unspecified: The following table explains the instruction inputs.
- Shared / unspecified: The following table explains the instruction outputs.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/metalforms/cbssm.html` — SHA-256 `42bae22cd22fb7b537c0565ceeb6ecaa2544efbff4df4fd76646cc811366724d`
  - Instruction Set → metalforms → Clutch Brake Single Stroke Mode (CBSSM)
