# Two-sensor Symmetrical Muting (TSSM)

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
| RLL | instruction |  | table-4, table-5, table-6 |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-4"></a>

### Operands — members (table-4)

Language: shared or unspecified; form: unspecified; instruction: TSSM.

| Parameter | Data Type | Format | Description |
| --- | --- | --- | --- |
| TSSM | MUTING_TWO_SENSOR_SYM | tag | This parameter is a backing tag that maintains important execution information for each usage of this instruction. ATTENTION: To avoid unexpected operation do not reuse this backing tag and its members. Do not write to any of the tag members anywhere else in the program. |
| Restart Type | BOOL | name | Configures Output 1 for either Manual or Automatic Restart. MANUAL (0) A transition of the reset input from OFF (0) to ON (1), while all of the Output 1 enabling conditions are met, is required to energize Output 1. AUTOMATIC (1) Output 1 is energized 50ms after all of the enabling conditions are met. ATTENTION: Automatic restart may only be used in application situations where you can prove that no unsafe conditions can occur as a result of its use. |
| S1S2 Discrepancy Time | DINT | immediate | The maximum amount of time the muting sensors (Sensor 1 and Sensor 2) may be inconsistent before a fault occurs. The valid range is 5 through 180,000 ms. |
| S1S2-LC Minimum Time | DINT | immediate | When material is entering the light curtain sensing field, this time specifies how long to wait before the material is allowed to block the Light Curtain after Sensor 1 and Sensor 2 have been blocked. When material is exiting the light curtain sensing field, this time specifies how long to wait before the material is allowed to clear Sensor 1 and Sensor 2 after clearing the Light Curtain. If the S1S2-LC Minimum Time is exceeded, a fault occurs. The valid range is 5 through 180,000 ms. |
| S1S2-LC Maximum Time | DINT | immediate | When material is entering the light curtain sensing field, this time specifies the maximum time to wait for the material to block the Light Curtain after Sensor 1 and Sensor 2 have been blocked. When material is exiting the light curtain sensing field, this time specifies the maximum time to wait for the material to clear Sensor 1 and Sensor 2 after clearing the Light Curtain. If the S1S2-LC Maximum Time is exceeded, a fault occurs. The valid range is 5 through 180,000 ms. |
| Maximum Mute Time | DINT | immediate | The maximum amount of time during which the instruction lets the protective function of the light curtain be disabled before generating a fault. The valid range is 0 through 3600 s. Setting this input to 0 disables the Maximum Mute timer. |
| Maximum Override Time | DINT | immediate | The maximum amount of time that the instruction lets the override feature energize the Output 1 output. The valid range is 0 through 30 s. Setting this input to 0 disables the Maximum Override timer. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| TSSM | unknown | unknown | unknown | not stated | — | — |
| Restart Type | unknown | unknown | unknown | not stated | — | — |
| S1S2 Discrepancy Time | unknown | unknown | unknown | not stated | — | — |
| S1S2-LC Minimum Time | unknown | unknown | unknown | not stated | — | — |
| S1S2-LC Maximum Time | unknown | unknown | unknown | not stated | — | — |
| Maximum Mute Time | unknown | unknown | unknown | not stated | — | — |
| Maximum Override Time | unknown | unknown | unknown | not stated | — | — |

<a id="table-5"></a>

### Operands — members (table-5)

Language: shared or unspecified; form: unspecified; instruction: TSSM.

