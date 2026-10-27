# Select (SEL)

Logix Designer v38 · instruction

The Select (SEL) instruction uses a digital input to select one of two inputs.

This information applies to the CompactLogix 5370, ControlLogix 5570, Compact GuardLogix 5370, GuardLogix 5570, Compact GuardLogix 5380, CompactLogix 5380, ControlLogix 5580, GuardLogix 5580, and ControlLogix 5590 controllers.

## Languages

| Language | Availability | Source evidence |
| --- | --- | --- |
| RLL | unavailable | Ladder Diagram; This instruction is not available in ladder diagram logic. |
| FBD | documented | Function Block |
| ST | unavailable | Structured Text; This instruction is not available in structured text. |

| Language | Form | Operand tables | Member tables |
| --- | --- | --- | --- |
| RLL | instruction |  |  |
| FBD | unspecified | table-1 | table-2, table-3 |
| ST | instruction |  |  |

## Operands and members

Source table headings and controller qualifications are retained below. “Unknown” means the source has not established a classification. Order is source row order, not a guaranteed call-argument position. Input/output labels describe the vendor interface; access classifications are evidence-backed interpretations.

<a id="table-1"></a>

### Function Block — operands (table-1)

Language: FBD; form: unspecified; instruction: SEL.

| Operand | Type | Format | Description |
| --- | --- | --- | --- |
| SEL tag | SELECT | structure | SEL structure |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| SEL tag | unknown | unknown | unknown | not stated | — | — |

<a id="table-2"></a>

### SELECT Structure — members (table-2)

Language: FBD; form: unspecified; instruction: SEL; structure: SELECT.

| Input Parameter | Data Type | Description |
| --- | --- | --- |
| EnableIn | BOOL | Enable input. If cleared, the instruction does not execute and outputs are not updated. Default is set. |
| In1 | REAL | The first analog signal input to the instruction. Valid = any float Default = 0.0 |
| In2 | REAL | The second analog signal input to the instruction. Valid = any float Default = 0.0 |
| SelectorIn | BOOL | The input that selects between In1 and In2. Default is cleared. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableIn | input | read | source-label | not stated | Default is set. | — |
| In1 | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| In2 | input | read | source-label | not stated | Default = 0.0 | Valid = any float Default = 0.0 |
| SelectorIn | input | read | source-label | not stated | Default is cleared. | — |

<a id="table-3"></a>

### SELECT Structure — members (table-3)

Language: FBD; form: unspecified; instruction: SEL; structure: SELECT.

| Output Parameter | Data Type | Description |
| --- | --- | --- |
| EnableOut | BOOL | Indicates if instruction is enabled. Cleared on overflow. |
| Out | REAL | The calculated output of the algorithm. |

| Name | Role | Access | Basis | Required | Default | Limits |
| --- | --- | --- | --- | --- | --- | --- |
| EnableOut | output | write | source-label | not stated | — | — |
| Out | output | write | source-label | not stated | — | — |

## Sources

Paths are relative to the installed version’s `Bin/Help/ENU/rs5000` help root. Source files remain outside this repository. Table numbers count source tables in document order.

- `help/clinset/selectlimit/sel_2.html` — SHA-256 `be6f3053ea09a640303780c3a1b4ba2ba24dfa2a3c3a0fba9dafd6cf0d8e7e05`
  - Instruction Set → selectlimit → Select (SEL)
- `help/clinset/selectlimit/sel.html` — SHA-256 `6a88fdeb7d87f78a335da81328153988cedb7b79d59a2b8d7ff8b6e768cae371`
  - Instruction Set → selectlimit → Select (SEL)
