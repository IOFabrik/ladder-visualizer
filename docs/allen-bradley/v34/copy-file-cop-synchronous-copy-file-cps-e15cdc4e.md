# Copy File (COP), Synchronous Copy File (CPS)

Logix Designer v34 · instruction

The COP and CPS instructions copy the value(s) in the Source to the values in the Dest.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, and GuardLogix 5580 controllers. Controller differences are noted where applicable.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | documented | Ladder Diagram |
| FBD | unavailable | Function Block; This instruction is not available in function block. |
| ST | documented | Structured Text |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction | table-2 |  |
| FBD | unspecified |  |  |
| ST | instruction | table-3 |  |

This source topic documents `COP`, `CPS`. Instruction-specific tables retain their labels.

## Source syntax

**ST**

```text
COP(Source,Dest,Length);
```

**ST**

```text
CPS(Source,Dest,Length);
```

| COP argument | Position | Matching source fields |
| --- | --- | --- |
| Source | 1 | table-2 row 1; table-3 row 1 |
| Dest | 2 | table-2 row 2; table-3 row 2 |
| Length | 3 | table-2 row 3; table-3 row 3 |

| CPS argument | Position | Matching source fields |
| --- | --- | --- |
| Source | 1 | table-2 row 1; table-3 row 1 |
| Dest | 2 | table-2 row 2; table-3 row 2 |
| Length | 3 | table-2 row 3; table-3 row 3 |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-2"></a>

### Ladder Diagram — operands (table-2)

Language: RLL; form: instruction; instruction: shared or unspecified.

| Operand | CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers Data Type | CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers Data Type | Format | Description |
| --- | --- | --- | --- | --- |
| Source | SINT INT DINT LINT REAL String type structure | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL String type structure | tag | Initial element to copy |
| Dest | SINT INT DINT LINT REAL String type structure | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL String type structure | tag | Initial element to be overwritten by the Source |
| Length | SINT INT DINT | SINT INT DINT | immediate tag | Number of Destination elements to copy |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | input | read | derived | not stated | — | — |
| Dest | output | write | derived | not stated | — | — |
| Length | unknown | unknown | unknown | not stated | — | — |

<a id="table-3"></a>

### Structured Text — operands (table-3)

Language: ST; form: instruction; instruction: shared or unspecified.

| Operand | CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, and GuardLogix 5570 controllers Data Type | CompactLogix 5380, CompactLogix 5480, ControlLogix 5580, Compact GuardLogix 5380, and GuardLogix 5580 controllers Data Type | Format | Description |
| --- | --- | --- | --- | --- |
| Source | SINT INT DINT LINT REAL String type structure | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL String type structure | tag | Initial element to copy |
| Dest | SINT INT DINT LINT REAL String type structure | SINT INT DINT LINT USINT UINT UDINT ULINT REAL LREAL String type structure | tag | Initial element to be overwritten by the Source |
| Length | SINT INT DINT | SINT INT DINT | immediate tag | Number of Destination elements to copy |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| Source | input | read | derived | not stated | — | — |
| Dest | output | write | derived | not stated | — | — |
| Length | unknown | unknown | unknown | not stated | — | — |

## Interface notes

- ST / instruction: See Structured Text Syntax for more information on the syntax of expressions within structured text.

## Related reference topics

- [Structured Text Syntax](structured-text-syntax-b0290bb5.md)

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `14516.htm` — SHA-256 `2a20205d72a2da97bd096ec4cbdad9d28bb79bd2fb2de16418bd580fdcbd9947`
  - Instruction Set → Array (File)/Misc Instructions → Copy File (COP), Synchronous Copy File (CPS)
- `19245.htm` — SHA-256 `b8f3e8998234fdcada496b5ac290250ac9a768dd559cff30e2d2e0e0bb4eb293`
  - Instruction Set → Array (File)/Misc Instructions → Copy File (COP), Synchronous Copy File (CPS)
- `19246.htm` — SHA-256 `b8f3e8998234fdcada496b5ac290250ac9a768dd559cff30e2d2e0e0bb4eb293`
  - Instruction Set → Array (File)/Misc Instructions → Copy File (COP), Synchronous Copy File (CPS)
- `19247.htm` — SHA-256 `b8f3e8998234fdcada496b5ac290250ac9a768dd559cff30e2d2e0e0bb4eb293`
  - Instruction Set → Array (File)/Misc Instructions → Copy File (COP), Synchronous Copy File (CPS)
