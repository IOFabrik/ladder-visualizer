# Four Sensor Bi-Directional Muting (FSBM)

Logix Designer v38 · instruction

The Four Sensor Bi-Directional Muting (FSBM) instruction provides a temporary, automatic disabling of the protective function of a light curtain, which allows material to be transported through the light curtain sensing field without stopping the machine.

This instruction applies to the Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1, table-2, table-3 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Operands — operands (table-1)

Language: shared or unspecified; form: unspecified; instruction: FSBM.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| FSBM | MUTING_FOUR_SENSOR_BDIR | tag | This parameter is a backing tag. As such, it maintains important execution information for each usage of this instruction. |
| Restart Type | BOOL | list item | This input configures O1 (Output 1) for either manual or automatic restart. MANUAL (0) A transition of the reset input from OFF (0) to ON (1), while all of the Output 1 enabling conditions are met, is required to energize Output 1. AUTOMATIC (1) Output 1 is energized 50 ms when all of the enabling conditions are met. Tip: Only use Automatic Restart in application situations where it is determined that no unsafe conditions will occur from its use. |
| S1-S2 Time | DINT | immediate | The maximum amount of time allowed between Sensor 1 being blocked and Sensor 2 being blocked before a fault occurs. The valid range is 5 through 180,000 ms. Setting this input to 0 disables the S1-S2 timer. |
| S2-LC Time | DINT | immediate | The maximum amount of time allowed between Sensor 2 being blocked and the Light Curtain being cleared before a fault occurs. The valid range is 5 through 180,000 ms. Setting this input to 0 disables the S2-LC timer. |
| LC-S3 Time | DINT | immediate | The maximum amount of time allowed between Sensor 3 being blocked and the Light Curtain being blocked before a fault occurs. The valid range is 5 through 180,000 ms. Setting this input to 0 disables the LC-S3 timer. |
| S3-S4 Time | DINT | immediate | The maximum amount of time allowed between Sensor 3 being blocked and Sensor 4 being blocked before a fault occurs. The valid range is 5 through 180,000 ms. Setting this input to 0 disables the S3-S4 timer. |
| Maximum Mute Time | DINT | immediate | The maximum amount of time during which the instruction lets the protective function of the light curtain be disabled before generating a fault. The valid range is 0 through 3600 s. Setting this input to 0 disables the Maximum Mute timer. |
| Maximum Override Time | DINT | immediate | The maximum amount of time that the instruction lets the override feature energize the Output 1 output. The valid range is 0 through 30 s. Setting this input to 0 disables the Maximum Override timer. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| FSBM | unknown | unknown | unknown | not stated | — | — |
| Restart Type | unknown | unknown | unknown | not stated | — | — |
| S1-S2 Time | unknown | unknown | unknown | not stated | — | — |
| S2-LC Time | unknown | unknown | unknown | not stated | — | — |
| LC-S3 Time | unknown | unknown | unknown | not stated | — | — |
| S3-S4 Time | unknown | unknown | unknown | not stated | — | — |
| Maximum Mute Time | unknown | unknown | unknown | not stated | — | — |
| Maximum Override Time | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: FSBM.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| Direction | BOOL | immediate tag | This input specifies the sequencing direction. ON (1): Forward. The muting sequence begins with the blocking of Sensor 1. OFF (0): Reverse. The muting sequence begins with the blocking of Sensor 4. |
| Light Curtain | BOOL | tag | An input channel with OFF (0) as its safe state, this input represents the current state of the physical light curtain. This input must be properly conditioned. Use the Dual Channel Input Stop instruction controlling a light curtain to accomplish this. ON (1): The light curtain is clear. OFF (0): The light curtain is blocked. |
| Sensor 1 | BOOL | tag | One of four muting sensors. When material is moving in the forward direction, it is the first sensor to be blocked and cleared. When material is moving in the reverse direction, it is the fourth to be blocked and cleared. ON (1): Sensor 1 is clear. OFF (0): Sensor 1 is blocked. |
| Sensor 2 | BOOL | tag | One of four muting sensors. When material is moving in the forward direction, it is the second sensor to be blocked and cleared. When material is moving in the reverse direction, it is third to be blocked and cleared. ON (1): Sensor 2 is clear. OFF (0): Sensor 2 is blocked. |
| Sensor 3 | BOOL | tag | One of four muting sensors. When material is moving in the forward direction, it is the third sensor to be blocked and cleared. When material is moving in the reverse direction, it is second to be blocked and cleared. ON (1): Sensor 3 is clear. OFF (0): Sensor 3 is blocked. |
| Sensor 4 | BOOL | tag | One of four muting sensors. When material is moving in the forward direction, it is the fourth sensor to be blocked and cleared. When material is moving in the reverse direction, it is first to be blocked and cleared. ON (1): Sensor 4 is clear. OFF (0): Sensor 4 is blocked. |
| Enable Mute | BOOL | immediate tag | This input allows the protective function of the light curtain to be disabled (muted) when the correct muting sequence occurs. ON (1): The protective function of the light curtain is disabled when the correct muting sequence occurs. OFF (0): The protective function of the light curtain is always enabled. |
| Override | BOOL | tag | This input allows a temporary bypass of the muting instruction’s function. Output 1 is energized regardless of the status of the Input Status input or the existence of faults. OFF (0): Output 1 is disabled. OFF (0) -&gt; ON (1): Output 1 is energized regardless of the status of the Input Status input or the existence of faults. Output 1 remains energized while the Override input remains ON (1) or until the Maximum Override timer expires. Tip: Activation of the override function requires the use of a hold-to-run device where the operator can see the point of hazard, that is, the light curtain sensing field. |
| Input Status | BOOL | immediate tag | If the instruction inputs are from a safety I/O module, this is the status from the I/O module (Connection Status or Combined Status). If the instruction inputs are derived from internal logic, it is the application programmer’s responsibility to determine the conditions. ON (1): The inputs to this instruction are valid. OFF (0): The inputs to this instruction are invalid. |
| Muting Lamp Status | BOOL | immediate tag | This input represents the status of the muting lamp. ON (1): The muting lamp is operating properly. The light curtain’s protective function is disabled (muted) after the correct muting sequence is followed. OFF (0): The muting lamp is defective or missing. The light curtain’s protective function is always enabled. |
| Reset1 | BOOL | tag | This input clears instruction and circuit faults provided the fault condition is not present. OFF (0) -&gt; ON (1): The FP (Fault Present) and Fault Code outputs are reset. Output 1 is energized when the Restart Type is manual. Output 1 is not energized at the same time faults are cleared. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Direction | unknown | unknown | unknown | not stated | — | — |
| Light Curtain | unknown | unknown | unknown | not stated | — | — |
| Sensor 1 | unknown | unknown | unknown | not stated | — | — |
| Sensor 2 | unknown | unknown | unknown | not stated | — | — |
| Sensor 3 | unknown | unknown | unknown | not stated | — | — |
| Sensor 4 | unknown | unknown | unknown | not stated | — | — |
| Enable Mute | unknown | unknown | unknown | not stated | — | — |
| Override | unknown | unknown | unknown | not stated | — | — |
| Input Status | unknown | unknown | unknown | not stated | — | — |
| Muting Lamp Status | unknown | unknown | unknown | not stated | — | — |
| Reset1 | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### Operands — operands (table-3)

