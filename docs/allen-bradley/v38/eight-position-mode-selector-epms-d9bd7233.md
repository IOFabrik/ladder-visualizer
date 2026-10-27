# Eight Position Mode Selector (EPMS)

Logix Designer v38 · instruction

The Eight Position Mode Selector (EPMS) instruction’s main function is to energize one of its eight outputs when the associated input goes active.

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

Language: shared or unspecified; form: unspecified; instruction: EPMS.

| Operand | Data Type | Format | Description |
| --- | --- | --- | --- |
| EPMS | EIGHT_POS_MODE_SELECTOR | tag | EPMS structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EPMS | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Operands — operands (table-2)

Language: shared or unspecified; form: unspecified; instruction: EPMS.

| Name | Data Type | Format | Description |
| --- | --- | --- | --- |
| Input 1 | BOOL | immediate tag | ON (1): Input ON (1) OFF (0): Input OFF (0) |
| Input 2 | BOOL | immediate tag | ON (1): Input ON (1) OFF (0): Input OFF (0) |
| Input 3 | BOOL | immediate tag | ON (1): Input ON (1) OFF (0): Input OFF (0) |
| Input 4 | BOOL | immediate tag | ON (1): Input ON (1) OFF (0): Input OFF (0) |
| Input 5 | BOOL | immediate tag | ON (1): Input ON (1) OFF (0): Input OFF (0) |
| Input 6 | BOOL | immediate tag | ON (1): Input ON (1) OFF (0): Input OFF (0) |
| Input 7 | BOOL | immediate tag | ON (1): Input ON (1) OFF (0): Input OFF (0) |
| Input 8 | BOOL | immediate tag | ON (1): Input ON (1) OFF (0): Input OFF (0) |
| Input Status | BOOL | immediate tag | If instruction inputs are from a safety I/O module, this is the status from the I/O module (Connection Status or Combined Status). If instruction inputs are derived from internal logic, it is the application programmer’s responsibility to determine the conditions. ON (1): The inputs to this instruction are valid. OFF (0): The inputs to this instruction are invalid. ON (1) -&gt; OFF (0): Generates a fault. |
| Lock | BOOL | immediate tag | ON (1): The instruction is locked. Any changes in the input states result in all outputs being de-energized and a fault or diagnostic is generated. OFF (0): The instruction is unlocked. Valid input changes are accepted. |
| Reset1 | BOOL | tag | This input clears instruction faults provided the fault condition is not present. OFF (0) -&gt; ON (1): The Fault Present and Fault Code outputs are reset. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Input 1 | unknown | unknown | unknown | not stated | — | — |
| Input 2 | unknown | unknown | unknown | not stated | — | — |
| Input 3 | unknown | unknown | unknown | not stated | — | — |
| Input 4 | unknown | unknown | unknown | not stated | — | — |
| Input 5 | unknown | unknown | unknown | not stated | — | — |
| Input 6 | unknown | unknown | unknown | not stated | — | — |
| Input 7 | unknown | unknown | unknown | not stated | — | — |
| Input 8 | unknown | unknown | unknown | not stated | — | — |
| Input Status | unknown | unknown | unknown | not stated | — | — |
| Lock | unknown | unknown | unknown | not stated | — | — |
| Reset1 | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### Operands — operands (table-3)

Language: shared or unspecified; form: unspecified; instruction: EPMS.

| Name | Data Type | Description |
| --- | --- | --- |
| Output 1 (01) | BOOL | ON (1): Input ON (1) OFF (0): Input OFF (0) |
| Output 2 (01) | BOOL | ON (1): Input ON (1) OFF (0): Input OFF (0) |
| Output 3 (01) | BOOL | ON (1): Input ON (1) OFF (0): Input OFF (0) |
| Output 4 (01) | BOOL | ON (1): Input ON (1) OFF (0): Input OFF (0) |
| Output 5 (01) | BOOL | ON (1): Input ON (1) OFF (0): Input OFF (0) |
| Output 6 (01) | BOOL | ON (1): Input ON (1) OFF (0): Input OFF (0) |
| Output 7 (01) | BOOL | ON (1): Input ON (1) OFF (0): Input OFF (0) |
| Output 8 (01) | BOOL | ON (1): Input ON (1) OFF (0): Input OFF (0) |
| Fault Present (FP) | BOOL | ON (1): A fault is present in the instruction. OFF (0): This instruction is operating normally. |
| Diagnostic Code | DINT | This output indicates the diagnostic status of the instruction. This operand is not safety-related. See Diagnostic Codes. |
| Fault Code | DINT | This output indicates the type of fault that occurred. This operand is not safety-related. See Fault Codes. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Output 1 (01) | unknown | unknown | unknown | not stated | — | — |
| Output 2 (01) | unknown | unknown | unknown | not stated | — | — |
| Output 3 (01) | unknown | unknown | unknown | not stated | — | — |
| Output 4 (01) | unknown | unknown | unknown | not stated | — | — |
| Output 5 (01) | unknown | unknown | unknown | not stated | — | — |
| Output 6 (01) | unknown | unknown | unknown | not stated | — | — |
| Output 7 (01) | unknown | unknown | unknown | not stated | — | — |
| Output 8 (01) | unknown | unknown | unknown | not stated | — | — |
| Fault Present (FP) | unknown | unknown | unknown | not stated | — | — |
| Diagnostic Code | unknown | unknown | unknown | not stated | — | — |
| Fault Code | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: Output tag operands are overwritten.
- Shared / unspecified: Members of a structure operand are overwritten.
- Shared / unspecified: Structure operands are shared by multiple instructions.
- Shared / unspecified: The following table provides the operands used to configure the instruction. These operands cannot be changed at runtime.
- Shared / unspecified: The following table explains instruction inputs. The inputs can be field device signals from input devices or be derived from user logic.
- Shared / unspecified: (1) ISO 13849-1 stipulates instruction reset functions must occur on falling edge signals. To comply with ISO 13849-1 requirements, add this logic immediately before this instruction. Rename the “Reset_Signal” tag in this example to the reset signal tagname. Then use the OSF instruction Output Bit tag as the instruction’s reset source.
- Shared / unspecified: The following table explains instruction outputs. The outputs are typically used to select different modes of application operation by enabling other instructions (Output 1 for mode 1, and so on).

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/metalforms/eight-position-mode-selector--epms-.html` — SHA-256 `1907331a3350e0a8e8f11872e223e5a6dc41b283612f274bc038c4213f36dbf1`
  - Instruction Set → metalforms → Eight Position Mode Selector (EPMS)
