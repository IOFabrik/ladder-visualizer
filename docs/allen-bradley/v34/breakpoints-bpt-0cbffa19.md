# Breakpoints (BPT)

Logix Designer v34 · instruction

This instruction is compatible with Studio 5000 Logix Emulate controllers only.


## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 |  |
| FBD | unspecified |  |  |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: BPT.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Format | String | Tag | A string that sets the formatting for the text that appears in the trace window for the breakpoint. |
| Trace This | BOOL, SINT, INT, DINT, REAL | Tag | The tag that has a value you want to display in the trace window. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Format | unknown | unknown | unknown | not stated | — | — |
| Trace This | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- Shared / unspecified: There are data conversion rules for mixed data types within an instruction. See Data Conversion.

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `79488.htm` — SHA-256 `91b12a6e9ffcacaaef97dd895952c1a2683f1151f094dd33061fffe9a266847a`
  - Instruction Set → Debug Instructions → Breakpoints (BPT)