Language: shared or unspecified; form: unspecified; instruction: FSBM.

| Operand | Data Type | Description |
| --- | --- | --- |
| Output 1 (01) | BOOL | ON (1): The light curtain sensing field is not obstructed, the light curtain is being muted, or the light curtain is being overridden. OFF (0): The light-curtain sensing field is obstructed or the muting sensors sequence is incorrect. |
| Muting Lamp (ML) | BOOL | ON (1): The light curtain’s protective function is disabled. OFF (0): The light curtain’s protective function is enabled. |
| Clear Area (CA) | BOOL | This status output indicates when the light-curtain sensing field and all muting sensors must be cleared (ON) before processing can continue. ON (1): The light curtain sensing field must be cleared. OFF (0): Normal operation |
| Diagnostic Code | DINT | This output indicates the diagnostic status of the instruction. See the Diagnostic Codes for a list of diagnostic codes. This operand is not safety-related. |
| Fault Code | DINT | This output indicates the type of fault that occurred. See the FSBM General Fault Codes for the list of fault codes. This operand is not safety-related. |
| Fault Present (FP) | BOOL | ON (1): A fault is present in the instruction. OFF (0): The instruction is operating normally. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Output 1 (01) | unknown | unknown | unknown | not stated | — | — |
| Muting Lamp (ML) | unknown | unknown | unknown | not stated | — | — |
| Clear Area (CA) | unknown | unknown | unknown | not stated | — | — |
| Diagnostic Code | unknown | unknown | unknown | not stated | — | — |
| Fault Code | unknown | unknown | unknown | not stated | — | — |
| Fault Present (FP) | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: Backing tag members are written to.
- Shared / unspecified: Backing tags are shared by multiple instruction invocations.
- Shared / unspecified: Backing tag members are passed as parameters to an instruction controlled by the same backing tag.
- Shared / unspecified: The backing tag .EnableIn member is referenced anywhere in the program. .EnableIn is a parameter that represents rung state into an instruction and is only intended for internal use.
- Shared / unspecified: For examples of these incorrect backing tag usages, seeBacking tag usages that can cause unexpected operation.
- Shared / unspecified: The following table provides the operands that are used to configure the instruction.
- Shared / unspecified: The following table explains the instruction inputs.
- Shared / unspecified: 1Some safety standards require monitoring the transition of the reset input. When the reset is used to reset a safety function, additional logic may be required to verify a transition of the reset input from High-to-Low or Low-to-High.
- Shared / unspecified: The following table explains the instruction outputs.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/safety/fsbm.html` — SHA-256 `f3a6a81f81845b24f9fb279feab775c9687c09e130a31396e958104730a4ccff`
  - Instruction Set → safety → Four Sensor Bi-Directional Muting (FSBM)