| Parameter | Data Type | Format | Description |
| --- | --- | --- | --- |
| Light Curtain | BOOL | tag | An input channel with OFF (0) as its safe state, this input represents the current state of the physical light curtain. You are responsible for properly conditioning this input. Typically conditioning is accomplished by using Dual Channel Input Stop instruction controlling a light curtain. ON (1): The light curtain is clear. OFF (0): The light curtain is blocked. |
| Sensor 1 | BOOL | tag | One of two muting sensors, Sensor 1 must be blocked or cleared within the S1S2 Discrepancy Time of Sensor 2 being blocked or cleared. ON (1): Sensor 1 is clear. OFF (0): Sensor 1 is blocked. |
| Sensor 2 | BOOL | tag | One of two muting sensors, Sensor 2 must be blocked or cleared within the S1S2 Discrepancy Time of Sensor 1 being blocked or cleared. ON (1): Sensor 2 is clear. OFF (0): Sensor 2 is blocked. |
| Enable Mute | BOOL | immediate tag | This input allows the protective function of the light curtain to be disabled (muted) when the correct muting sequence occurs. ON (1): The protective function of the light curtain is disabled when the correct muting sequence occurs. OFF (0): The protective function of the light curtain is always enabled. |
| Override | BOOL | tag | This input allows a temporary bypass of the muting instruction’s function. OFF (0): Override function is disabled. OFF (0) -&gt; ON (1): Output 1 is energized regardless of the status of the Input Status input or the existence of faults. Output 1 remains energized while the Override input remains ON (1) or until the Maximum Override timer expires. ATTENTION: Activation of the override function requires the use of a hold-to-run device where the operator can see the point of hazard, that is, the light curtain sensing field. |
| Input Status | BOOL | immediate tag | If the instruction inputs are from a safety I/O module, this is the status from the I/O module (Connection Status or Combined Status). If the instruction inputs are derived from internal logic, it is the application programmer’s responsibility to determine the conditions. ON (1): The inputs to this instruction are valid. OFF (0): The inputs to this instruction are invalid. |
| Muting Lamp Status | BOOL | immediate tag | This input represents the status of the muting lamp. ON (1): The muting lamp is operating properly. The light curtain’s protective function is disabled (muted) after the correct muting sequence is followed. OFF (0): The muting lamp is defective or missing. The light curtain’s protective function is always enabled. |
| Reset1 | BOOL | tag | This input clears instruction and circuit faults provided the fault condition is not present. OFF (0) -&gt; ON (1): The Fault Present and Fault Code outputs are reset. Output 1 is energized when the Restart Type is Manual. Output 1 is not energized at the same time faults are cleared. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Light Curtain | unknown | unknown | unknown | not stated | — | — |
| Sensor 1 | unknown | unknown | unknown | not stated | — | — |
| Sensor 2 | unknown | unknown | unknown | not stated | — | — |
| Enable Mute | unknown | unknown | unknown | not stated | — | — |
| Override | unknown | unknown | unknown | not stated | — | — |
| Input Status | unknown | unknown | unknown | not stated | — | — |
| Muting Lamp Status | unknown | unknown | unknown | not stated | — | — |
| Reset1 | unknown | unknown | unknown | not stated | — | — |

<a id="table-6"></a>

### Operands — members (table-6)

Language: shared or unspecified; form: unspecified; instruction: TSSM.

| Parameter | Data Type | Description |
| --- | --- | --- |
| Output 1 (01) | BOOL | ON (1): The light curtain sensing field is not obstructed, the light curtain is being muted, or the light curtain is being overridden. OFF (0): The light curtain sensing field is obstructed. |
| Muting Lamp (ML) | BOOL | This output indicates the status of the light curtain’s protective function. ON (1): The light curtain’s protective function is disabled. OFF (0): The light curtain’s protective function is enabled. |
| Clear Area (CA) | BOOL | This output indicates when the light curtain sensing field must be cleared (all muting sensors and the light curtain are ON) before processing can continue. ON (1): The light curtain sensing field must be cleared. OFF (0): The light curtain sensing field is clear. |
| Fault Code | DINT | This output indicates the type of fault that occurred. See the Fault Codes for the list of fault codes. This parameter is not safety-related. |
| Diagnostic Code | DINT | This output indicates the diagnostic status of the instruction. See the Diagnostic Codes for a list of diagnostic codes. This parameter is not safety-related. |
| Fault Present (FP) | BOOL | ON (1): A fault is present in the instruction. OFF (0): The instruction is operating normally. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Output 1 (01) | unknown | unknown | unknown | not stated | — | — |
| Muting Lamp (ML) | unknown | unknown | unknown | not stated | — | — |
| Clear Area (CA) | unknown | unknown | unknown | not stated | — | — |
| Fault Code | unknown | unknown | unknown | not stated | — | — |
| Diagnostic Code | unknown | unknown | unknown | not stated | — | — |
| Fault Present (FP) | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: This table provides the parameters for this instruction. The parameters cannot be changed at runtime.
- Shared / unspecified: This table provides the input parameters for this instruction.
- Shared / unspecified: 1 ISO 13849-1 stipulates instruction reset functions must occur on falling edge signals. To comply with ISO 13849-1 requirements, add this logic immediately before this instruction. Rename the Reset_Signal tag in this example to reset your signal tag name. Then use the OSF Instruction Bit tag as the reset source for the instruction.
- Shared / unspecified: This table provides the output parameters for this instruction.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14872.htm` — SHA-256 `c7b7d49f1ab8c4a4c4402577bbc681916f49bf14ee64407c3e2385cb5630cf50`
  - Instruction Set → Safety Instructions → Two-sensor Symmetrical Muting (TSSM)
