# Data Transition (DTR)

Logix Designer v34 · instruction

The DTR instruction passes the Source value through a Mask and compares the result with the Reference value.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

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

Language: RLL; form: instruction; instruction: DTR.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| Source | DINT | immediate tag | array to compare to the reference |
| Mask | DINT | immediate tag | which bits to block or pass |
| Reference | DINT | tag | array to compare to the source |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | unknown | unknown | unknown | not stated | — | — |
| Mask | unknown | unknown | unknown | not stated | — | — |
| Reference | unknown | unknown | unknown | not stated | — | — |

## Related reference topics

- [File Bit Comparison (FBC)](file-bit-comparison-fbc-a92b07fd.md)
- [Diagnostic Detect (DDT)](diagnostic-detect-ddt-d777dc59.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14710.htm` — SHA-256 `f208612680314faf9cc083f900354973895bd472b05215550fc84d5f672f5b79`
  - Instruction Set → Special Instructions → Data Transition (DTR)
