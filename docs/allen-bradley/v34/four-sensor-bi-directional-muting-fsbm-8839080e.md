# Four Sensor Bi-Directional Muting (FSBM)

Logix Designer v34 · instruction

This instruction provides a temporary, automatic disabling of the protective function of a light curtain, which allows material to be transported through the light curtain sensing field without stopping the machine.

This instruction applies to the Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-4, table-6, table-8 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-4"></a>

### Operands — operands (table-4)

Language: shared or unspecified; form: unspecified; instruction: FSBM.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| FSBM | MUTING_FOUR_SENSOR_BDIR | tag | Data structure required for proper operation of instruction. |
| Restart Type | BOOL | list item | This input configures O1 (Output 1) for either manual or automatic restart. MANUAL (0) A transition of the reset input from OFF (0) to ON (1), while all of the Output 1 enabling conditions are met, is required to energize Output 1. AUTOMATIC (1) Output 1 is energized 50 ms when all of the enabling conditions are met. |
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

<a id="table-6"></a>

### Operands — operands (table-6)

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
| Override | BOOL | tag | This input allows a temporary bypass of the muting instruction’s function. Output 1 is energized regardless of the status of the Input Status input or the existence of faults. OFF (0): Output 1 is disabled. OFF (0) -&gt; ON (1): Output 1 is energized regardless of the status of the Input Status input or the existence of faults. Output 1 remains energized while the Override input remains ON (1) or until the Maximum Override timer expires. |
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

<a id="table-8"></a>

### Operands — operands (table-8)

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

- Shared / unspecified: The following table provides the operands that are used to configure the instruction.
- Shared / unspecified: The following table explains the instruction inputs.
- Shared / unspecified: 1 ISO 13849-1 stipulates instruction reset functions must occur on falling edge signals. To comply with ISO 13849-1 requirements, add this logic immediately before this instruction. Rename the ‘Reset_Signal’ tag in this example to the reset signal tag name. Then use the OSF instruction Output Bit tag as the instruction’s reset source.
- Shared / unspecified: The following table explains the instruction outputs.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14856.htm` — SHA-256 `1b6a5f55e2eff89c500ad1041e88188b7b12194bdc4dc0c3c810a827f6278a6d`
  - Instruction Set → Safety Instructions → Four Sensor Bi-Directional Muting (FSBM)
