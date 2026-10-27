# Reset SFC (SFR)

Logix Designer v34 · instruction

The SFR instruction resets the execution of an SFC routine at a specified step.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-1 |  |
| FBD | unspecified |  |  |
| ST | instruction | table-2 |  |

## Source syntax

**ST**

```text
SFR(SFCRoutineName,StepName);
```

| SFR argument | Position | Matching source fields |
| --- | --- | --- |
| SFCRoutineName | 1 | table-1 row 1; table-2 row 1 |
| StepName | 2 | table-1 row 2; table-2 row 2 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Ladder Diagram — operands (table-1)

Language: RLL; form: instruction; instruction: SFR.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| SFCRoutineName | ROUTINE | name | SFC routine to reset |
| StepName | SFC_STEP | tag | Target step where to resume execution |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| SFCRoutineName | unknown | unknown | unknown | not stated | — | — |
| StepName | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### Structured Text — operands (table-2)

Language: ST; form: instruction; instruction: SFR.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| SFCRoutineName | ROUTINE | name | SFC routine to reset |
| StepName | SFC_STEP | tag | Target step where to resume execution |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| SFCRoutineName | unknown | unknown | unknown | not stated | — | — |
| StepName | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14694.htm` — SHA-256 `f15b89b7226fd5ec9f43c3df5af1c5f79df8a78d0e224035f430cb059cacedc9`
  - Instruction Set → Program Control Instructions → Reset SFC (SFR)
- `19493.htm` — SHA-256 `0e773ab49a7c130de45669a5eb090e91441f88b88c84c0ab1e9a06c23e632d8a`
  - Instruction Set → Program Control Instructions → Reset SFC (SFR)
